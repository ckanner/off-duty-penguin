// Live, standalone player only. Look at the orange upholstery, tap through
// the browser, then check the ACTUAL captions. Never steer the game clock.
import { chromium } from 'playwright'
import { readFile, writeFile, mkdtemp, mkdir } from 'node:fs/promises'
import { resolve, join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { createHash } from 'node:crypto'
import assert from 'node:assert/strict'
import sharp from 'sharp'
import { sounds } from '../game/art.js'
import { verifyReply } from './outcomes.mjs'

const mode=process.argv[2]??'tap'
assert.ok(['tap','mouse'].includes(mode))
const input=resolve('out/play.html')
const source=createHash('sha256').update(await readFile(input)).digest('hex')
const href=pathToFileURL(input).href
await mkdir('out/walk',{recursive:true})
const out=await mkdtemp(resolve('out/walk/'+mode+'-'))
console.log('Local report',out)
const raw=img=>img.removeAlpha().toColourspace('srgb').raw().toBuffer()
const clips=await Promise.all(sounds.map(async id=>
  ['data:audio/mpeg;base64,'+await readFile('out/web/assets/'+id+'.mp3','base64'),id]))
const stage1=['home','both','bag'], stage2=['sleep','voice']
const markers=new Map()
for(const key of [...stage1,...stage2])
  markers.set(key,await raw(sharp('qa/markers/'+key+'.png')))
const browser=await chromium.launch({executablePath:process.env.CHROMIUM})
const report={source,mode,engine:browser.version(),routes:[],errors:[]}
const expected=[]
try {
  const page=await browser.newPage({viewport:{width:390,height:761},hasTouch:mode==='tap'})
  page.setDefaultTimeout(9000)
  page.on('pageerror',e=>report.errors.push(e.message))
  page.on('request',r=>{if(r.url()!==href&&!r.url().startsWith('data:'))report.errors.push('unexpected request')})
  await page.addInitScript(entries=>{
    const ids=new Map(entries), events=[], releases=[]
    const seats=[]
    function seat(){
      const c=document.querySelector('canvas')
      const p=c.getContext('2d').getImageData(0,471,390,31).data
      let left=390,right=0
      for(let x=30;x<356;x++)for(let y=0;y<31;y+=3){
        const k=(y*390+x)*4
        if(p[k]>141&&p[k]>p[k+1]*1.6&&p[k+1]>=35&&p[k+2]<60){
          left=Math.min(left,x)
          right=Math.max(right,x)
        }
      }
      if(right-left<103||right-left>110)return false
      return (left+right)/2
    }
    Object.defineProperty(window,'observeSeat',{value:seat})
    addEventListener('pointerup',()=>{
      releases.push(performance.now())
      seats.push(seat())
    },{capture:true})
    const play=HTMLMediaElement.prototype.play
    HTMLMediaElement.prototype.play=function(...args){
      if(this.loop)return play.apply(this,args)
      const cue={id:ids.get(this.src)??'unknown',requested:performance.now(),playing:null}
      events.push(cue)
      this.addEventListener('playing',()=>{cue.playing=performance.now()},{once:true})
      return play.apply(this,args)
    }
    Object.defineProperty(window,'observeWalk',{value:()=>({events,releases,seats})})
  },clips)
  await page.goto(href)
  await page.waitForSelector('[data-ready=true]')
  const canvas=page.locator('canvas')
  const click=(x,y)=>mode==='tap'?page.touchscreen.tap(x,y):page.mouse.click(x,y)
  const buttons=number=>page.waitForFunction(n=>{
    const ctx=document.querySelector('canvas').getContext('2d')
    const near=(x,r,g,b)=>[r,g,b].every((v,i)=>Math.abs(ctx.getImageData(x,533,1,1).data[i]-v)<8)
    const both=near(96,23,68,82)&&near(287,255,188,104)
    const single=near(135,255,188,104)&&near(256,255,188,104)
    return (both?2:single?1:0)===n
  },number)
  const shot=async key=>{
    const buf=Buffer.from(await canvas.evaluate(c=>c.toDataURL().split(',')[1]),'base64')
    await writeFile(join(out,key+'.png'),buf)
    return buf
  }
  async function release(goal,index){
    // For this exact window the seat spans ~108 px. Scan the two edges
    // separately so the penguin in the middle cannot bias its apparent x.
    const pos=await page.waitForFunction(goal=>{
      const x=window.observeSeat()
      if(x===false)return false
      // Aim inside the shared seat. The outermost pixel can straddle
      // either visual result in this rasterized viewport.
      const ok=goal==='both'?x>=207&&x<=210:
        (goal==='home'||goal==='voice')?x<=149:x>=238
      return ok?x:false
    },goal)
    await click(182,269)
    const first=stage1.includes(goal)
    await buttons(2)
    const buf=await shot(index+'-'+goal)
    const patch=await raw(sharp(buf).extract({left:103,top:147,width:184,height:41}))
    const scores=(first?stage1:stage2).map(key=>{
      const ref=markers.get(key)
      assert.equal(ref.length,patch.length)
      let sum=0
      for(let i=0;i<patch.length;i++)sum+=Math.abs(ref[i]-patch[i])
      return {key,delta:sum/patch.length}
    }).sort((a,b)=>a.delta-b.delta)
    assert.ok(scores[0].delta<12&&scores[1].delta-scores[0].delta>12,'Ambiguous caption')
    const key=scores[0].key
    if(first) expected.push('crack',...(key==='home'?['bounce','sigh']:['thud','clasp']))
    else expected.push('swish',...(key==='sleep'?['duvet','sigh']:['pop','gasp']))
    const atRelease=await page.evaluate(()=>window.observeWalk().seats.at(-1))
    return {goal,aim:await pos.jsonValue(),atRelease,seen:key}
  }
  let i=0
  for(const target of stage1)for(const end of stage2){
    const first=await release(target,++i)
    await click(251,533)
    await buttons(0)
    await verifyReply(await raw(sharp(await shot(i+'-reply'))),first.seen)
    expected.push('click','glide')
    const second=await release(end,i)
    await click(130,533)
    await buttons(0)
    expected.push('click','glide')
    report.routes.push({first,second})
    console.log(first,second)
  }
  await page.waitForFunction(()=>window.observeWalk().events.at(-1)?.id==='glide'&&window.observeWalk().events.at(-1).playing!==null)
  Object.assign(report,await page.evaluate(()=>window.observeWalk()))
  await shot('replay')
  assert.deepEqual(report.errors,[])
  assert.equal(report.releases.length,24)
  assert.deepEqual(report.events.map(e=>e.id),expected)
  assert.ok(report.routes.every(r=>r.first.atRelease&&r.second.atRelease),'Seat missing on release')
  assert.ok(report.events.every(e=>e.playing!==null&&e.playing>=e.requested),'Recorded a missing media event')
  assert.ok(report.routes.every(r=>r.first.goal===r.first.seen&&r.second.goal===r.second.seen),
    'A live tap reached a different result. Inspect the saved screen and timing.')
  console.log(report.events.length,'native media starts in six runs')
} finally {
  await writeFile(join(out,'walk.json'),JSON.stringify(report,null,2)+'\n')
  await browser.close()
}
