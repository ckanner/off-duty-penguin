// Observe the standalone file in a new browser context, using its real
// animation clock. The only inputs are taps. Never attach to a CLI page.
import { createHash } from 'node:crypto'
import { readFile } from 'node:fs/promises'
import { pathToFileURL } from 'node:url'
import { resolve } from 'node:path'
import { strict as assert } from 'node:assert'
import { chromium } from 'playwright'
import sharp from 'sharp'
import { describe,schedule } from './sampling.mjs'

const player=resolve('out/play.html')
const digest=async()=>createHash('sha256').update(await readFile(player)).digest('hex')
const sha256=await digest()
const href=pathToFileURL(player).href
const patches=await Promise.all([
  ['markers/bonus',207,517],['markers/chase',207,517],['season/title-teaaim',100,129]
].map(async ([key,x,y])=>{
  const {info,data}=await sharp('qa/'+key+'.png').ensureAlpha().raw().toBuffer({resolveWithObject:true})
  return {x,y,w:info.width,h:info.height,rgba:data.toString('base64')}
}))
const rows=[]
const errors=[]
const order=schedule(2,Number(process.env.SAMPLES??10))
const browser=await chromium.launch({executablePath:process.env.CHROMIUM})
try{
  for(const {round,index} of order){
    const dpr=index+1
    const page=await browser.newPage({viewport:{width:390,height:761},hasTouch:true,deviceScaleFactor:dpr})
    page.on('pageerror',e=>errors.push(String(e)))
    page.on('request',r=>{if(r.url()!==href&&!r.url().startsWith('data:'))errors.push('Network access')})
    page.setDefaultTimeout(8000)
    await page.addInitScript(()=>{
      // Native load events, before any game handlers. Do not copy data URLs
      // or take a pixel reading every frame while the pictures are loading.
      const stats={opened:[],loaded:[],releases:[]}
      window.Image=class extends Image {
        constructor(...args){
          super(...args)
          stats.opened.push(performance.now())
          this.addEventListener('load',()=>stats.loaded.push(performance.now()),{once:true})
        }
      }
      const observe=new MutationObserver(()=>{
        if(document.querySelector('[data-ready=true]')){
          stats.ready=performance.now()
          observe.disconnect()
        }
      })
      observe.observe(document,{attributes:true,subtree:true,attributeFilter:['data-ready']})
      window.addEventListener('pointerup',e=>{
        if(!e.isTrusted)return
        stats.releases.push(performance.now())
        if(stats.releases.length===1)requestAnimationFrame(()=>{stats.frame=performance.now()})
        if(stats.releases.length===4){
          // Inspect the new title on the first animation callback that shows
          // its pixels. No reference image crosses the driver on this path.
          function waitForTitle(){
            stats.title=window.seasonMark(2)
            if(!stats.title)requestAnimationFrame(waitForTitle)
          }
          requestAnimationFrame(waitForTitle)
        }
      },true)
      window.launchRecord=stats
    })
    await page.goto(href)
    await page.waitForSelector('[data-ready=true]')
    const initial=await page.evaluate(()=>window.launchRecord)
    assert.equal(initial.loaded.length,5)
    assert.equal(initial.opened.length,5)
    const probe=async index=>{
      const result=await page.waitForFunction(i=>window.seasonMark(i),index,{polling:33})
      return result.jsonValue()
    }
    const tap=(x=164,y=308)=>page.touchscreen.tap(x,y)
    await tap()
    await page.waitForTimeout(720)
    // Prepare the three small reference crops in the page after the first
    // action. Serializing thousands of numbers on a critical tap would
    // include the test driver's transport delay in the observation.
    await page.evaluate(source=>{
      const refs=source.map(r=>({...r,rgba:Uint8Array.from(atob(r.rgba),ch=>ch.charCodeAt(0))}))
      window.seasonMark=i=>{
        const {x,y,w,h,rgba}=refs[i]
        const canvas=document.querySelector('canvas'),d=canvas.width/390
        const patch=document.createElement('canvas')
        patch.width=w;patch.height=h
        const c=patch.getContext('2d',{willReadFrequently:true})
        c.drawImage(canvas,x*d,y*d,w*d,h*d,0,0,w,h)
        const data=c.getImageData(0,0,w,h).data
        let delta=0
        for(let i=0;i<data.length;i+=4)for(let k=0;k<3;k++)delta+=Math.abs(data[i+k]-rgba[i+k])
        return delta/(w*h*3)<10&&performance.now()
      }
    },patches)
    const bonus=await probe(0)
    await tap(247,531)
    await tap()
    await page.waitForTimeout(720)
    const chase=await probe(1)
    assert.equal(await page.evaluate(()=>window.seasonMark(2)),false,'chapter 2 should not yet be on screen')
    await tap(247,531)
    await page.waitForFunction(()=>window.launchRecord.title)
    const {ready,opened,loaded,releases,frame,title}=await page.evaluate(()=>window.launchRecord)
    assert.equal(loaded.length,12)
    assert.equal(opened.length,12)
    assert.equal(releases.length,4)
    const [drop,quilt,second,next]=releases
    assert.ok(drop>=ready&&drop<=opened[5])
    assert.ok(bonus<=quilt&&quilt<=second&&second<chase&&chase<=next&&next<=title)
    for(let i=5;i<12;i++)assert.ok(opened[i]>=loaded[i-1]&&loaded[i]>=opened[i])
    const last=loaded.at(-1)
    const times={
      ready,firstTap:drop-ready,nextFrame:frame-drop,
      sevenLoads:last-drop,firstOptions:bonus-drop,secondOptions:chase-drop,
      lastLoadBeforeChase:chase-last,chapterTwo:title-next
    }
    assert.ok(Object.values(times).every(t=>Number.isFinite(t)&&t>=0))
    assert.deepEqual(errors,[])
    rows.push({round,index,mode:'dpr'+dpr,times,images:loaded.map(t=>t-drop)})
    await page.close()
  }
  assert.equal(await digest(),sha256)
  console.log(JSON.stringify({sha256,engine:browser.version(),unit:'ms',summary:describe(rows),rows},null,2))
} finally{await browser.close()}
