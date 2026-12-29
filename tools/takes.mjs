// Inspect the real offline release by ordinary touch, with a fixed clock
// for repeatability. The platform ZIP and simulator are never instrumented.
import { chromium } from 'playwright'
import { mkdir, writeFile } from 'node:fs/promises'
import { join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { createHash } from 'node:crypto'
import sharp from 'sharp'
import assert from 'node:assert/strict'

const folder=resolve('out/takes')
await mkdir(folder,{recursive:true})
const browser=await chromium.launch({executablePath:process.env.CHROMIUM,
  args:['--disable-accelerated-2d-canvas']})
const rows=['home','both','bag','sleep','voice']
const shots=[560,736,864,976,1088,1232,1536]
const tiles=[]
const failures=[]

// Read the independently drawn title, not the target time or the game state.
// A different ending can still produce seven different pictures.
async function checkSlate(shot, key) {
  const i=key==='first'?0:[2,3,4,6,7][rows.indexOf(key)]
  const frame=await sharp(shot).resize(315,683).removeAlpha().raw().toBuffer()
  const expected=await sharp('docs/artboards.png').extract({
    left:i%4*315,top:Math.floor(i/4)*683,width:315,height:683
  }).removeAlpha().raw().toBuffer()
  let count=0,delta=0
  for(let y=132;y<189;y++)for(let x=62;x<254;x++)for(let channel=0;channel<3;channel++){
    const at=3*(y*315+x)+channel
    delta+=Math.abs(frame[at]-expected[at])
    count++
  }
  assert.ok(delta/count<15,key+' wrong hold title '+delta/count)
}
try {
  const p=await browser.newPage({viewport:{width:360,height:780},deviceScaleFactor:2,hasTouch:true})
  const href=pathToFileURL(resolve('out/play.html')).href
  p.on('pageerror',e=>failures.push(e.message))
  p.on('request',r=>{if(!r.url().startsWith('data:')&&r.url()!==href)failures.push('network request')})
  const time=new Date('2026-10-01T10:00:00Z')
  await p.clock.install({time})
  await p.clock.pauseAt(new Date(+time+1000))
  await p.goto(href)
  await p.waitForSelector('[data-ready=true]')
  const stage=await p.locator('canvas').elementHandle()
  const image=async()=>Buffer.from(await stage.evaluate(c=>c.toDataURL().split(',')[1]),'base64')
  const step=ms=>p.clock.runFor(ms)
  const tap=(x=160,y=286)=>p.touchscreen.tap(x,y)
  await step(192)
  const before=await image()
  await writeFile(join(folder,'aim.png'),before)
  await p.mouse.move(144,301)
  await p.mouse.down()
  const press=await image()
  assert.ok(!press.equals(before),'the press should be visible before release')
  await writeFile(join(folder,'press.png'),press)
  await p.mouse.move(144,244)
  await p.mouse.up()
  const cancel=await image()
  assert.ok(cancel.equals(before),'a swipe must clear the feedback without releasing')
  await writeFile(join(folder,'cancel.png'),cancel)
  await p.reload()
  await p.waitForSelector('[data-ready=true]')
  const canvas=await p.locator('canvas').elementHandle()
  const grab=async()=>Buffer.from(await canvas.evaluate(c=>c.toDataURL().split(',')[1]),'base64')
  async function sequence(key) {
    const unique=new Set()
    await tap()
    await writeFile(join(folder,key+'-release.png'),await grab())
    let last=0
    for(const [col,at] of shots.entries()){
      await step(at-last)
      last=at
      const shot=await grab()
      if(col===shots.length-1)await checkSlate(shot,key)
      await writeFile(join(folder,key+'-'+at+'.png'),shot)
      const input=await sharp(shot).extract({left:92,top:464,width:536,height:576}).resize(222).png().toBuffer()
      unique.add(createHash('sha256').update(input).digest('hex'))
      tiles.push({input,top:rows.indexOf(key)*245+4,left:col*227+4})
    }
    assert.ok(unique.size>=5,key+' has insufficient visible changes')
  }
  await step(864)
  await sequence('home')
  await tap(235,546)
  await step(960)
  await sequence('sleep')
  await tap(120,546)
  await checkSlate(await grab(),'first')
  await step(1912)
  await sequence('both')
  await tap(120,546)
  await step(2416)
  await sequence('bag')
  await tap(235,546)
  await step(144)
  await sequence('voice')
  await tap(120,546)
  await checkSlate(await grab(),'first')
  assert.deepEqual(failures,[])
  await sharp({create:{width:227*shots.length+3,height:245*rows.length+3,channels:3,background:'#051d24'}})
    .composite(tiles).jpeg({quality:94,chromaSubsampling:'4:4:4'}).toFile(join(folder,'proof.jpg'))
  console.log(rows,shots,tiles.length,'frames saved to out/takes')
} finally {await browser.close()}
