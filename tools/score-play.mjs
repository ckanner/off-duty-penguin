// Observe actual local HTMLMediaElement playback. The two policies apply to
// isolated test browsers only. No play, pause or decoding result is mocked.
import { chromium } from 'playwright'
import { strict as assert } from 'node:assert'
import { readFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'

const url=pathToFileURL(resolve('out/play.html')).href
const mp3=async key=>'data:audio/mpeg;base64,'+await readFile('out/web/assets/'+key+'.mp3','base64')
for(const auto of [true,false]){
  const policy=auto?'no-user-gesture-required':'document-user-activation-required'
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM,args:['--autoplay-policy='+policy]})
  try{
    const page=await browser.newPage({viewport:{width:390,height:761},hasTouch:true})
    const errors=[]
    page.on('pageerror',e=>errors.push(e.message))
    page.on('request',r=>{if(r.url()!==url&&!r.url().startsWith('data:'))errors.push('network request')})
    page.setDefaultTimeout(9000)
    await page.addInitScript(({music,ice})=>{
      const native=HTMLMediaElement.prototype.play
      const stats={requests:0,heard:0,denied:0,ice:0,reused:true,ready:true,volume:[]}
      let bed
      HTMLMediaElement.prototype.play=function(...args){
        if(this.src===music){
          stats.requests++
          stats.ready&&=document.querySelector('canvas')?.dataset.ready==='true'
          if(!bed){
            bed=this
            bed.addEventListener('playing',()=>stats.heard++)
            bed.addEventListener('volumechange',()=>stats.volume.push(bed.volume))
          }
          stats.reused&&=bed===this
          const result=native.apply(this,args)
          result.catch(e=>{if(e.name==='NotAllowedError')stats.denied++})
          return result
        }
        if(this.src===ice)this.addEventListener('playing',()=>stats.ice++,{once:true})
        return native.apply(this,args)
      }
      window.readBed=()=>({...stats,time:bed?.currentTime,paused:bed?.paused,loop:bed?.loop,duration:bed?.duration})
    },{music:await mp3('clockwork'),ice:await mp3('crack')})
    await page.goto(url)
    await page.waitForFunction(()=>window.readBed().heard+window.readBed().denied>0)
    const read=()=>page.evaluate(()=>window.readBed())
    const first=await read()
    assert.equal(first.ready,true)
    assert.equal(first.loop,true)
    assert.equal(first.requests,1)
    assert.equal(first.denied,auto?0:1)
    await page.touchscreen.tap(161,289)
    await page.waitForFunction(()=>{const b=window.readBed();return b.ice&&b.time>.1&&b.volume.includes(.4)})
    await page.waitForFunction(()=>{const b=window.readBed();return b.volume.at(-1)===1&&b.time>1.7})
    const held=await read()
    assert.equal(held.requests,auto?1:2)
    assert.equal(held.ice,1)
    assert.ok(held.volume.some(v=>v>.4&&v<1))
    assert.ok(Math.abs(held.duration-16.4)<.07)
    await page.evaluate(()=>window.dispatchEvent(new PageTransitionEvent('pagehide',{persisted:true})))
    const stopped=await read()
    assert.equal(stopped.paused,true)
    await page.waitForTimeout(170)
    assert.equal((await read()).time,stopped.time)
    await page.evaluate(()=>window.dispatchEvent(new PageTransitionEvent('pageshow',{persisted:true})))
    await page.waitForFunction(t=>window.readBed().time>t+.15,stopped.time)
    if(auto){
      // Run across a real loop seam. A second JS play call would mask a restart.
      await page.waitForFunction(()=>window.readBed().time>15.9,undefined,{timeout:23000})
      await page.waitForFunction(()=>window.readBed().time<1)
    }
    const back=await read()
    assert.equal(back.reused,true)
    assert.equal(back.requests,held.requests+1)
    assert.equal(back.paused,false)
    assert.deepEqual(errors,[])
    console.log(policy,'requests',back.requests,'denied',back.denied,'ice',back.ice,'length',back.duration,'loop seam checked',auto)
  }finally{await browser.close()}
}
