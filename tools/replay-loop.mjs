// Observe the standalone browser build over repeated real-time taps.
// No game clock changes, scene access, platform preview or simulated media.
import { chromium } from 'playwright'
import { readFile, writeFile, mkdtemp, mkdir } from 'node:fs/promises'
import { resolve, join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { createHash } from 'node:crypto'
import assert from 'node:assert/strict'
import { summarize } from './sampling.mjs'
import { sounds } from '../game/art.js'

const rounds=Number(process.env.ROUNDS??12)
assert.ok(Number.isInteger(rounds)&&rounds>0&&rounds<=50)
const input=resolve('out/play.html')
const href=pathToFileURL(input).href
const digest=async()=>createHash('sha256').update(await readFile(input)).digest('hex')
await mkdir('out/walk',{recursive:true})
const out=await mkdtemp(resolve('out/walk/loop-'))
console.log('Local report',out)
const pollPixels=process.env.POLL_PIXELS==='1'
const report={source:await digest(),rounds,pollPixels,errors:[],drops:[]}
const browser=await chromium.launch({executablePath:process.env.CHROMIUM})
try {
  const page=await browser.newPage({viewport:{width:390,height:761},deviceScaleFactor:2,hasTouch:true})
  report.browser=browser.version()
  page.setDefaultTimeout(9000)
  page.on('pageerror',e=>report.errors.push(e.message))
  page.on('request',r=>{if(r.url()!==href&&!r.url().startsWith('data:'))report.errors.push('unexpected request')})
  await page.addInitScript(()=>{
    const taps=[], draws=[], objects=new WeakSet()
    let requests=0,started=0,players=0,score=null,scoreStarts=0
    const longTasks=[]
    if(PerformanceObserver.supportedEntryTypes.includes('longtask')){
      new PerformanceObserver(list=>{
        for(const {startTime,duration} of list.getEntries())longTasks.push({startTime,duration})
      }).observe({type:'longtask',buffered:true})
    }
    // In this player each scene redraw starts with a Canvas transform.
    const ctx=CanvasRenderingContext2D.prototype, reset=ctx.setTransform
    ctx.setTransform=function(...args){
      if(this.canvas.id==='game')draws.push(performance.now())
      return reset.apply(this,args)
    }
    const media=HTMLMediaElement.prototype, play=media.play
    media.play=function(...args){
      if(this.loop){
        if(!score)score=this
        if(score!==this)throw Error('Duplicate score')
        scoreStarts++
        return play.apply(this,args)
      }
      requests++
      if(!objects.has(this)){
        objects.add(this)
        players++
        this.addEventListener('playing',()=>started++)
      }
      return play.apply(this,args)
    }
    window.addEventListener('pointerup',()=>{
      taps.push({release:performance.now(),before:draws.length})
    },true)
    window.addEventListener('pointerup',()=>{
      Object.assign(taps.at(-1),{after:draws.length,returned:performance.now()})
    })
    window.watchLoop=()=>({taps,draws,requests,started,players,longTasks,scoreStarts,scorePlaying:score&&!score.paused})
  })
  await page.goto(href)
  await page.waitForSelector('[data-ready=true]')
  assert.deepEqual(await page.locator('canvas').evaluate(c=>[c.width,c.height]),[780,1522])
  const tap=(x,y)=>page.touchscreen.tap(x,y)
  const review=async(first,round)=>{
    await tap(182,269)
    // A pixel read can force synchronization with the GPU. Normally
    // read only after painting has stopped. Keep the frequent probe
    // available for comparison. Both paths must check the same pixels.
    await page.waitForFunction(({first,pollPixels})=>{
      const {draws,taps}=window.watchLoop()
      if(!pollPixels && (draws.length<=taps.at(-1).before+2 ||
        performance.now()-draws.at(-1)<100))return false
      const ctx=document.querySelector('canvas').getContext('2d')
      const near=(x,...rgb)=>rgb.every((v,i)=>Math.abs(ctx.getImageData(x*2,1066,1,1).data[i]-v)<8)
      return near(96,23,68,82)&&near(287,255,188,104)
    },{first,pollPixels},{polling:85})
    const before=await page.evaluate(()=>window.watchLoop().draws.length)
    await page.waitForTimeout(320)
    const {draws,taps}=await page.evaluate(()=>window.watchLoop())
    assert.equal(draws.length,before,'Continuous drawing at an idle ending')
    const tapInfo=taps.at(-1)
    const frames=draws.slice(tapInfo.before)
    assert.ok(frames.length>2)
    const gaps=frames.slice(1).map((t,i)=>t-frames[i])
    report.drops.push({round,act:first?1:2,draws:frames.length,
      toControls:frames.at(-1)-tapInfo.release,gaps})
    await tap(first?251:130,533)
  }
  for(let i=1;i<=rounds;i++){
    // Let the sofa move different distances. All endings are valid here.
    await page.waitForTimeout(i%3===0?2350:460)
    await review(true,i)
    await page.waitForTimeout(i%2?510:2340)
    await review(false,i)
  }
  try {
    await page.waitForFunction(n=>window.watchLoop().started>=n,rounds*10)
  } finally { Object.assign(report,await page.evaluate(()=>window.watchLoop())) }
  assert.deepEqual(report.errors,[])
  assert.equal(report.taps.length,rounds*4)
  assert.ok(report.scoreStarts===1||report.scoreStarts===2)
  assert.equal(report.scorePlaying,true)
  assert.equal(report.requests,rounds*10)
  assert.equal(report.drops.length,rounds*2)
  assert.equal(report.started,report.requests)
  assert.ok(report.players>0&&report.players<=sounds.length)
  for(const t of report.taps)assert.equal(t.after,t.before+1,'No immediate feedback on release')
  assert.equal(await digest(),report.source)
  report.summary={
    handler:summarize(report.taps.map(t=>t.returned-t.release)),
    drawGap:summarize(report.drops.flatMap(t=>t.gaps)),
    toControls:summarize(report.drops.map(t=>t.toControls))
  }
  console.log(JSON.stringify({rounds,requests:report.requests,players:report.players,summary:report.summary}))
} finally {
  try { await writeFile(join(out,'loop.json'),JSON.stringify(report,null,2)+'\n') }
  finally { await browser.close() }
}
