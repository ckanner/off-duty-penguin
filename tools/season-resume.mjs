// Reload only the private standalone file. No writes to storage here and
// no simulated SDK. Compare rendered titles and offers before and after.
import {chromium} from 'playwright'
import {mkdir,writeFile,readFile} from 'node:fs/promises'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import sharp from 'sharp'
import assert from 'node:assert/strict'
import {layout} from '../game/layout.js'
import {titlesigns} from '../game/types.js'

const dir='out/season'
await mkdir(dir,{recursive:true})
const url=pathToFileURL(resolve('out/play.html')).href
const browser=await chromium.launch({executablePath:process.env.CHROMIUM})
const errors=[]
const proof=async (p,key,x,y,maxWidth,maxHeight)=>{
  const cut=titlesigns[key]
  const data=await readFile('design/season/plates/'+cut[0]+'.png','base64')
  const [total,matched]=await p.evaluate(async({data,cut,x,y,maxWidth,maxHeight})=>{
    const img=new Image()
    img.src='data:image/png;base64,'+data
    await img.decode()
    const scratch=document.createElement('canvas')
    scratch.width=360;scratch.height=780
    const ctx=scratch.getContext('2d',{willReadFrequently:true})
    const [,l,t,w,h]=cut,k=Math.min(maxWidth/w,maxHeight/h)
    ctx.drawImage(img,l,t,w,h,x-w*k/2,y-h*k/2,w*k,h*k)
    const box=[Math.floor(x-w*k/2),Math.floor(y-h*k/2),Math.ceil(w*k),Math.ceil(h*k)]
    const a=ctx.getImageData(...box).data
    ctx.drawImage(document.querySelector('canvas'),0,0)
    const b=ctx.getImageData(...box).data
    let n=0,m=0
    for(let i=0;i<a.length;i+=4)if(a[i+3]>237){
      n++
      if(Math.abs(a[i]-b[i])+Math.abs(a[i+1]-b[i+1])+Math.abs(a[i+2]-b[i+2])<70)m++
    }
    return [n,m]
  },{data,cut,x,y,maxWidth,maxHeight})
  assert.ok(total>155 && matched/total>.93,[key,total,matched].join(' '))
}
try{
  const [w,h]=[360,780]
  const v=layout(w,h,{safeArea:{left:0,top:0,right:w,bottom:h}})
  const x=Math.round(v.stage.x*v.unit), y=Math.round((v.resume.top+46)*v.unit)
  const p=await browser.newPage({viewport:{width:w,height:h},hasTouch:true})
  p.setDefaultTimeout(7000)
  p.on('pageerror',e=>errors.push(e.message))
  p.on('console',m=>{if(['warning','error'].includes(m.type()))errors.push(m.text().slice(0,112))})
  p.on('request',r=>{if(!r.url().startsWith('data:')&&r.url()!==url)errors.push('Network request')})
  const epoch=Date.UTC(2026,11,5)
  await p.clock.install({time:new Date(epoch)})
  await p.clock.pauseAt(new Date(epoch+1200))
  const still=async()=>Buffer.from(await p.locator('canvas').evaluate(c=>c.toDataURL().split(',')[1]),'base64')
  const run=ms=>p.clock.runFor(ms)
  const tap=async (x,y,ms)=>{await p.touchscreen.tap(x,y);await run(ms)}
  const drop=ms=>tap(162,291,ms), a=ms=>tap(120,546,ms), b=ms=>tap(235,546,ms)
  const header=async()=>sharp(await still()).extract({left:71,top:130,width:218,height:63}).ensureAlpha().raw().toBuffer()
  const load=async first=>{
    if(first)await p.goto(url)
    else await p.reload()
    await p.waitForSelector('[data-ready=true]')
  }
  const hasOffer=async()=>p.evaluate(({x,y})=>{
    const image=document.createElement('canvas')
    const c=document.querySelector('canvas')
    image.width=c.width;image.height=c.height
    const g=image.getContext('2d',{willReadFrequently:true})
    g.drawImage(c,0,0)
    // Sample inside both ends of the pill, outside the live glyphs.
    for (const sx of [-48,48]) for(const sy of [-5,0,5]){
      const [red,green,blue]=g.getImageData(x+sx,y+sy,1,1).data
      if(Math.abs(red-23)+Math.abs(green-68)+Math.abs(blue-82)>=8)return false
    }
    return true
  },{x,y})
  const resume=async(n,key,suffix='')=>{
    const title=await header()
    await load(false)
    for(let j=0;j<30&&!await hasOffer();j++){await run(64);await p.waitForTimeout(23)}
    assert.ok(await hasOffer(),'missing bookmark '+n)
    await proof(p,'续看第 '+n+' 集',v.stage.x*v.unit,(v.resume.top+46)*v.unit,109,27)
    const offer=await still()
    await writeFile(dir+'/return-'+n+suffix+'.png',offer)
    await tap(x,y,124)
    const after=await header()
    assert.ok(title.equals(after),key+' changed on reload')
    await proof(p,key,180,162,216,63)
    console.log('Reloaded',n,key)
  }
  await load(true)
  await run(300)
  assert.ok(!await hasOffer())
  await drop(1600);await b(656);await drop(1660);await b(149)
  await resume(2,'teaAim')
  await drop(1833);await b(162)
  await resume(3,'fileAim')
  await b(1850);await b(186)
  await resume(4,'clockAim')
  await drop(1816);await b(186)
  await resume(5,'catHost')
  await b(1840);await b(145)
  await resume(6,'signBag')
  await drop(2246);await b(433)
  await resume(7,'sitAim')
  await b(2450);await b(176)
  await resume(6,'signBag','-again')
  await drop(2330);await b(491);await a(2458);await a(250)
  await load(false)
  await run(613);await p.waitForTimeout(140)
  assert.ok(!await hasOffer(),'from the beginning must clear the bookmark')
  // The short route must never manufacture a paw after a real file reload.
  await drop(1576);await b(131);await drop(1559);await b(183)
  await drop(1813);await a(485)
  await resume(5,'catHost','-short')
  await b(1840);await b(145);await drop(1840);await b(441)
  await resume(7,'workCat','-short')
  await b(2450)
  await tap(212,264,561)
  await b(131)
  await resume(6,'signBag','-letter')
  await load(false)
  for(let j=0;j<25&&!await hasOffer();j++){await run(48);await p.waitForTimeout(35)}
  assert.ok(await hasOffer())
  await drop(1610)
  assert.ok(!await hasOffer(),'an ordinary ice tap must start the game')
  assert.deepEqual(errors,[])
  console.log('All six offers, reset, rewrite, shortcut and letter retake survived real reloads')
}finally{await browser.close()}
