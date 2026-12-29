// An edit of the offline player. Capture original canvas poses through real
// browser tap handlers. Mix the packaged Foley at the observed play calls,
// never infer speaker latency from this controlled-clock edit.
import { chromium } from 'playwright'
import { execFileSync, spawn } from 'node:child_process'
import { once } from 'node:events'
import { join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { strict as assert } from 'node:assert'
import { mkdtemp, readFile, rename, rm, writeFile } from 'node:fs/promises'
import { createHash } from 'node:crypto'
import { sounds } from '../game/art.js'

const fps=30, duration=26
const taps=new Map([
  [27,[.43,.37]], [105,[.65,.7]], [131,[.61,.38]], [219,[.5,.7]],
  [291,[.64,.38]], [372,[.65,.7]], [435,[.4,.37]], [516,[.5,.7]],
  [574,[.5,.37]], [655,[.65,.7]], [691,[.63,.37]]
])
const expected=[
  'crack','gasp','bounce','sigh','click','glide','swish','duvet','sigh','click','glide',
  'crack','gasp','thud','clasp','click','glide','swish','pop','gasp','click','glide',
  'crack','gasp','thud','clasp','click','glide','swish','duvet','sigh'
]
const soundtrack=await Promise.all(sounds.map(async id=>{
  const b64=await readFile('out/web/assets/'+id+'.mp3','base64')
  return ['data:audio/mpeg;base64,'+b64,id]
}))
const movie=resolve('out/rehearsal.mp4'), input=resolve('out/play.html')
const hash=async f=>createHash('sha256').update(await readFile(f)).digest('hex')
const source=await hash(input)
const dir=await mkdtemp(resolve('out/film-'))
const silent=join(dir,'silent.mp4'),mixed=join(dir,'with-foley.mp4')
const browser=await chromium.launch({executablePath:process.env.CHROMIUM})
const ffmpeg=spawn('ffmpeg',[
  '-nostdin','-loglevel','error','-f','image2pipe','-vcodec','mjpeg','-framerate',String(fps),'-i','pipe:0',
  '-c:v','libx264','-crf','17','-preset','fast','-pix_fmt','yuv420p',silent
],{stdio:['pipe','ignore','inherit']})
const finished=once(ffmpeg,'close')
try {
  const page=await browser.newPage({viewport:{width:540,height:960},deviceScaleFactor:2,hasTouch:true})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  const start=new Date('2026-10-01T10:00:00Z')
  await page.clock.install({time:start})
  await page.clock.pauseAt(new Date(start.getTime()+1000))
  await page.addInitScript(entries=>{
    const ids=new Map(entries)
    const cues=[]
    Object.defineProperty(window,'recordedCues',{value:cues})
    const native=HTMLMediaElement.prototype.play
    HTMLMediaElement.prototype.play=function(...args){
      const id=ids.get(this.src)
      cues.push({id:id??'unknown',at:performance.now()})
      return native.apply(this,args)
    }
  },soundtrack)
  await page.goto(pathToFileURL(input).href)
  await page.waitForSelector('[data-ready=true]')
  const stage=await page.locator('canvas').elementHandle()
  const base=await page.evaluate(()=>performance.now())
  let last=0
  for(let i=0;i<fps*duration;++i){
    const ms=Math.round(i*1000/fps)
    if(i)await page.clock.runFor(ms-last)
    last=ms
    if(taps.has(i)){
      const [x,y]=taps.get(i)
      await page.touchscreen.tap(540*x,960*y)
    }
    if(i===27)assert.deepEqual(await page.evaluate(()=>window.recordedCues.map(c=>c.id)),['crack'])
    const still=await stage.evaluate(c=>c.toDataURL('image/jpeg',.965).split(',')[1])
    if(!ffmpeg.stdin.write(Buffer.from(still,'base64')))await once(ffmpeg.stdin,'drain')
  }
  ffmpeg.stdin.end()
  const [status]=await finished
  assert.equal(status,0)
  const cues=await page.evaluate(t0=>window.recordedCues.map(m=>[Math.round(m.at-t0),m.id]),base)
  assert.deepEqual(errors,[])
  assert.deepEqual(cues.map(([,id])=>id),expected)
  assert.equal(cues[0][0],900)
  assert.ok(cues.every(([ms],i)=>ms>=0&&ms<duration*1000&&(!i||ms>cues[i-1][0])))
  assert.equal(await hash(input),source)
  const filters=cues.map(([ms],i)=>'['+(i+1)+':a]adelay='+ms+':all=1[a'+i+']')
  filters.push(cues.map((_,i)=>'[a'+i+']').join('')+'amix=inputs='+cues.length+':normalize=0,apad[audio]')
  execFileSync('ffmpeg',[
    '-nostdin','-loglevel','error','-i',silent,
    ...cues.flatMap(([,id])=>['-i','out/web/assets/'+id+'.mp3']),'-filter_complex',filters.join(';'),
    '-map','0:v','-map','[audio]','-t',String(duration),'-c:v','copy',
    '-c:a','aac','-b:a','128k','-movflags','+faststart',mixed
  ],{stdio:'inherit'})
  await rename(mixed,movie)
  await writeFile('out/rehearsal.json',JSON.stringify({source,movie:await hash(movie),fps,duration,cues},null,2)+'\n')
  console.log('out/rehearsal.mp4',duration+'s',fps+'fps',cues.length,'observed cues')
} finally {
  if(ffmpeg.exitCode===null)ffmpeg.kill()
  await browser.close()
  await rm(dir,{recursive:true,force:true})
}
