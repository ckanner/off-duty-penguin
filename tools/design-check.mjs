import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { createHash } from 'node:crypto'
const browser = await chromium.launch({executablePath:process.env.CHROMIUM || undefined})
const url=pathToFileURL(resolve('design/index.html')).href
try {
  for (const [width,height] of [[1280,900],[390,844],[320,640]]) {
    const p=await browser.newPage({viewport:{width,height},hasTouch:true,deviceScaleFactor:width===390?2:1})
    const issues=[]
    p.on('request',r=>{if(!r.url().startsWith('file:'))issues.push(r.url())})
    p.on('pageerror',e=>issues.push(String(e)))
    p.setDefaultTimeout(5000)
    await p.goto(url)
    assert.equal(await p.evaluate(()=>window.ready),true)
    const current=async(k)=>{
      assert.equal(await p.locator('nav [aria-pressed=true]').getAttribute('data-key'),k)
      assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
    }
    const seen = new Set()
    for(const key of ['first','crack','home','both','bag','second','sleep','voice']){
      await p.locator('[data-key='+key+']').tap()
      await current(key)
      const takes=p.locator('.acts')
      const ending=['home','both','bag','sleep','voice'].includes(key)
      assert.equal(await takes.isVisible(),ending)
      if(ending){
        const frames=[]
        for(const panel of await takes.locator('canvas').all()){
          frames.push(createHash('sha256').update(await panel.screenshot()).digest('hex'))
        }
        assert.equal(new Set(frames).size,3,key+' needs a distinct reaction before the hold')
      }
      const shot=await p.locator('#stage').screenshot()
      assert.ok(shot.length>12000)
      seen.add(createHash('sha256').update(shot).digest('hex'))
    }
    assert.equal(seen.size,8)
    const replies=new Set()
    for(const key of ['home','both','bag']){
      await p.locator('[data-key='+key+']').tap()
      await p.locator('#repeat').tap()
      await current('first')
      await p.locator('[data-key='+key+']').tap()
      await p.locator('#bonus').tap()
      await current('second')
      assert.equal(await p.locator('[name=origin]:checked').getAttribute('value'),key)
      replies.add(createHash('sha256').update(await p.locator('#stage').screenshot()).digest('hex'))
    }
    assert.equal(replies.size,3,'the three prior results must look different')
    for (const value of ['home','both','bag']) {
      await p.locator('[name=origin][value='+value+']').check()
      const caption=await p.locator('#note').textContent()
      assert.match(caption,new RegExp({home:'门锁了，群没退',both:'它说就两句',bag:'它还要开个会'}[value]))
    }
    await p.locator('#walk').tap();await current('sleep')
    await p.locator('#finish').tap();await current('first')
    await p.locator('[data-key=home]').tap()
    const original=await p.locator('#stage').screenshot()
    await p.locator('#alt').check()
    assert.equal(await p.locator('#bonus').getAttribute('aria-label'),'躲开语音')
    assert.ok(!original.equals(await p.locator('#stage').screenshot()))
    await p.locator('#alt').uncheck()
    assert.ok(original.equals(await p.locator('#stage').screenshot()))
    await p.locator('#repeat').tap()
    if(width<710){
      await p.locator('#large').check()
      const box=await p.locator('#stage').boundingBox()
      assert.ok(box.width>=width-36 && box.x>=0 && box.x+box.width<=width)
      await p.locator('#large').uncheck()
    }
    await p.locator('#mask').check()
    await p.locator('#walk').tap();await current('crack')
    await p.locator('#walk').tap();await current('home')
    await p.locator('[data-key=voice]').tap()
    await p.locator('#finish').tap();await current('first')
    await p.goto(pathToFileURL(resolve('release/cover-test.html')).href)
    for(const [index,name] of ['cover.jpg','cover-b.jpg'].entries()){
      await p.locator('button').nth(index).tap()
      const photo=p.locator('#sheet img')
      await photo.waitFor({state:'visible'})
      const crop=await photo.boundingBox()
      assert.equal(await photo.getAttribute('src'),name)
      assert.equal(await photo.evaluate(i=>i.naturalHeight),1920)
      assert.equal(await p.locator('main').isVisible(),false)
      assert.ok(Math.abs(crop.width/crop.height-.75)<.001 && crop.width<=160)
      await p.touchscreen.tap(20,height-20)
      assert.ok(await photo.isVisible())
      if(index===0) await p.keyboard.press('Escape')
      else{
        await p.mouse.move(20,height-20)
        await p.mouse.down()
        await p.mouse.move(22,height-19)
        await p.locator('main').waitFor({state:'visible'})
        await p.mouse.up()
      }
      assert.equal(await photo.getAttribute('src'),null)
      assert.ok(await p.locator('main').isVisible())
    }
    assert.deepEqual(issues,[])
    console.log(width,height,'eight frames, all follow-up paths, reference overlay and single-cover study OK')
    await p.close()
  }
}finally{await browser.close()}
