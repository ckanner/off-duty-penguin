// Independent offline player only. Official ZIP acceptance is a separate run
// through the CLI. Never feed these measurements to the host as evidence.
import assert from 'node:assert/strict'
import { mkdir,writeFile } from 'node:fs/promises'
import { chromium } from 'playwright'
import sharp from 'sharp'
import { layout } from '../lift/layout.js'
import { dialogueCheck } from './lift-dialogue.mjs'
import { frames } from '../lift/story.js'

const root='out/lift/review'
const url=new URL('../out/lift/play.html',import.meta.url).href
await mkdir(root,{recursive:true})
const browser=await chromium.launch({executablePath:process.env.CHROMIUM||undefined})
const reports=[]
try {
  async function exercise(width,height,dpr,hold) {
    const tag=width+'-'+dpr+(hold?'-paper':'')
    const page=await browser.newPage({viewport:{width,height},isMobile:true,hasTouch:true,
      deviceScaleFactor:dpr,offline:true})
    const errors=[]
    page.on('pageerror',e=>errors.push(e.message))
    page.on('console',m=>{ if (['warning','error'].includes(m.type())) errors.push(m.text().slice(0,150)) })
    page.on('request',r=>{if(!/^(file:|data:)/.test(r.url()))errors.push('External resource')})
    await page.addInitScript(withhold=>{
      const pending=[]
      if(withhold) {
        const Native=window.Image
        window.Image=class extends Native {
          set src(v) {pending.push(()=>{super.src=v})}
        }
        window.releaseImages=()=>pending.splice(0).forEach(load=>load())
      }
      const nativePlay=HTMLMediaElement.prototype.play
      window.notes=[]
      HTMLMediaElement.prototype.play=function(){
        const note={loop:this.loop,accepted:false}
        window.notes.push(note)
        const req=nativePlay.call(this)
        req.then(()=>note.accepted=true,err=>note.error=err.name)
        return req
      }
    },hold)
    const safeArea={left:width*.05,right:width*.95,top:height*.09,bottom:height*.86}
    const v=layout(width,height,{safeArea})
    function xy(b){return [b.x*v.unit,b.y*v.unit]}
    const tap=b=>page.touchscreen.tap(...xy(b))
    const canvas=page.locator('#game')
    const attr=name=>canvas.getAttribute('data-'+name)
    const wait=async shot=>{
      await page.locator('canvas[data-shot="'+shot+'"][data-choose="true"]').waitFor({timeout:6500})
    }
    const snapshots=[]
    async function snap(name) {
      const path=root+'/'+tag+'-'+name+'.png'
      await page.screenshot({path})
      const info=await sharp(path).stats()
      assert.ok(info.entropy>3,'Blank frame: '+path)
      snapshots.push(path)
    }
    await page.goto(url)
    await wait('open')
    if (!hold) await page.locator('canvas[data-finish]').waitFor()
    assert.equal(await attr('hint'),'false')
    await snap('open')
    const [x,y]=xy(v.buttons[0])
    await page.mouse.move(x,y); await page.mouse.down()
    assert.equal(await attr('pressed'),'kun')
    await page.mouse.move(x,y-27,{steps:3}); await page.mouse.move(x,y); await page.mouse.up()
    assert.equal(await attr('shot'),'open')
    await page.mouse.down()
    await page.waitForTimeout(590)
    await page.mouse.up()
    assert.equal(await attr('shot'),'open')
    await tap(v.pin)
    assert.equal(await attr('hint'),'true')
    await snap('hint')
    await tap(hold?v.buttons[1]:v.right)
    await tap(v.buttons[1])
    assert.equal(await attr('shot'),'b')
    assert.equal(await attr('choose'),'false')
    await wait('b')
    if (hold) assert.equal(await attr('finish'),null)
    await snap('b')
    await tap(v.buttons[0])
    await tap(v.buttons[0])
    assert.equal(await attr('shot'),'ba')
    await wait('ba')
    await snap('ba')
    if(hold) {
      assert.equal(await attr('finish'),null)
      await page.evaluate(()=>window.releaseImages())
      await page.locator('canvas[data-finish]').waitFor()
      assert.equal(await attr('shot'),'ba')
      await snap('restored')
    }
    await tap(v.buttons[1]);await wait('b')
    // Flipping the badge itself must have the same result as the right button.
    await tap(hold?v.buttons[1]:{x:v.actors.x+134*v.scale,y:v.ground-113*v.scale})
    await wait('bb')
    await snap('bb')
    await tap(v.buttons[0]);await wait('open')
    await tap(hold?v.left:v.buttons[0]);await wait('a')
    await snap('a')
    await tap(v.buttons[0]);await wait('aa')
    await snap('aa')
    await tap(v.buttons[1]);await wait('a')
    await tap(hold?v.pin:v.buttons[1]);await wait('ab')
    await snap('ab')
    for (const [w,h] of [[360,640],[414,896],[width,height]]) {
      await page.setViewportSize({width:w,height:h})
      await page.waitForFunction(([w,h,d])=>{
        const c=document.querySelector('canvas')
        return c.width===w*d && c.height===h*d
      },[w,h,dpr])
      assert.equal(await attr('shot'),'ab')
    }
    await tap(v.buttons[0]);await wait('open')
    const timing=await page.evaluate(()=>{
      const c=document.querySelector('canvas')
      return {msFromScript:Number(c.dataset.ready),decoded:Number(c.dataset.finish),
        scriptedWait:!!window.releaseImages,audio:window.notes,domNodes:document.querySelectorAll('canvas').length}
    })
    assert.ok(timing.decoded>=timing.msFromScript)
    assert.equal(timing.domNodes,1)
    const played=timing.audio.filter(x=>x.accepted)
    assert.equal(played.filter(x=>x.loop).length,1,'one accepted music loop')
    assert.ok(played.filter(x=>!x.loop).length>=18,'missing effects')
    assert.ok(timing.audio.every(x=>!x.error || ['NotAllowedError','AbortError'].includes(x.error)))
    assert.deepEqual(errors,[])
    await page.close()
    const images=await Promise.all(snapshots.slice(0,8).map(async(file,i)=>({
      input:await sharp(file).resize(230).png().toBuffer(),left:i%4*230,top:Math.floor(i/4)*Math.round(230*height/width)
    })))
    await sharp({create:{width:920,height:2*Math.round(230*height/width),channels:3,background:'#0a1c24'}})
      .composite(images).jpeg({quality:88}).toFile(root+'/'+tag+'-sheet.jpg')
    const result={tag,width,height,dpr,heldImages:hold,msFromScript:timing.msFromScript,
      decoded:timing.decoded,acceptedClips:played.length,shots:snapshots.length,endings:Object.keys(frames).filter(x=>x.length===2)}
    console.log(JSON.stringify(result))
    return result
  }
  for(const device of [[390,844,2,false],[320,568,1,false],[430,932,2,true]]) reports.push(await exercise(...device))
  // Mouse clicks must use the letterboxed canvas coordinates. Sidebars are inert.
  const desktop=await browser.newPage({viewport:{width:1440,height:860},offline:true})
  await desktop.goto(url)
  const surface=desktop.locator('canvas[data-finish]')
  const rect=await surface.boundingBox()
  assert.ok(Math.abs(rect.width/rect.height-9/16)<.002 && rect.x>400)
  await desktop.mouse.click(rect.x-48,rect.height*.69)
  assert.equal(await surface.getAttribute('data-shot'),'open')
  await surface.click({position:{x:rect.width*.664,y:rect.height*.6}})
  await desktop.locator('canvas[data-shot="b"][data-choose="true"]').waitFor({timeout:4000})
  await surface.click({position:{x:rect.width*.34,y:rect.height*.71}})
  await desktop.locator('canvas[data-shot="ba"][data-choose="true"]').waitFor({timeout:4000})
  await desktop.screenshot({path:root+'/desktop.png'})
  await desktop.close()
  await dialogueCheck(browser,url,root)
  await writeFile(root+'/offline.json',JSON.stringify(reports,null,2)+'\n')
} finally {await browser.close()}
