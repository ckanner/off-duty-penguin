// A wall-clock walk of the single, independent HTML. No host, virtual
// clock, test state, network service, automatic retry or imported game code.
import { chromium,webkit,firefox } from 'playwright'
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { join,resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { mkdtemp, mkdir, readFile, writeFile } from 'node:fs/promises'

const engine=process.env.ENGINE||'chromium'
assert.ok(['chromium','webkit','firefox'].includes(engine))
const mode=process.argv[2]||'tap'
assert.ok(['tap','mouse'].includes(mode))
const tap=mode==='tap'
const input=resolve('out/play.html')
const hash=async()=>createHash('sha256').update(await readFile(input)).digest('hex')
const player=pathToFileURL(input).href
const sha256=await hash()
await mkdir('out/live',{recursive:true})
const dir=await mkdtemp(resolve('out/live/'+engine+'-'+mode+'-'))
console.log('Local record',dir)
const browser=await ({chromium,webkit,firefox})[engine].launch({
  executablePath:engine==='chromium'?process.env.CHROMIUM:undefined
})
const events=[],errors=[]
const report={sha256,mode,browser:engine,engine:browser.version(),events,errors}
try{
  const p=await browser.newPage({viewport:{width:390,height:761},deviceScaleFactor:tap?2:1,hasTouch:tap})
  p.setDefaultTimeout(9200)
  p.on('pageerror',e=>errors.push(e.message))
  p.on('request',r=>{if(!r.url().startsWith('data:')&&r.url()!==player)errors.push('Unexpected network request')})
  p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,92))})
  const start=performance.now()
  const record=(what,more={})=>events.push({ms:Math.round(performance.now()-start),what,...more})
  await p.goto(player)
  await p.waitForSelector('[data-ready=true]')
  record('ready')
  const press=async (what,x,y)=>{
    record('input',{target:what,x,y})
    if(tap)await p.touchscreen.tap(x,y)
    else await p.mouse.click(x,y)
  }
  const a=()=>press('left',128,533)
  const b=()=>press('right',248,533)
  const drop=()=>press('drop',164,308)
  const open=()=>press('letter',248,241)
  const pause=ms=>p.waitForTimeout(ms)
  const crops={
    bonus:['markers/bonus',207,517],chase:['markers/chase',207,517],
    close:['season/close',89,517],dispatch:['season/quote-duty',91,309],
    on:['season/on',232,229],off:['season/off',232,229],
    end:['season/end',208,517]
  }
  const seen=new Map()
  const waitVisual=async (name,screen=true)=>{
    const [src,x,y]=crops[name]||['season/title-'+name.toLowerCase(),100,129]
    if(!seen.has(src)){
      const data=await readFile('qa/'+src+'.png','base64')
      const ref=await p.evaluateHandle(async data=>{
        const img=new Image()
        img.src='data:image/png;base64,'+data
        await img.decode()
        const box=document.createElement('canvas')
        box.width=img.width;box.height=img.height
        const g=box.getContext('2d',{willReadFrequently:true})
        g.drawImage(img,0,0)
        return {g,w:img.width,h:img.height,expected:g.getImageData(0,0,img.width,img.height).data}
      },data)
      seen.set(src,ref)
    }
    const handle=await p.waitForFunction(({ref:{g,w,h,expected},x,y})=>{
      const c=document.querySelector('canvas'),d=c.width/390
      g.drawImage(c,d*x,d*y,d*w,d*h,0,0,w,h)
      const actual=g.getImageData(0,0,w,h).data
      let sum=0
      for(let i=0;i<expected.length;i+=4)for(let k=0;k<3;k++)sum+=Math.abs(actual[i+k]-expected[i+k])
      const score=sum/(w*h*3)
      return score<10 && {score}
    },{ref:seen.get(src),x,y},{polling:62})
    const proof=String(events.length).padStart(3,'0')+'-'+name+'.png'
    const {score}=await handle.jsonValue()
    await handle.dispose()
    record(name,{score,screen:screen?proof:undefined})
    if(screen)await p.locator('canvas').screenshot({path:join(dir,proof)})
  }
  const light=async (name,x,y,rgb)=>{
    await p.waitForFunction(({x,y,rgb})=>{
      const c=document.querySelector('canvas'),d=c.width/390
      const s=document.createElement('canvas'),g=s.getContext('2d')
      s.width=s.height=1
      g.drawImage(c,x*d,y*d,d,d,0,0,1,1)
      const v=g.getImageData(0,0,1,1).data
      return rgb.every((n,i)=>Math.abs(n-v[i])<23)
    },{x,y,rgb})
    record(name)
    await drop()
  }
  const check=async(name,ms=0)=>{
    if(ms)await pause(ms)
    await waitVisual(name)
  }
  if(!tap)await pause(2450)
  await drop()
  await check('bonus')
  await b()
  if(tap)await pause(800)
  await drop()
  await check('chase')
  await b()
  await check('teaAim')
  // A bright centre dot is a visible cue. Red and gold have the same
  // geometry, with different jobs depending on the seat in chapter 1.
  await light(tap?'drink':'badge',250,357,tap?[255,220,134]:[255,150,135])
  await check(tap?'tea':'red',1880)
  if(tap) {
    await press('pace',264,240)
    await check('on')
    await b()
    await check('fileAim')
    await b()
    await check('paw',1940)
    await check('clockAim')
    await light('alarm on quilt',139,344,[255,220,134])
    await check('hush',1970)
    await check('catHost')
    await b()
    await check('tuck',2040)
    await check('signBag')
    await light('wrong paper',106,392,[255,228,193])
    await check('rescue',2430)
    await check('sitAim')
    await b()
    await check('end')
    await check('lost')
    await open()
    await check('close')
    await b()
    await check('fileAim')
    await check('off')
    await a()
    await check('file',5200)
    // The mail retake disarmed continuous playback. This shot must hold.
    await check('off')
  } else {
    await a()
    await check('kunHost')
    await a()
    await check('play',2430)
    await b()
    await check('signBoss')
    await light('other paper',283,392,[255,228,193])
    await check('work',1840)
    await b()
    await check('workKun')
    await a()
    await check('end')
    await check('duty')
    await open()
    await check('close')
    await check('dispatch')
    await b()
    await check('workKun')
    await b()
    await check('end')
    await check('hired')
    await b()
    await check('signBoss')
    await light('new paper',106,392,[182,241,214])
    await check('leave',1890)
    await b()
    await check('sitAim')
    await b()
    await check('end')
    await check('all')
  }
  await check(tap?'file':'all',620)
  assert.equal(await hash(),sha256)
  assert.deepEqual(errors,[])
  report.complete=true
  console.log(mode,events.filter(r=>r.target).length,'real inputs,',events.filter(r=>r.screen).length,'screens')
}catch(error){
  errors.push(error.message)
  for(const c of browser.contexts())for(const p of c.pages())
    await p.screenshot({path:join(dir,'failure.png')}).catch(()=>{})
  throw error
}finally{
  await writeFile(join(dir,'events.json'),JSON.stringify(report,null,2)+'\n')
  await browser.close()
}
