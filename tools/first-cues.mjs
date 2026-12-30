// Record only the team's self-contained offline player. These pictures locate
// the moving sofa on screen. They never set position, inject a tap or alter a result.
import assert from 'node:assert/strict'
import { copyFile, readFile, writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { chromium } from 'playwright'
import sharp from 'sharp'

const player=pathToFileURL(resolve('out/play.html')).href
const write=process.argv[2]==='--write'
const cuts=[
  ['sofa-home',875,74,343,78,155],
  ['lead1536',1536,210,374,89,130],
  ['lead1616',1616,210,374,89,130],
  ['near1',1648,213,374,86,130],
  ['near2',1712,213,374,86,130],
  ['near3',1744,218,374,86,130],
  ['near4',1776,224,374,86,130],
  ['near5',1808,228,374,86,130],
  ['near6',1840,231,374,86,130],
  ['edge3',1840,208,374,86,130],
  ['right',2656,256,355,64,155]
]
const browser=await chromium.launch({executablePath:process.env.CHROMIUM})
const issues=[]
const updates=[]
try {
  const page=await browser.newPage({viewport:{width:390,height:761},deviceScaleFactor:1,hasTouch:true})
  const epoch=Date.UTC(2026,11,1)
  await page.clock.install({time:new Date(epoch)})
  await page.clock.pauseAt(new Date(epoch+1000))
  page.on('pageerror',e=>issues.push(e.message))
  page.on('request',r=>{if(!r.url().startsWith('data:')&&r.url()!==player)issues.push('external resource')})
  await page.goto(player)
  await page.waitForSelector('[data-ready=true]',{timeout:6000})
  const raw=im=>im.removeAlpha().raw().toBuffer()
  let time=0
  for (const [name,ms,left,top,width,height] of cuts){
    if(ms>time)await page.clock.runFor(ms-time)
    time=ms
    const canvas=await page.locator('canvas').evaluate(c=>c.toDataURL('image/png').split(',')[1])
    const file='qa/markers/'+name+'.png'
    const src=sharp(Buffer.from(canvas,'base64'))
    const aside=await raw(src.clone().extract({left:125,top:347,width:140,height:45}))
    const cue=await raw(sharp('qa/markers/aside.png'))
    assert.ok(cue.equals(aside),'Check opening artwork at '+name)
    const png=await src.extract({left,top,width,height}).removeAlpha().png().toBuffer()
    const old=await raw(sharp(file)),next=await raw(sharp(png))
    assert.equal(old.length,next.length)
    // Preserve the physical cue below the window even when the dialogue changes.
    const start=(height-64)*width*3
    let drift=0
    for(let i=start;i<old.length;i++)drift+=Math.abs(old[i]-next[i])
    drift/=old.length-start
    console.log(name,'lower 64 px mean absolute difference',drift.toFixed(2))
    assert.ok(drift<8,'Moving sofa timing changed at '+name)
    const mirrored=name==='right'||name==='sofa-home'
    if(!write){
      assert.ok(old.equals(next),name+' needs regeneration')
      if(mirrored)assert.deepEqual(await readFile(file),await readFile('qa/season/'+name+'.png'))
    }
    updates.push({file,png,mirrored,name})
  }
  assert.deepEqual(issues,[])
} finally {await browser.close()}
if(write)for(const {file,png,mirrored,name} of updates){
  await writeFile(file,png)
  if(mirrored)await copyFile(file,'qa/season/'+name+'.png')
}
