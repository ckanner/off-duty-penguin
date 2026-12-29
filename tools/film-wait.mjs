// The reviewer is standalone HTML. Simulate an unresponsive decoder and
// delayed play promises without a movie, codec, network or simulator.
import {chromium} from 'playwright'
import {readFile,writeFile,copyFile,mkdtemp,rm} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'

const dir=await mkdtemp(join(tmpdir(),'penguin reviewer '))
const source=name=>new URL('../design/screening/'+name,import.meta.url)
const browser=await chromium.launch({executablePath:process.env.CHROMIUM})
try{
  const template=await readFile(source('index.html'),'utf8')
  const movies=['friday','monday','snore'].map(key=>({
    key,title:key,tag:key,duration:58,beats:[],part:[[0,'开场'],[29,'签字']]
  }))
  const html=template.replace('/*SCREENING*/null',JSON.stringify({movies}))
    .replace('<script src="screen.js"></script>','')
  const file=join(dir,'index.html')
  await writeFile(file,html)
  await copyFile(source('screen.css'),join(dir,'screen.css'))
  const page=await browser.newPage({viewport:{width:320,height:664}})
  page.setDefaultTimeout(6000)
  const errors=[]
  page.on('pageerror',error=>errors.push(error.message))
  page.on('request',r=>{if(!r.url().startsWith('file:'))errors.push('unexpected non-local request')})
  const epoch=Date.UTC(2026,11,29)
  await page.clock.install({time:new Date(epoch)})
  await page.clock.pauseAt(new Date(epoch+1000))
  await page.goto(pathToFileURL(file).href)
  const video=page.locator('video')
  assert.equal(await video.getAttribute('src'),null)
  await video.evaluate(v=>{
    const state=window.mediaTest={calls:[],readyState:0,paused:true,at:0}
    // Stand in for src so assigning it never starts a real decoder.
    const has=v.hasAttribute.bind(v),remove=v.removeAttribute.bind(v)
    v.hasAttribute=k=>has(k==='src'?'data-movie':k)
    v.removeAttribute=k=>remove(k==='src'?'data-movie':k)
    Object.defineProperties(v,{
      src:{get:()=>v.dataset.movie,set:u=>{v.dataset.movie=u}},
      currentTime:{get:()=>state.at,set:t=>{state.at=t}},
      readyState:{get:()=>state.readyState},
      paused:{get:()=>state.paused}
    })
    v.load=()=>{state.at=state.readyState=0}
    v.pause=()=>{if(!state.paused){state.paused=true;v.dispatchEvent(new Event('pause'))}}
    v.play=()=>{
      state.paused=false
      v.dispatchEvent(new Event('play'))
      return new Promise((resolve,reject)=>state.calls.push({resolve,reject,movie:v.src,at:state.at}))
    }
  })
  await page.addScriptTag({content:await readFile(source('screen.js'),'utf8')})
  const tick=ms=>page.clock.fastForward(ms)
  const hit=selector=>page.locator(selector).click()
  const hidden=async()=>assert.equal(await page.locator('#issue').isVisible(),false)
  const notice=async file=>{
    assert.equal(await page.locator('#issue').isVisible(),true)
    assert.ok(await page.locator('#waitingPoster').isVisible())
    assert.equal(await page.locator('#filename').innerText(),'out/reels/'+file)
    assert.equal(await page.locator('#original').getAttribute('download'),file)
    assert.equal(await page.locator('#original').getAttribute('href'),new URL('../reels/'+file,page.url()).href)
    for(const id of ['#retry','#original']){
      const rect=await page.locator(id).boundingBox()
      assert.ok(rect.x>=0&&rect.x+rect.width<=320&&rect.height>=44)
    }
  }
  const issued=()=>page.evaluate(()=>window.mediaTest.calls.map(s=>[s.movie.split('/').at(-1),s.at]))
  const recover=()=>video.evaluate(v=>{
    window.mediaTest.readyState=4
    v.dispatchEvent(new Event('playing'))
    window.mediaTest.calls.at(-1).resolve()
  })
  await tick(6000);await hidden();assert.deepEqual(await issued(),[])
  await hit('.jump:nth-child(2)')
  await tick(3999);await hidden()
  await tick(1);await notice('friday.mp4')
  await page.locator('#retry').focus()
  await page.keyboard.press('Enter')
  await hidden()
  assert.deepEqual(await issued(),[['friday.mp4',29],['friday.mp4',29]])
  await tick(4001);await notice('friday.mp4')
  await recover()
  await hidden()
  assert.equal(await page.locator('#waitingPoster').isVisible(),false)

  // A genuine pause or the end of a film must leave the viewer in peace.
  await video.evaluate(v=>{window.mediaTest.readyState=2;v.dispatchEvent(new Event('waiting'))})
  await tick(1300);await video.evaluate(v=>v.pause())
  await tick(6000);await hidden()
  await hit('.cut:nth-child(2)');await hit('#play')
  await tick(1600)
  await hit('.cut:nth-child(3)')
  await tick(5000);await hidden()
  await hit('#play')
  await page.evaluate(()=>window.mediaTest.calls.at(-2).reject(new Error('earlier movie')))
  await tick(200);await hidden()
  await page.evaluate(()=>window.mediaTest.calls.at(-1).reject(new Error('cannot decode')))
  await notice('snore.mp4')
  assert.equal(await page.locator('#notice').innerText(),'浏览器没能播放')
  await hit('#retry');await recover()
  await tick(5000);await hidden()
  await video.evaluate(v=>{
    Object.defineProperty(v,'ended',{value:true})
    v.dispatchEvent(new Event('ended'))
  })
  await tick(4800);await hidden()
  assert.ok(await page.locator('#play').isVisible())
  assert.deepEqual(errors,[])
  console.log('Offline screening recovery, chapter retry, stale failure, pause and ending OK')
}finally{
  await browser.close()
  await rm(dir,{recursive:true,force:true})
}
