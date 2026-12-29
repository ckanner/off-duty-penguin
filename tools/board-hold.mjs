// Hold through the exact transition on the independent storyboard, not the simulator.
import {chromium,firefox,webkit} from 'playwright'
import assert from 'node:assert/strict'

const engine=process.env.ENGINE??'chromium'
assert.ok(['chromium','webkit','firefox'].includes(engine))
const browser=await ({chromium,webkit,firefox})[engine].launch({
  executablePath:engine==='chromium'?process.env.CHROMIUM:undefined
})
try{
  const page=await browser.newPage({viewport:{width:1360,height:880},hasTouch:true})
  const issues=[]
  page.on('pageerror',err=>issues.push(err.message))
  page.on('request',r=>{if(!r.url().startsWith('file:'))issues.push('Unexpected remote resource')})
  const now=Date.UTC(2026,11,5)
  await page.clock.install({time:new Date(now)})
  await page.clock.pauseAt(new Date(now+1000))
  await page.goto(new URL('../design/season/index.html',import.meta.url).href)
  await page.waitForFunction(()=>window.ready)
  const run=ms=>page.clock.runFor(ms)
  const a=page.locator('#a'),b=page.locator('#b')
  const jump=n=>page.locator('#chapters button').nth(n-1)
  const title=async expected=>assert.equal(await page.locator('#title').innerText(),expected)
  const start=async()=>{
    await jump(3).tap()
    if(await page.locator('#run').getAttribute('aria-pressed')==='false')await page.locator('#run').tap()
    await b.tap()
    await run(2670)
    await title('审批人周五')
    assert.equal(await a.getAttribute('aria-label'),'再选')
  }
  const point=async()=>{
    const box=await a.boundingBox()
    await page.mouse.move(box.x+box.width/2,box.y+box.height/2)
  }
  const next=async()=>{
    await run(2700);await title('审批人周五')
    await run(550);await title('闹钟也想请假')
    await run(3160);await title('闹钟也想请假')
  }
  await start()
  await point()
  await page.mouse.down()
  await run(3530)
  await title('审批人周五')
  await page.mouse.up()
  await title('终稿又长了一版')

  // The same DOM button is reused by chapter four. Changing scene via
  // keyboard between mouse down and up must not turn release into a choice.
  await start()
  await point()
  await page.mouse.down()
  await jump(4).focus()
  await page.keyboard.press('Enter')
  await title('闹钟也想请假')
  await page.mouse.up()
  await title('闹钟也想请假')

  await start()
  await point();await page.mouse.down()
  await page.mouse.move(80,64)
  await point();await page.mouse.up()
  await next()

  await start()
  await a.focus()
  await page.keyboard.down('Space')
  await run(3340);await title('审批人周五')
  await page.keyboard.up('Space')
  await title('终稿又长了一版')

  await start()
  const box=await a.boundingBox()
  const touch={pointerId:17,button:0,pointerType:'touch',isPrimary:true,
    clientX:box.x+box.width/2,clientY:box.y+box.height/2}
  await a.dispatchEvent('pointerdown',touch)
  await run(3350);await title('审批人周五')
  await a.dispatchEvent('pointercancel',touch)
  await next()

  await start()
  await point();await page.mouse.down()
  await page.evaluate(()=>window.dispatchEvent(new Event('blur')))
  await run(3680);await title('审批人周五')
  await page.mouse.up()
  await page.evaluate(()=>window.dispatchEvent(new Event('focus')))
  await next()
  // Multi-touch must not release a fresh choice when the last finger lifts.
  await start()
  await point();await page.mouse.down()
  await a.dispatchEvent('pointerdown',{...touch,isPrimary:false})
  await a.dispatchEvent('pointerup',{...touch,isPrimary:false})
  await run(3270);await title('审批人周五')
  await page.mouse.up()
  await next()
  // A guard on editorial buttons must leave normal document links usable.
  await page.locator('footer a').click()
  await page.waitForURL(new URL('../design/index.html',import.meta.url).href)
  assert.deepEqual(issues,[])
  console.log(engine,browser.version(),'Storyboard hold, retake, stale release, drift, Space, cancel, blur, multi-touch, link and fresh countdown OK')
}finally{await browser.close()}
