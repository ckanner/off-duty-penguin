// Walk the separate, file-only storyboard. Never opens a host project.
import { chromium } from 'playwright'
import { strict as assert } from 'node:assert'
import { mkdir, writeFile } from 'node:fs/promises'
import { createHash } from 'node:crypto'
import { join } from 'node:path'
import sharp from 'sharp'
const browser=await chromium.launch({executablePath:process.env.CHROMIUM||undefined})
const dir='out/boards'
await mkdir(dir,{recursive:true})
try{
 const errors=[]
 for(const [width,height] of [[1360,880],[390,844],[320,640]]){
  const p=await browser.newPage({viewport:{width,height},hasTouch:true,deviceScaleFactor:width===1360?2:1})
  p.setDefaultTimeout(7000)
  p.on('pageerror',e=>errors.push(String(e)))
  p.on('request',r=>{if(!r.url().startsWith('file:'))errors.push('non-local resource')})
  await p.goto(new URL('../design/season/index.html',import.meta.url).href)
  await p.waitForFunction(()=>window.ready)
  const tap=id=>p.locator('#'+id).tap()
  const see=async(title)=>{
    assert.equal(await p.locator('#title').innerText(),title)
    assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth),width)
    assert.ok(await p.evaluate(()=>[...document.querySelectorAll('figure button:not([hidden])')].every(x=>x.getAttribute('aria-label')&&x.getBoundingClientRect().height>=29)))
  }
  const jump=async n=>p.locator('nav button').nth(n-1).tap()
  const take=async()=>p.locator('canvas').screenshot()
  const snap=async label=>p.screenshot({path:join(dir,label+'-'+width+'.jpg'),quality:87,fullPage:true})
  const walk=async sequence=>{for(const button of sequence)await tap(button)}
  const outcomes=new Set()
  const panels=[]
  await see('沙发只有一张')
  await snap('opening')
  for(let n=1;n<=7;n++){
   await jump(n)
   if(n===2||n===5)await snap('scene-'+n)
   const img=await take()
   if(width===1360) panels.push(await sharp(img).resize(196).png().toBuffer())
   if(n===1){
    await walk('bb')
    await see('群聊没下班')
    if(width===1360)panels.push(await sharp(await take()).resize(196).png().toBuffer())
    await walk('ab')
    await see('奶茶算谁的')
    await jump(1)
   }
   for(const btn of await p.locator('#branches button').all()){
    await btn.tap()
    assert.equal(await btn.getAttribute('aria-pressed'),'true')
    const data=await take()
    const signature=createHash('sha256').update(data).digest('hex')
    assert(!outcomes.has(signature))
    outcomes.add(signature)
    await see(await btn.innerText())
    if(width===1360) {
     const name=await btn.getAttribute('data-pose')
     await writeFile(join(dir,name+'.png'),data)
     panels.push(await sharp(data).resize(196).png().toBuffer())
    }
   }
  }
  assert.equal(outcomes.size,20)
  const notes=new Set()
  const finals=['地毯自愿的','再挤一位','全员散会','今日彻底失联','谁回谁值班','工牌归包']
  for(const [index,n] of [7,3,3,3,7,6].entries()){
   await p.locator('#branches button').nth(index).tap()
   await see(finals[index])
   const scene=()=>p.locator('canvas').screenshot({style:'#frame button:hover{background:transparent!important}'})
   const held=await scene()
   await tap('mail')
   assert(await p.locator('#mail').isHidden())
   assert.equal(await p.locator('#b').getAttribute('aria-label'),'重演第 '+n+' 集')
   const letter=await take()
   assert(!letter.equals(held))
   notes.add(createHash('sha256').update(letter).digest('hex'))
   if(index===0||index===4)await snap('letter-'+index)
   await tap('a')
   const after=await scene()
   assert(held.equals(after),'a letter must close back to its own final frame '+width+' '+index)
   await tap('mail')
   await tap('b')
   await see(n===3?'终稿又长了一版':n===6?'这个章算谁的':'沙发还只有一张')
   await jump(7)
  }
  assert.equal(notes.size,6)
  await jump(3)
  await tap('run')
  await tap('b')
  await see('审批人周五')
  if(width===1360) {
    await snap('continuous')
    await p.waitForFunction(()=>document.querySelector('#title').innerText==='闹钟也想请假',null,{timeout:7500})
    await see('闹钟也想请假')
  }
  await tap('run')
  assert.equal(await p.locator('#run').getAttribute('aria-pressed'),'false')
  await tap('reset')
  await walk('bbbbbbbbbbabbbb')
  await see('今日彻底失联')
  await snap('final')
  await tap('prev')
  await see('沙发还只有一张')
  await walk('bb')
  await see('这个章算谁的')
  await tap('a')
  await see('猫批的也算')
  await tap('reset')
  await walk('ababaa')
  await see('谁在早会打呼')
  assert.match(await p.locator('#chain').innerText(),/小困主持.*睡过夜班/)
  await walk('bbabb')
  await see('工牌归包')
  const on=await take()
  await tap('still')
  assert(await p.locator('#a').isHidden())
  assert(!on.equals(await take()))
  await tap('still')
  assert(await p.locator('#a').isVisible())
  await tap('a');await see('沙发只有一张')
  if(width===1360){
   const cols=7
   await sharp({create:{width:cols*200,height:396*Math.ceil(panels.length/cols),channels:3,background:'#18333a'}})
    .composite(panels.map((input,i)=>({input,left:i%cols*200,top:Math.floor(i/cols)*396})))
    .jpeg({quality:91}).toFile(join(dir,'board.jpg'))
  }
  console.log(width,'seven chapters, 20 distinct holds plus the original quilt scene, two story arcs, six letters, exact return and clean still toggle')
  await p.close()
 }
 assert.deepEqual(errors,[])
} finally{await browser.close()}
