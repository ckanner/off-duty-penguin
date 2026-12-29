// Standalone file only. Read visible title pixels and CTA regions; do not
// expose or alter gameplay state. This never targets a platform preview.
import { chromium } from 'playwright'
import { readFile, writeFile, mkdir } from 'node:fs/promises'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { strict as assert } from 'node:assert'
import { sounds } from '../game/art.js'
import { verifyArt, verifyReactions } from './art-regression.mjs'

const player = pathToFileURL(resolve('out/play.html')).href
const dir = 'out/paths'
const titles = ['first','home','both','bag','second','sleep','voice']
const sheet = await readFile('out/web/assets/words.png', 'base64')
const browser = await chromium.launch({executablePath:process.env.CHROMIUM})
const issues = []
await mkdir(dir,{recursive:true})
await mkdir('out/routes',{recursive:true})

async function play(width, dpr) {
  const height = width * 13 / 6
  const p = await browser.newPage({viewport:{width,height},deviceScaleFactor:dpr,hasTouch:true})
  p.setDefaultTimeout(7000)
  p.on('pageerror', e => issues.push(String(e)))
  p.on('request', r => { if (!r.url().startsWith('data:') && r.url() !== player) issues.push(r.url()) })
  p.on('console', m => { if (['error','warning'].includes(m.type())) issues.push(m.text().slice(0,120)) })
  const time = new Date('2026-10-01T10:00:00Z')
  await p.clock.install({time})
  await p.clock.pauseAt(new Date(time.getTime()+1000))
  await p.goto(player)
  await p.waitForSelector('[data-ready=true]')
  assert.deepEqual(await p.locator('canvas').evaluate(c=>[c.width,c.height]),[width*dpr,height*dpr])
  const step = ms => p.clock.runFor(ms)
  const tap = (x=.47,y=.38) => p.touchscreen.tap(Math.round(x*width),Math.round(y*height))
  const capture = async (name,folder=dir) => {
    const base64 = await p.locator('canvas').evaluate(c=>c.toDataURL('image/png').split(',')[1])
    await writeFile(folder+'/dpr'+dpr+'-'+name+'.png',Buffer.from(base64,'base64'))
  }
  const sheetHandle = await p.evaluateHandle(async base64 => {
    const image = new Image()
    image.src = 'data:image/png;base64,' + base64
    await image.decode()
    return image
  }, sheet)
  // Project the independent source lettering over the expected location.
  // Only score opaque glyph samples, so light, camera and background can move.
  async function expectTitle(name, buttons=0, reply=false) {
    const row = (reply ? ['home','both','bag'] : titles).indexOf(name)
    assert.ok(row>=0)
    const sample = await p.evaluate(({row,img,reply}) => {
      const c = document.querySelector('canvas')
      const w = c.width, h = c.height
      const ref = document.createElement('canvas')
      ref.width = w
      ref.height = h
      const g = ref.getContext('2d',{willReadFrequently:true})
      g.drawImage(c,0,0)
      const actual = g.getImageData(0,0,w,h).data
      g.clearRect(0,0,w,h)
      const center = row === 0 || row === 4 ? 324 : 365
      const line = w*.6*252/872
      if (reply) {
        // The 720 x 1560 test stage is offset one design pixel upwards.
        const k=w/720
        g.drawImage(img,0,1980+row*96,576,96,151*k,694*k,236*k,39*k)
      } else g.drawImage(img,0,row*252,872,252,.2*w,center*w/720-line/2,.6*w,line)
      const expected = g.getImageData(0,0,w,h).data
      let total=0, match=0
      for (let i=0;i<expected.length;i+=4) {
        if (expected[i+3]<240) continue
        ++total
        const distance = Math.abs(expected[i]-actual[i])+Math.abs(expected[i+1]-actual[i+1])
          +Math.abs(expected[i+2]-actual[i+2])
        if (distance<62) match++
      }
      function fill(x, rgb) {
        const i = 4*((.7*h|0)*w+(x*w|0))
        return rgb.every((v,k)=>Math.abs(actual[i+k]-v)<6)
      }
      const gold = [255,188,104]
      const pair = fill(.245,[23,68,82]) && fill(.737,gold)
      const solo = fill(.345,gold) && fill(.657,gold)
      return {total, ratio:match/total, count:pair?2:solo?1:0}
    }, {row,img:sheetHandle,reply})
    assert.ok(sample.total>(reply?45:400) && sample.ratio>.92, (reply?'reply ':'')+name+' '+JSON.stringify(sample))
    assert.equal(sample.count,buttons,name+' controls')
  }
  const expectReply = name => expectTitle(name,0,true)
  const gesture = (type, id=40, x=.49, y=.42) => p.dispatchEvent('canvas','pointer'+type,{
    pointerId:id, pointerType:'touch',isPrimary:id===40,clientX:x*width,clientY:y*height,button:0
  })
  await expectTitle('first')
  await capture('first')
  await gesture('down')
  await gesture('move',40,.49,.14)
  await gesture('up')
  await gesture('down')
  await gesture('cancel')
  await gesture('up')
  await gesture('down')
  await gesture('down',41)
  await gesture('up',41)
  await gesture('up')
  await step(1550)
  await expectTitle('first')
  await tap(.46,.64) // at the moving sofa, same rule as tapping ice
  await step(328)
  await capture('crack')
  await tap() // cannot buy a second drop
  await step(856)
  await expectTitle('home')
  await gesture('down',40,.65,.70)
  await step(426)
  await gesture('up',40,.65,.70)
  await expectTitle('home',2)
  await capture('home')
  await tap(.65,.70)
  await expectTitle('second')
  await expectReply('home')
  await step(565)
  await capture('second')
  await tap(.61,.36)
  await step(1550)
  await expectTitle('sleep',2)
  await capture('sleep')
  await tap(.333,.7)
  await expectTitle('first')

  await step(1915)
  await tap(.43,.38)
  await step(1550)
  await expectTitle('both',2)
  await capture('both')
  await tap(.333,.70)
  await expectTitle('first')
  await step(2510)
  await tap(.60,.37)
  await step(1550)
  await expectTitle('bag',2)
  await capture('bag')
  await tap(.65,.70)
  await expectTitle('second')
  await expectReply('bag')
  await tap(.41,.35)
  await step(1550)
  await expectTitle('voice',2)
  await capture('voice')
  await tap(.333,.70)
  await expectTitle('first')
  // Run all six routes on a single page. Restarting must clear the old reply.
  for(const [origin,wait] of [['both',1913],['home',860],['bag',2410]]) {
    for(const ending of ['voice','sleep']) {
      await step(wait)
      await tap()
      await step(920)
      if(ending==='voice') await capture(origin+'-landing','out/routes')
      await step(640)
      await expectTitle(origin,2)
      await tap(.65,.70)
      await expectTitle('second')
      await expectReply(origin)
      await step(185)
      if (ending==='sleep') {
        await capture(origin+'-in','out/routes')
        await step(485)
        await expectReply(origin)
        await capture(origin+'-reply','out/routes')
      }
      if (origin==='both' && ending==='voice') {
        await p.evaluate(()=>dispatchEvent(new PageTransitionEvent('pagehide',{persisted:true})))
        await step(650)
        await tap()
        await p.evaluate(()=>dispatchEvent(new PageTransitionEvent('pageshow',{persisted:true})))
        await expectReply(origin)
      }
      await tap(.53,.43)
      await step(689)
      if (origin==='both') await capture(ending+'-before','out/routes')
      await step(273)
      if (origin==='both') await capture(ending+'-reaction','out/routes')
      await step(580)
      await expectTitle(ending,2)
      await tap(.333,.70)
      await expectTitle('first')
    }
  }
  await sheetHandle.dispose()
  if (dpr === 1) {
    const encoded = await Promise.all(sounds.map(s => readFile('out/web/assets/'+s+'.mp3','base64')))
    const playerSource = await readFile('out/play.html','utf8')
    for (const clip of encoded) assert.ok(playerSource.includes('data:audio/mpeg;base64,'+clip))
    const {decoded,match} = await p.evaluate(async ({files,names}) => {
      const ctx = new AudioContext()
      const results = [], clips = new Map()
      for (const [index,base64] of files.entries()) {
        const data = Uint8Array.from(atob(base64),v=>v.charCodeAt(0))
        const buffer = await ctx.decodeAudioData(data.buffer)
        const peak = buffer.getChannelData(0).reduce((v,x)=>Math.max(v,Math.abs(x)),0)
        results.push([buffer.numberOfChannels, buffer.duration, peak])
        clips.set(names[index],buffer.getChannelData(0))
      }
      // Match the decoded gasp waveform inside the actual MP3. Keep
      // the expected 80 ms independent of the authoring code.
      const a=clips.get('crack'), b=clips.get('gasp')
      const k=Math.round(ctx.sampleRate*.080)
      let dot=0, aa=0, bb=0
      for(let n=0;n<b.length;n++){
        dot+=a[n+k]*b[n]
        aa+=a[n+k]**2
        bb+=b[n]**2
      }
      await ctx.close()
      return {decoded:results,match:dot/Math.sqrt(aa*bb)}
    },{files:encoded,names:sounds})
    assert.ok(match>.65,'Missing or mistimed intake of breath in the first clip: '+match)
    console.log('Opening breath match at 80 ms',match.toFixed(3))
    for (const [index,[channels,duration,peak]] of decoded.entries()) {
      assert.equal(channels,1)
      assert.ok(duration>.06 && duration<(sounds[index]==='breeze'?.76:sounds[index]==='snore'?.65:.55) && peak>.04 && peak<.98)
    }
  }
  console.log('Local file',width+'x'+height,'DPR',dpr,'five visible endings, six combinations, three readable replies, resume, retry, bonus, replay, ignored contacts')
  await p.close()
}
try {
  await play(360,1)
  await play(390,2)
  assert.deepEqual(issues,[])
} finally { await browser.close() }
await verifyArt(dir)
await verifyReactions(dir,'out/routes')
