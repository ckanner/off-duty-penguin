// Offline title plates. No device font loading or per-frame text shaping.
import {chromium} from 'playwright'
import sharp from 'sharp'
import {readFile,writeFile} from 'node:fs/promises'
import {createHash} from 'node:crypto'
import * as lines from '../design/season/lines.mjs'

// Against both the desk and a light envelope. Don't average a damaged
// postage stamp away over the transparent area of the entire atlas.
async function checkInk(original,output,id,cuts) {
  const pixels=png=>sharp(png).ensureAlpha().raw().toBuffer({resolveWithObject:true})
  const [{data:a,info},{data:b}]=await Promise.all([pixels(original),pixels(output)])
  let worst=0,count=0
  for(const [name,[sheet,x,y,w,h]] of Object.entries(cuts)){
    if(id!==sheet)continue
    count++
    let n=0,total=0
    for(let j=y;j<y+h;j++)for(let i=x;i<x+w;i++){
      const p=4*(j*info.width+i),u=a[p+3],v=b[p+3]
      if(!u&&!v)continue
      if(u>220&&v<100)throw Error('Missing ink in '+name)
      for(const bg of backgrounds){
        for(let k=0;k<3;k++)total+=Math.abs((a[p+k]-bg[k])*u-(b[p+k]-bg[k])*v)
        n+=3
      }
    }
    const mean=total/(255*n)
    if(!(mean<2))throw Error('Review the lettering in '+name+' (mean error '+mean+')')
    worst=Math.max(worst,mean)
  }
  console.log(id,count,'labels, largest mean difference',worst.toFixed(3))
}
const backgrounds=[[10,41,52],[251,222,180]]

const base='design/season/', root=base+'plates/'
const inputs=['game/letters.js',base+'lines.mjs',base+'stage.ttf',base+'star.ttf','tools/season-type.mjs']
const hash=async file=>createHash('sha256').update(await readFile(file)).digest('hex')
const manifest={}
const browser=await chromium.launch({executablePath:process.env.CHROMIUM||undefined})
try {
  const page=await browser.newPage()
  for (const name of ['stage','star']){
    const data=(await readFile(base+name+'.ttf')).toString('base64')
    await page.evaluate(async({name,data})=>{
      const face=new FontFace(name,'url(data:font/ttf;base64,'+data+')')
      document.fonts.add(await face.load())
    },{name,data})
  }
  const {premiere,tickets,cuts}=await page.evaluate(({cards,left,right,resume,plates,clocks,mailText})=>{
    const cuts={}
    const sheet=(width,height)=>{
      const canvas=document.createElement('canvas')
      canvas.width=width; canvas.height=height
      const ctx=canvas.getContext('2d')
      ctx.lineJoin='round'; ctx.textAlign='center'; ctx.textBaseline='middle'
      return ctx
    }
    const image=c=>c.canvas.toDataURL().split(',')[1]
    const c=sheet(1920,1674)
    Object.entries(cards).forEach(([key,[a,b,tip]],i)=>{
      const x=i%3*640, y=Math.floor(i/3)*186
      if(y+186>c.canvas.height)throw Error('Title overflow')
      cuts[key]=['premiere',x,y,640,186]
      c.save()
      c.translate(x+320,y)
      const words=a+b,n=words.length,spacing=Math.min(98,544/n)
      c.font=spacing*1.07+'px star'
      for(let j=0;j<n;j++) {
        const gold=j>=a.length
        c.save()
        c.translate((j-(n-1)*.5)*spacing+(gold?11:-11),61+(j%2?-2:2))
        c.rotate([-.071,.045,-.055,.028][j%4])
        c.lineWidth=7;c.strokeStyle='#06222b';c.strokeText(words[j],0,3)
        c.fillStyle=gold?'#ae4624':'#2f7177';c.fillText(words[j],0,3)
        c.fillStyle=gold?'#ffb35d':'#fff7de';c.fillText(words[j],0,-2)
        c.restore()
      }
      c.font='45px stage'
      c.lineWidth=7;c.strokeStyle='#0a2935';c.strokeText(tip,0,150,596)
      c.fillStyle='#fff7df';c.fillText(tip,0,149,596)
      c.restore()
    })
    const t=sheet(1536,1200)
    let x=0,y=0
    function row(data,size,color){
      for(const line of data){
        if(cuts[line])throw Error('Repeated cut '+line)
        t.font=size+'px stage'
        t.fillStyle=color
        const width=Math.ceil(t.measureText(line).width/4)*4+20
        if(x+width>t.canvas.width){ x=0;y+=80 }
        if(y+80>t.canvas.height)throw Error('Too many signs')
        cuts[line]=['tickets',x,y,width,80]
        t.fillText(line,x+width/2,y+39)
        x+=width
      }
    }
    row(left,53,'#fff6dc')
    row(right,53,'#53270d')
    row(resume,47,'#fff6dc')
    row(plates,48,'#123744')
    row(clocks,43,'#ffecbd')
    row(mailText,37,'#123744')
    return {premiere:image(c),tickets:image(t),cuts}
  },{...lines})
  const sizes={}
  const checked=[]
  for(const [id,raw] of Object.entries({premiere,tickets})){
    const file=root+id+'.png'
    // Setting colours:64 still produced 256 entries. Keep the glyphs
    // and 8-bit indices intact, but spend fewer colours on near-identical
    // shades at the edges. The smaller type on the letters gets more.
    const original=Buffer.from(raw,'base64')
    const {data,info}=await sharp(original).png({
      palette:true,quality:id==='premiere'?70:80,dither:0,compressionLevel:9,effort:9
    }).toBuffer({resolveWithObject:true})
    await checkInk(original,data,id,cuts)
    checked.push({file,data})
    sizes[id]=[info.width,info.height]
    console.log(id,sizes[id],info.size)
    inputs.push(file)
  }
  for(const {file,data} of checked)await writeFile(file,data)
  const map='game/types.js'
  const emit=obj=>JSON.stringify(obj,null,2).replace(/\[\n[^\]]+\]/g,s=>s.replace(/\n */g,''))
  await writeFile(map,'// Generated by tools/season-type.mjs\nexport const titlesheets = '+emit(sizes)+'\nexport const titlesigns = '+emit(cuts)+'\n')
  for(const file of [...inputs,map])manifest[file]=await hash(file)
  await writeFile(root+'letters.json',JSON.stringify(manifest,null,2)+'\n')
} finally { await browser.close() }
