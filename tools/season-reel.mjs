// Screen the standalone player. This edit uses actual taps, canvas frames
// and observed requests for the packaged Foley, not simulator or device logs.
import { chromium } from 'playwright'
import { execFileSync, spawn } from 'node:child_process'
import { once } from 'node:events'
import { join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { strict as assert } from 'node:assert'
import { mkdir, mkdtemp, readFile, rename, rm, writeFile } from 'node:fs/promises'
import { createHash } from 'node:crypto'
import { sounds } from '../game/art.js'
import { beats } from '../game/series-sound.js'

const fps=30
const spots={drop:[.461,.41],a:[.333,.7],b:[.65,.7],mail:[.633,.321]}
const solo=[27,'drop','crack bounce sigh','沙发归我']
const blanket=[105,'b','click glide','接被子']
const sleep=[131,'drop','swish duvet sigh','今晚已关机']
const chase=[219,'b','click','谁回谁主讲']
const hug=[458,'b','paw','先抱周五']
const share=[1146,'b','lost','今日彻底失联']
const edits={
  // One continuous performance. See two versions of the final sofa
  // by reliving the stamp, preserving the evidence from Friday night.
  friday:{title:'猫批的也算',duration:58,shots:[
    solo,blanket,sleep,chase,
    [318,'drop','tea','奶茶归小困'],[406,'b','click','查爪印'],hug,
    [546,'b','click','闹钟塞哪儿'],[645,'drop','hush','闹钟也睡了'],
    [739,'b','click','周五主持'],[798,'b','tuck','给白总盖被子'],
    [888,'b','click','公文包代签'],[981,'drop','rescue','周五翻案'],
    [1090,'b','click','上天台'],share,
    [1260,'mail','flip','公文包来信'],[1388,'a','click','回到合影'],
    [1432,'b','click','改结局'],[1482,'drop','leave','这回盖休假'],
    [1562,'b','click','回到天台'],[1611,'a','carpet','地毯自愿的']
  ]},
  monday:{title:'撤回周末失败',duration:48,shots:[
    [76,'drop','crack thud clasp','包抢了沙发'],[156,'b','click glide','接被子'],
    [231,'drop','swish pop gasp','误接语音'],[318,'b','click','谁回谁主讲'],
    [419,'drop','red','小困回了收到'],[514,'a','click','睡到早会'],
    [574,'b','tuck','白总睡吧'],[659,'b','click','公文包代签'],
    [751,'drop','work','今晚值班'],[832,'b','click','轮到小困'],
    [883,'a','duty','谁回谁值班'],[995,'mail','flip','小困来信'],
    [1113,'b','click','重演第七集'],[1155,'b','hired','工牌归包'],
    [1260,'mail','flip','公文包的特长'],[1378,'a','click','回到合影']
  ]},
  snore:{title:'白总说两句',duration:62,shots:[
    solo,blanket,sleep,chase,
    [267,'drop','red','猫喝了奶茶'],[361,'b','click','查爪印'],
    [414,'a','file','第十九版'],[502,'b','click','闹钟塞哪儿'],
    [602,'drop','ring','公文包比我敬业'],[690,'b','click','小困主持'],
    [750,'a','play','听完最后一秒'],[849,'b','click','白总亲自盖'],
    [942,'drop','leave','休假'],[1023,'b','click','上天台'],
    [1073,'b','all','全员散会'],[1180,'mail','flip','白总来信'],
    [1289,'b','click','重演第二集'],[1386,'drop','tea','让猫回收到'],
    [1462,'a','click','周五主持'],[1502,'b','tuck','给白总盖上被子'],
    [1573,'b','click','公文包代签'],[1621,'drop','leave','换一张单子'],
    [1689,'b','click','上天台'],[1722,'b','guest','再挤一位']
  ]}
}
const keys=process.argv.slice(2)
const selected=keys.length?keys:Object.keys(edits)
assert.ok(selected.length>0 && selected.every(k=>Object.hasOwn(edits,k)))
const soundtrack=await Promise.all(sounds.map(async id=>{
  const b64=await readFile('out/web/assets/'+id+'.mp3','base64')
  return ['data:audio/mpeg;base64,'+b64,id]
}))
const boardsOnly=process.env.STILLS==='1'
if(!boardsOnly)execFileSync('ffmpeg',['-version'],{stdio:'ignore'})
const dir=resolve(boardsOnly?'out/shot-check':'out/reels'),input=resolve('out/play.html'),url=pathToFileURL(input).href
const hash=async f=>createHash('sha256').update(await readFile(f)).digest('hex')
const source=await hash(input)
await mkdir(dir,{recursive:true})
const browser=await chromium.launch({executablePath:process.env.CHROMIUM})

async function render(name) {
  const {title,duration,shots}=edits[name]
  const taps=new Map(shots.map(([f,key])=>[f,key]))
  assert.equal(taps.size,shots.length)
  assert.ok(shots.every(([f,k],i)=>spots[k]&&f<fps*duration&&f>(shots[i-1]?.[0]??0)))
  const expected=shots.flatMap(([,,key])=>beats[key]?.map(([,id])=>id)??key.split(' '))
  const markers=new Set([0, ...shots.map(([f])=>f-2),fps*duration-1])
  const stills={}
  const output=n=>join(dir,name+n)
  const tmp=await mkdtemp(join(dir,name+'-'))
  const silent=join(tmp,'silent.mp4'), mixed=join(tmp,'sound.mp4')
  const movie=output('.mp4')
  const page=await browser.newPage({viewport:{width:540,height:960},deviceScaleFactor:2,hasTouch:true})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.on('request',r=>{if(r.url()!==url&&!r.url().startsWith('data:'))errors.push('non-local resource')})
  const ffmpeg=boardsOnly?null:spawn('ffmpeg',[
    '-nostdin','-loglevel','error','-f','image2pipe','-vcodec','mjpeg','-framerate',String(fps),'-i','pipe:0',
    '-c:v','libx264','-crf','17','-g','60','-preset','fast','-threads','3','-pix_fmt','yuv420p',silent
  ],{stdio:['pipe','ignore','inherit']})
  // Turn a failed encoder into an immediate error, including a pipe
  // that closes while Chromium is still producing frames.
  let broken
  if(ffmpeg)ffmpeg.stdin.on('error',e=>{broken=e})
  const finished=ffmpeg?once(ffmpeg,'close').catch(e=>{broken=e;return [1]}):null
  try {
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
    await page.goto(url)
    await page.waitForSelector('[data-ready=true]')
    const stage=await page.locator('canvas').elementHandle()
    const base=await page.evaluate(()=>performance.now())
    const takes=output('-stills')
    await mkdir(takes,{recursive:true})
    let last=0
    for(let i=0;i<fps*duration;i++){
      if(boardsOnly&&!taps.has(i)&&!markers.has(i))continue
      const ms=Math.round(i*1000/fps)
      if(i)await page.clock.runFor(ms-last)
      last=ms
      if(taps.has(i)){
        const [x,y]=spots[taps.get(i)]
        await page.touchscreen.tap(540*x,960*y)
      }
      if(!boardsOnly||markers.has(i)){
        const frame=Buffer.from(await stage.evaluate(c=>c.toDataURL('image/jpeg',.965).split(',')[1]),'base64')
        if(markers.has(i)){
          stills[i]=createHash('sha256').update(frame).digest('hex')
          await writeFile(join(takes,String(i).padStart(4,'0')+'.jpg'),frame)
        }
        if(broken)throw broken
        if(ffmpeg)await new Promise((done,fail)=>{
          ffmpeg.stdin.write(frame,error=>error?fail(error):done())
        })
      }
    }
    if(ffmpeg){
      ffmpeg.stdin.end()
      const [status]=await finished
      if(broken)throw broken
      assert.equal(status,0)
    }
    assert.equal(Object.keys(stills).length,markers.size)
    const cues=await page.evaluate(t0=>window.recordedCues.map(m=>[Math.round(m.at-t0),m.id]),base)
    assert.deepEqual(errors,[])
    assert.deepEqual(cues.map(([,id])=>id),expected)
    assert.equal(cues[0][0],Math.round(shots[0][0]*1000/fps))
    assert.ok(cues.every(([ms],i)=>ms>=0&&ms<duration*1000&&(!i||ms>cues[i-1][0])))
    assert.equal(await hash(input),source)
    if(ffmpeg){
      const filters=cues.map(([ms],i)=>'['+(i+1)+':a]adelay='+ms+':all=1[a'+i+']')
      filters.push(cues.map((_,i)=>'[a'+i+']').join('')+'amix=inputs='+cues.length+':normalize=0,apad[audio]')
      execFileSync('ffmpeg',[
        '-nostdin','-loglevel','error','-i',silent,
        ...cues.flatMap(([,id])=>['-i','out/web/assets/'+id+'.mp3']),'-filter_complex',filters.join(';'),
        '-map','0:v','-map','[audio]','-t',String(duration),'-c:v','copy',
        '-c:a','aac','-b:a','128k','-movflags','+faststart',mixed
      ],{stdio:'inherit'})
      await rename(mixed,movie)
      await writeFile(output('.json'),JSON.stringify({source,movie:await hash(movie),title,fps,duration,cues,shots,stills},null,2)+'\n')
    }
    console.log(title,duration+'s',shots.length,'taps,',cues.length,'cues',boardsOnly?'stills':movie)
  }finally{
    if(ffmpeg&&ffmpeg.exitCode===null)ffmpeg.kill()
    await page.close()
    await rm(tmp,{recursive:true,force:true})
  }
}
try{for(const k of selected)await render(k)}
finally{await browser.close()}
