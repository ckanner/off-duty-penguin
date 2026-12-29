// Standalone player only. Real taps and visible pixels. The clock changes
// frame spacing, never the choice, actor positions or stored progress.
import { chromium } from 'playwright'
import { mkdir,readFile,writeFile } from 'node:fs/promises'
import { resolve,join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { createHash } from 'node:crypto'
import assert from 'node:assert/strict'
import { titlesigns } from '../game/types.js'
import { cards } from '../design/season/lines.mjs'
import { layout } from '../game/layout.js'

const captions={
  fileAim:['先抢稿','先抱猫'], kunHost:['播语音','盖被子'], catHost:['播语音','盖被子'],
  sitAim:['给猫坐','一起挤'],workKun:['照单值班','派包去'],workCat:['照单值班','派包去']
}
for(const [keys,row] of [
  ['tea red',['睡到早会','查爪印']],['paw file',['再选','藏闹钟']],
  ['hush ring',['再藏','去早会']],['play tuck',['再选','去盖章']],
  ['leave work rescue',['重盖','上天台']],['lost all carpet guest duty hired',['从头追','改结局']]
]) for(const k of keys.split(' ')) captions[k]=row
const hash=b=>createHash('sha256').update(b).digest('hex')
// An optional second pair stresses the short canvas and a tall phone. Keep
// their photos out of the regular inspection gallery and CI artifact.
const extra=process.env.PORTRAIT_EDGES==='1'
const sizes=extra?[[320,568,1],[430,932,2]]:[[390,761,1],[360,780,2]]
const dir=extra?'out/season-edges':'out/season'
const source=resolve('out/play.html'),player=pathToFileURL(source).href
const digest=hash(await readFile(source))
await mkdir(dir,{recursive:true})
const browser=await chromium.launch({executablePath:process.env.CHROMIUM})
const allIssues=[]
const assets=Object.fromEntries(await Promise.all(['tickets','premiere','friday'].map(async k=>
  [k,await readFile('design/season/plates/'+k+'.png','base64')])))
async function screen(width,height,dpr){
  const p=await browser.newPage({viewport:{width,height},deviceScaleFactor:dpr,hasTouch:true})
  const view=layout(width,height,{safeArea:{left:0,top:0,right:width,bottom:height},avoidAreas:[]})
  assert.ok(!view.collided)
  const shots={},seen=new Set(), prefix='dpr'+dpr+'-'
  p.setDefaultTimeout(9000)
  p.on('pageerror',e=>allIssues.push(String(e)))
  p.on('request',r=>{if(r.url()!==player&&!r.url().startsWith('data:')) allIssues.push('Not offline')})
  p.on('console',m=>{if(['warning','error'].includes(m.type()))allIssues.push(m.text().slice(0,140))})
  const base=Date.UTC(2026,10,2)
  await p.clock.install({time:new Date(base)})
  await p.clock.pauseAt(new Date(base+1000))
  await p.goto(player)
  await p.waitForSelector('[data-ready=true]')
  const ref=await p.evaluateHandle(async assets=>{
    const result={}
    for(const [id,data] of Object.entries(assets)){
      const img=new Image()
      img.src='data:image/png;base64,'+data
      await img.decode()
      result[id]=img
    }
    return result
  },assets)
  const run=ms=>p.clock.runFor(ms)
  const touch=(x,y)=>p.touchscreen.tap(Math.round(x*width),Math.round(y*height))
  const drop=()=>touch(.454,.41), a=()=>touch(.33,.70), b=()=>touch(.645,.70)
  const still=async()=>Buffer.from(await p.locator('canvas').evaluate(c=>c.toDataURL().split(',')[1]),'base64')
  async function expect(key,exportAs=key,papers=[],labels=captions[key]||[],extra=[],pressed=-1){
    const rows=[[key,360,324*view.h/1560,432,126]]
    for(const [i,label] of labels.entries()){
      const {left,right}=view.first[i]
      rows.push([label,(left+right)/2,.7*view.h+(pressed===i?4:0),right-left-20,54])
    }
    for(const [name,x,y,w,h] of papers){
      const {origin,scale}=view.pose
      rows.push([name,view.stage.x+(x-360)*scale,origin+y*scale,w*scale,h*scale])
    }
    rows.push(...extra)
    const scores=await p.evaluate(({refs,rows,uw,uh})=>{
      const c=document.querySelector('canvas')
      const copy=document.createElement('canvas')
      copy.width=c.width;copy.height=c.height
      const g=copy.getContext('2d',{willReadFrequently:true})
      g.drawImage(c,0,0)
      const tmp=document.createElement('canvas')
      tmp.width=c.width;tmp.height=c.height
      const ctx=tmp.getContext('2d',{willReadFrequently:true})
      ctx.setTransform(c.width/uw,0,0,c.height/uh,0,0)
      return rows.map(([[id,x,y,w,h],dx,dy,maxW,maxH])=>{
        const f=Math.min(maxW/w,maxH/h)
        ctx.clearRect(0,0,uw,uh)
        ctx.drawImage(refs[id],x,y,w,h,dx-w*f/2,dy-h*f/2,w*f,h*f)
        const box=[Math.floor((dx-w*f/2)*c.width/uw),Math.floor((dy-h*f/2)*c.height/uh),
          Math.ceil(w*f*c.width/uw),Math.ceil(h*f*c.height/uh)]
        const src=ctx.getImageData(...box).data, dst=g.getImageData(...box).data
        let count=0,match=0
        for(let i=0;i<src.length;i+=4)if(src[i+3]>228){
          count++
          if(Math.abs(src[i]-dst[i])+Math.abs(src[i+1]-dst[i+1])+Math.abs(src[i+2]-dst[i+2])<70)match++
        }
        return [count,match/count]
      })
    },{refs:ref,rows:rows.map(([id,...args])=>[titlesigns[id],...args]),uw:view.w,uh:view.h})
    scores.forEach(([samples,ratio],i)=>assert.ok(samples>(i===0?300:44) && ratio>.91,
      [width,key,rows[i][0],samples,ratio].join(' ')))
    seen.add(key)
    if (exportAs) {
      const data=await still()
      shots[exportAs]={key,sha256:hash(data),scores}
      await writeFile(join(dir,prefix+exportAs+'.png'),data)
    }
  }
  const paper=(isLeft,split,slot,active)=>
    [isLeft?'休假':'加班',(slot===0?253:459)+split/2,active?866:881,
      175+(slot===0?split:-split),75]
  const signAt=async(clerk,onLeft,wide=false,name=clerk)=>{
    const split=wide?-38:0
    await expect(clerk,name,[paper(clerk==='signBoss',split,0,onLeft),paper(clerk!=='signBoss',split,1,!onLeft)])
  }
  async function opening(seat,bed){
    await run(seat)
    await drop()
    await run(1550)
    await b()
    await run(bed)
    await drop()
    await run(1630)
    await writeFile(join(dir,prefix+(bed>400?'sleep':'voice')+'.png'),await still())
    await b()
    await run(162)
    await expect('teaAim',seat===61?'teaAim':'teaOther')
    if(seat===61 && bed===111) {
      // Let the chair make exactly one extra pass. The two white marks
      // under the drink precede its gold dot on the way back.
      await run(1574)
      await expect('teaAim','teaWait')
      await run(2066)
    }
  }
  async function action(f,ms,key,out=key){
    await f()
    await run(ms)
    await expect(key,out)
  }
  const enter=(key,ms=154)=>action(b,ms,key)
  const letters={
    carpet:['周五','我挠松的那半边，','是给你坐的。','挤一挤，还能坐下谁？',7],
    guest:['白总','我没打呼。','是眼镜在磨牙。','这回先查查爪印。',2],
    all:['白总','散会那两个字，','是我说的梦话。','让猫回话，你接奶茶。',2],
    duty:['小困','撤回消息成功。','撤回周末失败。','金扣也能挂工牌。',7],
    catDuty:['周五','我只拍了一下。','他们给我排了九条命。','金扣也能挂工牌。',7],
    hired:['公文包','入职表问我特长。','我写了，能装。','换张单子盖盖看。',6],
    lost:['公文包','周末一共八条消息。','都咽了。有点撑。','拿走稿子，猫还管吗？',3]
  }
  const unseal=()=>touch(.592,height===761?.316:.338)
  async function readLetter(key,as){
    const [who,line1,line2,hint,n]=letters[as]
    await unseal()
    await run(95)
    await b() // replay cannot leak through a turning page
    await run(333)
    const cy=(Math.max(view.heading.y+68,view.stage.y-315*view.scale)+
      Math.min(view.line.y-56,view.stage.y+315*view.scale))/2
    const lines=[['周一来信',372,cy-171,169,72],[who,321,cy-121,112,who.length===3?66:55],
      ['08:59',455,cy-121,113,62],
      [line1,360,cy-48,387,75],[line2,360,cy+25,387,75],[hint,360,cy+159,366,68]]
    await expect(key,'mail-'+as,[],['回片尾','重演第 '+n+' 集'],lines)
    const before=hash(await still())
    await run(555)
    assert.equal(hash(await still()),before,'postcard should hold')
    await a()
    await run(45)
  }
  const end=async(f,key,as=key)=>{
    await action(f,2440,key,as)
    const before=hash(await still())
    await run(470)
    assert.equal(hash(await still()),before,key+' must stay on screen')
    if(letters[as]){
      await readLetter(key,as)
      assert.equal(hash(await still()),before,'closing mail should restore '+as)
    }
  }
  async function faceAboveBlanket(){
    const {count,visible}=await p.evaluate(({img,view})=>{
      const source=document.querySelector('canvas')
      const copy=()=>{
        const scratch=document.createElement('canvas')
        scratch.width=source.width;scratch.height=source.height
        return scratch.getContext('2d',{willReadFrequently:true})
      }
      const actual=copy(),ref=copy()
      actual.drawImage(source,0,0)
      const {scale,origin}=view.pose,x=409,y=752,width=153
      const dx=source.width/view.w, dy=source.height/view.h
      const cx=(view.stage.x+(x-360)*scale)*dx, cy=(origin+y*scale)*dy
      ref.translate(cx,cy);ref.scale(dx*scale,dy*scale);ref.rotate(-.051)
      const ratio=img.width/1254, height=426/542*width
      ref.drawImage(img,660*ratio,754*ratio,542*ratio,426*ratio,-width/2,-height/2,width,height)
      const box=[cx-40*dx*scale,cy-27*dy*scale,68*dx*scale,58*dy*scale]
      const expected=ref.getImageData(...box).data, observed=actual.getImageData(...box).data
      let count=0,visible=0
      for(let i=0;i<observed.length;i+=4)if(expected[i+3]>225){
        count++
        if(Math.abs(expected[i]-observed[i])+Math.abs(expected[i+1]-observed[i+1])
          +Math.abs(expected[i+2]-observed[i+2])<68)visible++
      }
      return {count,visible}
    },{img:await ref.getProperty('friday'),view})
    assert.ok(count>420 && visible/count>.92,'Blanket obscures Friday: '+visible+'/'+count)
    shots.lost.faceVisible=visible/count
  }
  async function interrupted() {
    const gesture=(kind,id=9,x=.645,y=.7)=>p.dispatchEvent('canvas','pointer'+kind,{
      clientX:x*width,clientY:y*height,pointerId:id,isPrimary:id===9,button:0,pointerType:'touch'
    })
    await gesture('down');await gesture('move',9,.645,.34);await gesture('up')
    await gesture('down');await gesture('cancel');await gesture('up')
    await gesture('down');await gesture('down',10);await gesture('up',10);await gesture('up')
    await gesture('down');await run(603);await gesture('up')
    await touch(.47,.70)
    await expect('fileAim',null)
  }
  await opening(61,675)
  await drop()
  await run(515)
  await a() // no overnight skip while the drink is moving
  await run(1270)
  await expect('tea')
  await enter('fileAim')
  await interrupted()
  await action(a,1740,'file')
  await action(a,202,'fileAim')
  await action(b,1760,'paw')
  await enter('clockAim',1720)
  await action(drop,1780,'ring')
  await action(a,195,'clockAim')
  await action(drop,1750,'hush')
  await enter('catHost')
  await action(a,2190,'play')
  await action(a,221,'catHost')
  await action(b,1820,'tuck')
  await b();await run(142);await signAt('signBag',true,true)
  await drop()
  await run(563)
  await writeFile(join(dir,prefix+'mistake.png'),await still())
  await run(1690)
  await expect('rescue')
  await enter('sitAim',560)
  await end(b,'lost')
  await faceAboveBlanket()
  await b();await run(1660);await signAt('signBag',false,true,'wider')
  await action(drop,1730,'leave')
  await enter('sitAim',562)
  await end(a,'carpet')
  await a()

  await opening(2570,55)
  await action(drop,1730,'red')
  await enter('fileAim')
  await action(a,1770,'file')
  await enter('clockAim')
  await action(drop,1770,'ring')
  await enter('kunHost')
  await action(a,2190,'play')
  await b();await run(130);await signAt('signBoss',true)
  await action(drop,1730,'leave','bossLeave')
  await enter('sitAim',535)
  await end(b,'all')
  await b();await run(1660);await signAt('signBoss',false,false,'onWork')
  await action(drop,1740,'work')
  await enter('workKun',568)
  await end(a,'duty')
  await b();await run(1685)
  await action(drop,1740,'work')
  await enter('workKun',537)
  await end(b,'hired')
  await a()

  await opening(61,112)
  await action(drop,1760,'tea')
  await action(a,967,'catHost','overnight')
  await action(b,1730,'tuck','shortTuck')
  await b();await run(160);await signAt('signBag',true,false,'shortSign')
  await action(drop,1810,'work','noEvidence')
  await enter('workCat',546)
  await end(a,'duty','catDuty')
  await b();await run(1600)
  await action(drop,1800,'leave','shortLeave')
  await a();await run(1600)
  await signAt('signBag',false,false,'redo')
  await action(drop,1825,'leave','redoLeave')
  await enter('sitAim',564)
  await end(b,'guest')
  await a()
  await opening(61,111)

  // Turn it on at the fork, never bypass the choice. End-to-end,
  // including the optional switch, the long route now takes twelve taps.
  const toggle=()=>touch(.681,.329)
  await drop()
  await run(1807)
  await expect('tea','beforeAuto')
  await toggle()
  await run(4250)
  await expect('tea','autoOn')
  await b()
  await run(3532)
  await expect('fileAim',null)
  await b()
  await run(2270)
  await expect('paw','countdown')
  // Hold "retry" across the original deadline. A long contact isn't a
  // short tap. Leave the same complete reading interval after release.
  await run(1860)
  await p.mouse.move(Math.round(.33*width),Math.round(.7*height))
  await p.mouse.down()
  await run(3420)
  await expect('paw',null,[],captions.paw,[],0)
  await p.mouse.up()
  await run(2630)
  await expect('paw',null)
  await run(640)
  await expect('clockAim','autoAlarm')
  await drop()
  await run(4880)
  await expect('catHost','autoMeeting')
  await b()
  await run(4890)
  await expect('signBag','autoSign')
  await drop()
  await run(2510)
  await expect('rescue','autoRescue')
  await run(3230)
  await expect('sitAim','autoRoof')
  await end(b,'lost','autoLost')
  await run(3370)
  await expect('lost',null)
  await b()
  await run(1577)
  await drop()
  await run(5738)
  await expect('leave','manualAfterEnd')
  // Retake only the final decision from the letter. The clock is still
  // quiet and the earlier cat paw still counts toward the hidden finale.
  await enter('sitAim',571)
  await end(a,'carpet','giveUp')
  await unseal();await run(550)
  await action(b,320,'sitAim','retakeSeat')
  await end(b,'lost','sharedAgain')
  await unseal();await run(400)
  await action(b,284,'fileAim','retakeFile')
  await action(a,6150,'file','manualRetake')
  assert.deepEqual(seen,new Set(Object.keys(cards)))
  await ref.dispose();await p.close()
  console.log(width+'×'+height,'DPR',dpr,seen.size,'headlines, visible action labels, stamp targets, chronology, six endings, seven letters and two targeted retakes')
  return {width,height,dpr,shots}
}
try {
  const reports=[]
  for(const size of sizes)reports.push(await screen(...size))
  assert.equal(hash(await readFile(source)),digest)
  assert.deepEqual(allIssues,[])
  await writeFile(join(dir,'paths.json'),JSON.stringify({sha256:digest,browser:browser.version(),reports},null,2)+'\n')
} finally {await browser.close()}
