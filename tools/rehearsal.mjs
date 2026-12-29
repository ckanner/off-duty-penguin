// Review video of the independent browser player. Render through its real
// canvas taps on a controlled clock, then mix the original seven Foley files.
// Run npm run play first. Requires Chromium and ffmpeg with libx264.
import { chromium } from 'playwright'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { strict as assert } from 'node:assert'

const fps = 30, duration = 26
const release = (x,y,first,impact) => ({x,y,first,impact})
const taps = new Map([
  [27, release(.43,.37,'crack','bounce')],
  [105, release(.65,.7,'click')],
  [131, release(.61,.38,'swish','duvet')],
  [219, release(.5,.7,'click')],
  [291, release(.64,.38,'crack','thud')],
  [372, release(.65,.7,'click')],
  [435, release(.4,.37,'swish','pop')],
  [516, release(.5,.7,'click')],
  [574, release(.5,.37,'crack','thud')],
  [655, release(.65,.7,'click')],
  [691, release(.63,.37,'swish','duvet')]
])

const cues = []
for (const [frame, action] of taps) {
  cues.push([Math.round(frame*1000/fps),action.first])
  if (action.impact) cues.push([Math.round(frame*1000/fps)+517,action.impact])
}
const filters = cues.map(([ms],i) => '['+(i+1)+':a]adelay='+ms+':all=1[a'+i+']')
filters.push(cues.map((_,i)=>'[a'+i+']').join('')+'amix=inputs='+cues.length+':normalize=0,apad[audio]')
const browser = await chromium.launch({executablePath:process.env.CHROMIUM})
const ffmpeg = spawn('ffmpeg',[
  '-nostdin','-y','-loglevel','error','-f','image2pipe','-vcodec','mjpeg','-framerate',String(fps),'-i','pipe:0',
  ...cues.flatMap(([,id])=>['-i','foley/'+id+'.mp3']),'-filter_complex',filters.join(';'),
  '-map','0:v','-map','[audio]','-t',String(duration),'-c:v','libx264','-crf','17','-preset','fast',
  '-pix_fmt','yuv420p','-c:a','aac','-b:a','96k','-movflags','+faststart','out/rehearsal.mp4'
],{stdio:['pipe','ignore','inherit']})
const finished = once(ffmpeg,'close')
try {
  const page = await browser.newPage({viewport:{width:540,height:960},deviceScaleFactor:2,hasTouch:true})
  const start = new Date('2026-10-01T10:00:00Z')
  await page.clock.install({time:start})
  await page.clock.pauseAt(new Date(start.getTime()+1000))
  await page.goto(pathToFileURL(resolve('out/play.html')).href)
  await page.waitForSelector('[data-ready=true]')
  const stage = await page.locator('canvas').elementHandle()
  let last = 0
  for (let i=0;i<fps*duration;++i) {
    const ms = Math.round(i*1000/fps)
    if (i) await page.clock.runFor(ms-last)
    last=ms
    const tap = taps.get(i)
    if (tap) await page.touchscreen.tap(540*tap.x,960*tap.y)
    const still = await stage.evaluate(c => c.toDataURL('image/jpeg',.965).split(',')[1])
    if (!ffmpeg.stdin.write(Buffer.from(still,'base64'))) await once(ffmpeg.stdin,'drain')
  }
  ffmpeg.stdin.end()
  const [status] = await finished
  assert.equal(status,0)
  console.log('out/rehearsal.mp4', duration+'s',fps+'fps')
} finally {
  if (ffmpeg.exitCode === null) ffmpeg.kill()
  await browser.close()
}
