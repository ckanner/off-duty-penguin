// Observer for the self-contained player. Never open a platform preview or
// put this instrumentation in the creator package.
import { chromium } from 'playwright'
import { createHash } from 'node:crypto'
import { readFile } from 'node:fs/promises'
import { pathToFileURL } from 'node:url'
import { resolve } from 'node:path'
import assert from 'node:assert/strict'
import { describe, schedule } from './sampling.mjs'

const paths=process.argv.slice(2)
if (!paths.length) paths.push('out/play.html')
const count=Number(process.env.SAMPLES??10)
const hold=Number(process.env.HOLD_MS??0)
assert.ok(Number.isInteger(hold)&&hold>=0&&hold<=5000)
const order=schedule(paths.length,count)
const ids=await Promise.all(paths.map(async path=>{
  const bytes=await readFile(path)
  assert.ok(bytes.includes('本地试玩') && !bytes.includes('douyin-interact-bridge-sdk'))
  return {sha256:createHash('sha256').update(bytes).digest('hex'),bytes:bytes.length}
}))
const errors=[]
const isolated=process.env.FRESH_BROWSER==='1'
let browser
let engine
const rows=[]
try {
  for(const {round,index} of order) {
    browser??=await chromium.launch({executablePath:process.env.CHROMIUM})
    engine??=browser.version()
    assert.equal(browser.version(),engine)
    const href=pathToFileURL(resolve(paths[index])).href
    const page=await browser.newPage({viewport:{width:390,height:844},deviceScaleFactor:2,hasTouch:true})
    page.setDefaultTimeout(10000)
    page.on('pageerror',err=>errors.push(err.message))
    page.on('request',r=>{if(r.url()!==href&&!r.url().startsWith('data:'))errors.push('unexpected request')})
    await page.addInitScript(()=>{
      const mark=name=>performance.mark(name)
      const observer=new MutationObserver(()=>{
        if(document.querySelector('canvas[data-ready=true]')){
          observer.disconnect()
          mark('available')
          requestAnimationFrame(()=>requestAnimationFrame(()=>mark('afterPaintOpportunity')))
        }
      })
      observer.observe(document,{subtree:true,attributes:true,attributeFilter:['data-ready']})
      window.addEventListener('pointerup',()=>{
        mark('release')
        requestAnimationFrame(()=>mark('followingRaf'))
      },{once:true,capture:true})
      const firstClip=[]
      Object.defineProperty(window,'firstClipLog',{value:()=>firstClip.slice()})
      const play=HTMLMediaElement.prototype.play
      HTMLMediaElement.prototype.play=function(...args){
        // No mock sounds or permission overrides. Observe the first post-tap
        // play request and the media element's playing event, not speaker time.
        if(!this.loop&&performance.getEntriesByName('release').length&&!performance.getEntriesByName('request').length){
          mark('request')
          this.addEventListener('playing',()=>mark('playing'),{once:true})
          for(const type of ['play','waiting','canplay','playing','pause','error','abort']){
            this.addEventListener(type,()=>firstClip.push({
              type,ms:performance.now(),readyState:this.readyState,paused:this.paused
            }),{once:true})
          }
        }
        return play.apply(this,args)
      }
    })
    for(const fresh of [true,false]) {
      if(fresh)await page.goto(href)
      else await page.reload()
      await page.waitForFunction(()=>performance.getEntriesByName('afterPaintOpportunity').length>0)
      if(hold)await page.waitForFunction(ms=>
        performance.now()-performance.getEntriesByName('available')[0].startTime>=ms,hold)
      await page.touchscreen.tap(161,289)
      try {
        await page.waitForFunction(()=>performance.getEntriesByName('playing').length && performance.getEntriesByName('followingRaf').length)
      } catch (error) {
        // Keep failed launches separate from completed distributions.
        const observation=await page.evaluate(()=>({
          marks:performance.getEntriesByType('mark').map(m=>[m.name,m.startTime]),
          events:window.firstClipLog()
        }))
        console.error(JSON.stringify({round,index,fresh,engine,hold,observation,completed:rows}))
        throw error
      }
      const times=await page.evaluate(()=>{
        const at=k=>performance.getEntriesByName(k)[0].startTime
        const nav=performance.getEntriesByType('navigation')[0]
        return {readEnd:nav.responseEnd,loaded:nav.loadEventStart,ready:at('available'),
          afterPaintOpportunity:at('afterPaintOpportunity'),release:at('release'),
          toPlay:at('request')-at('release'),toPlaying:at('playing')-at('release'),
          toRaf:at('followingRaf')-at('release')}
      })
      assert.ok(times.afterPaintOpportunity>=times.ready && times.ready>=times.loaded && times.release>=times.ready)
      for(const value of Object.values(times))assert.ok(Number.isFinite(value)&&value>=0)
      rows.push({index,round,mode:fresh?'newPage':'reload',times})
    }
    await page.close()
    if(isolated){await browser.close();browser=null}
  }
  assert.deepEqual(errors,[])
  for(const [index,path] of paths.entries()){
    const bytes=await readFile(path)
    assert.equal(createHash('sha256').update(bytes).digest('hex'),ids[index].sha256,'Player changed during sampling')
  }
  console.log(JSON.stringify({engine,isolated,hold,ids,unit:'ms',summary:describe(rows),rows},null,2))
} finally {await browser?.close()}
