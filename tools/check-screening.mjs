// Exercise the independent HTML only. Do not visit the optional studio link.
import {chromium} from 'playwright'
import * as fs from 'node:fs/promises'
import * as path from 'node:path'
import * as url from 'node:url'
import {strict as assert} from 'node:assert'
const s=await fs.mkdtemp(path.resolve('out/room-check-'))
const origin=url.pathToFileURL(path.resolve('out/acceptance/index.html')).href
const kit=process.argv[2]==='--kit'
if(process.argv.length!==(kit?3:2))throw Error('Usage: node tools/check-screening.mjs [--kit]')
const start=kit?url.pathToFileURL(path.resolve('index.html')).href:origin
const b=await chromium.launch({executablePath:process.env.CHROMIUM,headless:true})
const failures=[]
try{
 for(const [w,h] of [[1360,860],[1024,768],[853,1000],[390,844],[320,664]]){
 const p=await b.newPage({viewport:{width:w,height:h},deviceScaleFactor:w<400?2:1,hasTouch:w<400,acceptDownloads:true})
 p.setDefaultTimeout(7000)
 p.on('pageerror',e=>failures.push(e.message))
 p.on('request',e=>{if(!e.url().startsWith('file:'))failures.push('outside request')})
 p.on('console',m=>{if(['warning','error'].includes(m.type()))failures.push(m.text().replace(/#.*/,'').slice(0,100))})
 const hit=async k=>w<400?p.locator(k).tap():p.locator(k).click()
 const overflow=async key=>assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'horizontal scroll '+w+' '+key)
 const checkImage=()=>p.evaluate(async()=>{await Promise.all(Array.from(document.images).filter(x=>x.hasAttribute('src')).map(x=>x.decode()));await document.fonts.ready})
 const shot=async k=>p.screenshot({path:s+'/room-'+w+'-'+k+'.jpg',quality:91,scale:'css'})
 await p.goto(start,{waitUntil:'domcontentloaded'})
 await p.waitForURL(origin,{waitUntil:'load'})
 if(kit){
   const options=await p.evaluate(()=>['local','proof','prior'].map(k=>window.screening[k]??null))
   assert.deepEqual(options,[null,null,null])
   for(const k of ['local','inspection','prior'])assert.equal(await p.locator('#'+k).isVisible(),false)
 }
 await checkImage()
 await p.waitForTimeout(230)
 await overflow('start')
 assert.equal(await p.locator('#postbox').getAttribute('open'),null)
 assert.equal(await p.locator('.cut').count(),3)
 await shot('start')
 const available=await p.locator('video').evaluate(v=>v.canPlayType('video/mp4; codecs="avc1.640028, mp4a.40.2"'))
 assert.ok(available,'No H.264 on this browser')
 const urls=await p.evaluate(()=>Array.from(document.links).map(a=>a.href).filter(h=>h.startsWith('file:')).map(h=>h.split('#')[0]))
 for(const href of urls)await fs.access(url.fileURLToPath(href))
 if(w===1360||w===390){
 for(let j=0;j<3;j++){
   if(j)await hit('.cut:nth-child('+(j+1)+')')
   assert.equal(await p.locator('.cut[aria-pressed=true] strong').textContent(),['猫批的也算','撤回周末失败','白总说两句'][j])
   await hit('#play')
   await p.waitForFunction(()=>document.querySelector('video').currentTime>.21)
   assert.equal(await p.locator('#issue').isVisible(),false)
   assert.equal(await p.locator('#filmPlayer').evaluate(v=>Math.round(v.duration)),[58,48,62][j])
   for(const k of [5,2,4,3,1]){
     const at=await p.evaluate(([n,k])=>window.screening.movies[n].part[k-1][0],[j,k])
     await hit('.jump:nth-child('+k+')')
     await p.waitForFunction(t=>{
       const v=document.querySelector('video')
       return !v.paused&&!v.seeking&&v.currentTime>t+.056&&v.currentTime<t+2
     },at)
   }
   await p.locator('video').evaluate(v=>v.pause())
   if(w>400){
     const [tab]=await Promise.all([p.waitForEvent('popup'),hit('#save')])
     await tab.waitForLoadState('domcontentloaded')
     assert.equal(tab.url(),url.pathToFileURL(path.resolve('out/reels/'+['friday','monday','snore'][j]+'.mp4')).href)
     await tab.close()
   }
 }
 }
 await hit('#episodes button:nth-child(7)')
 await hit('#next')
 assert.equal(await p.locator('#epname').textContent(),'沙发只有一张')
 for(let i=1;i<=7;i++){
   await hit('#episodes button:nth-child('+i+')')
   await checkImage()
   assert.match(await p.locator('#still').getAttribute('src'),new RegExp('scene'+i+'[.]jpg'))
   await overflow('episode'+i)
   if(i===4){await p.locator('#guide').evaluate(e=>e.scrollIntoView());await shot('guide')}
 }
 await hit('#postbox summary')
 await p.waitForSelector('.postcard img')
 assert.equal(await p.locator('.postcard').count(),6)
 const labels=[]
 for(const card of await p.locator('.postcard').all()) {
  for(const tab of await card.locator('button').all()){
   if(w<400)await tab.tap();else await tab.click()
   await checkImage()
   assert.equal(await tab.getAttribute('aria-pressed'),'true')
   labels.push(await card.locator('img').getAttribute('src'))
  }
 }
 assert.equal(new Set(labels).size,13)
 await p.locator('#endings').evaluate(e=>e.scrollIntoView())
 await overflow('letters')
 await shot('letters')
 await hit('#postbox summary')
 assert.equal(await p.locator('#postbox').getAttribute('open'),null)
 await p.locator('#speed').evaluate(e=>e.scrollIntoView())
 const current=await p.evaluate(()=>window.screening.measures)
 const rows=await p.locator('#measurement tr').allTextContents()
 if(current)assert.deepEqual(rows,[current.labels,...current.rows].map(r=>r.join('')))
 else assert.deepEqual(rows,[])
 await shot('speed')
 await overflow('footer')
 if(await p.locator('#inspection').isVisible()){
   await hit('#inspection summary')
   await p.waitForSelector('#shot2[src]')
   const n=await p.locator('#testPath option').count()
   assert.ok(n>=17)
   const groups=await p.evaluate(()=>window.screening.proof.list)
   assert.equal(n,groups.length)
   const records=await p.evaluate(()=>window.screening.proof.count)
   assert.equal(records,groups.reduce((s,g)=>s+(g.frames.length-1)*2,0))
   for(const [i,g] of groups.entries()){
     if(w!==1360&&i!==0&&i!==n-1)continue
     await p.locator('#testPath').selectOption(''+i)
     assert.equal(await p.locator('#backFrame').isDisabled(),true)
     await p.locator('#scrub').press('End')
     await p.waitForFunction(idx=>document.getElementById('scrub').value==idx,String(g.frames.length-1))
     await checkImage()
     assert.equal(await p.locator('#aheadFrame').isDisabled(),true)
     for(const d of [1,2]){
       const href=await p.locator('#open'+d).getAttribute('href')
       const ref=await p.locator('#see'+d).getAttribute('href')
       assert.deepEqual([href,ref],g.frames.at(-1).images[d-1])
       await fs.access(url.fileURLToPath(new URL(ref,origin)))
     }
     await hit('#backFrame');await hit('#aheadFrame')
     await checkImage()
     if(i===0){
       await p.locator('.audit').evaluate(e=>e.scrollIntoView({block:'center'}))
       await shot('audit')
     }
     await overflow('audit')
   }
   if(w===1360){
      for(const g of groups)for(const a of g.frames)for(const row of a.images)for(const link of row)await fs.access(url.fileURLToPath(new URL(link,origin)))
   }
   await hit('#inspection summary')
 }
 if(w===1360){
   await hit('#watch')
   await p.waitForFunction(()=>!document.querySelector('video').paused)
   const next=p.context().waitForEvent('page')
   await hit('.cta')
   const player=await next
   await player.waitForSelector('[data-ready=true]')
   assert.equal(await p.locator('video').evaluate(v=>v.paused),true)
   await player.close()
 }
 console.log('screen',w,h,'photos',labels.length,'media',available)
 await p.close()
 }
}finally{await b.close()}
assert.deepEqual(failures,[])
