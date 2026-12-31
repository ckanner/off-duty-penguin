// Drives the storyboard itself, without an SDK, a server, or a platform account.
// Run node tools/homebound.mjs first.
import { strict as assert } from 'node:assert'
import { createHash } from 'node:crypto'
import { chromium } from 'playwright'

const source=new URL('../design/homebound/index.html',import.meta.url)
const single=new URL('../out/homebound.html',import.meta.url)
const endings={2:['aa','ab','ba','bb'],3:['aa','ab','ba','bb'],4:['aa','ab','ba','bb'],5:['aa','ab'],6:['aa','ab','ac']}
const browser=await chromium.launch({executablePath:process.env.CHROMIUM||undefined})
const errors=[]
async function open(url,motion='reduce'){
  const p=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,reducedMotion:motion})
  p.setDefaultTimeout(6000)
  p.on('pageerror',err=>errors.push(err.message))
  p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,200))})
  p.on('request',r=>{
    if(!r.url().startsWith('file:')||url.pathname===single.pathname&&r.url()!==url.href)
      errors.push('unexpected request '+r.url().slice(0,150))
  })
  await p.context().setOffline(true)
  await p.goto(url.href)
  await p.waitForSelector('body[data-ready=true]')
  return p
}
const path=p=>p.locator('#stage').getAttribute('data-path')
const tap=(p,key)=>p.locator('#targets button[data-key="'+key+'"]').first().tap()
const scene=(p,n)=>p.locator('[data-episode="'+n+'"]').tap()
const visible=async(p,selector)=>assert(await p.locator(selector).isVisible(),selector)
const button=(p,selector)=>p.locator(selector).tap()
const frameHash=async p=>createHash('sha256').update(await p.locator('#frame').screenshot()).digest('hex')
async function audit(p){
  const problems=await p.evaluate(()=>{
    const issues=[]
    const stage=document.querySelector('#stage').getBoundingClientRect()
    if(innerWidth<=677&&[...document.querySelectorAll('nav small')].some(s=>s.scrollWidth>s.closest('button').clientWidth||s.offsetHeight>16))
      issues.push('wrapped or cropped scene label')
    if(document.documentElement.scrollWidth>innerWidth)issues.push('body overflow')
    for(const b of document.querySelectorAll('#targets button')){
      const r=b.getBoundingClientRect()
      if(!b.ariaLabel||b.ariaLabel==='undefined')issues.push('unlabeled action '+b.dataset.key)
      if(Math.min(r.width,r.height)<29||r.left<stage.left-1||r.right>stage.right+1||
         r.top<stage.top-1||r.bottom>stage.bottom+1)issues.push('bad touch area '+b.dataset.key)
    }
    if(stage.left<0||stage.right>innerWidth+1||stage.width<220)issues.push('stage width '+stage.width)
    return issues
  })
  assert.deepEqual(problems,[],'screen '+JSON.stringify(p.viewportSize())+' '+problems)
}
async function screen(url){
  const p=await open(url)
  const states=new Set(),hashes=new Set()
  await button(p,'#sound')
  for(const [n,takes] of Object.entries(endings)){
    await scene(p,n)
    assert.equal(await p.locator('#results button').count(),takes.length)
    for(const take of takes){
      assert.equal(await path(p),'')
      await audit(p)
      for(let i=0;i<2;i++){
        await tap(p,take[i])
        assert.equal(await path(p),take.slice(0,i+1),'scene '+n+' '+take+' step '+(i+1))
        await audit(p)
      }
      const label=await p.locator('#frame').getAttribute('aria-label')
      assert(!label.includes('undefined'))
      states.add(label)
      hashes.add(await frameHash(p))
      await visible(p,'#clue')
      assert.equal(await p.locator('#results [aria-pressed=true]').getAttribute('data-ending'),take)
      await tap(p,'undo')
      assert.equal(await path(p),take[0])
      await tap(p,take[1])
      assert.equal(await path(p),take)
      await tap(p,'restart')
    }
    await button(p,'#takes summary')
    await button(p,'#results [data-ending="'+takes.at(-1)+'"]')
    assert.equal(await path(p),takes.at(-1))
    await button(p,'#covers')
    const checkPoster=async height=>{
      assert.equal(await p.locator('#targets button').count(),0)
      assert.deepEqual(await p.locator('#frame').evaluate(c=>[c.width,c.height]),[1080,height])
      await audit(p)
    }
    await checkPoster(1920)
    await button(p,'#crop')
    await checkPoster(1440)
    await button(p,'#playview')
    assert.equal(await path(p),takes.at(-1))
    await button(p,'#undo')
    assert.equal(await path(p),takes.at(-1)[0])
    await button(p,'#rewind')
  }
  assert.equal(states.size,17)
  assert.equal(hashes.size,17)
  await p.waitForFunction(()=>Object.values(clips).every(clip=>clip.readyState>=2))
  assert.equal(await p.evaluate(()=>Object.keys(clips).length),12)
  await button(p,'#sound')
  assert(await p.evaluate(()=>Object.values(clips).every(clip=>clip.paused)))
  for(const [width,height] of [[280,653],[320,568],[390,844],[430,932],[680,940],[820,1180],[844,390],[941,730],[1024,768],[1360,900]]){
    await p.setViewportSize({width,height})
    await scene(p,2)
    await audit(p)
    await tap(p,'b')
    await tap(p,'a')
    assert.equal(await path(p),'ba')
    await audit(p)
    await button(p,'#covers')
    await audit(p)
    await button(p,'#crop')
    await audit(p)
    await button(p,'#playview')
  }
  await button(p,'#bLine')
  assert.match(await p.locator('#frame').getAttribute('aria-label'),/^我的包比我先转正/)
  await button(p,'#aLine')
  assert.match(await p.locator('#frame').getAttribute('aria-label'),/^电梯限乘一名员工/)
  await p.locator('#targets [data-key=b]').first().press('Enter')
  await p.keyboard.press('Space')
  assert.equal(await path(p),'ba')
  await button(p,'#next')
  assert.equal(await p.locator('#stage').getAttribute('data-scene'),'3')
  await visible(p,'#still')
  await button(p,'#quiet')
  assert.equal(await p.locator('.notes').isVisible(),false)
  await p.keyboard.press('Escape')
  await visible(p,'.notes')
  await p.close()
  console.log(url.pathname===single.pathname?'Portable':'Source','17 outcomes, replay, sound, 10 cover views, 10 viewports and keyboard')
}
async function gestures(){
  const p=await open(new URL('?watch=2&line=b',single),'no-preference')
  assert.equal(await p.locator('.slate').isVisible(),false)
  assert.match(await p.locator('#frame').getAttribute('aria-label'),/^我的包比我先转正/)
  await tap(p,'hint')
  assert.equal(await path(p),'')
  assert.match(await p.locator('#frame').getAttribute('aria-label'),/点小困，或点公文包/)
  const r=await p.locator('#targets [data-key=a]').first().boundingBox()
  const x=r.x+r.width/2,y=r.y+r.height/2
  await p.mouse.move(x,y)
  await p.mouse.down()
  await p.mouse.move(x+18,y)
  await p.mouse.move(x,y)
  await p.mouse.up()
  assert.equal(await path(p),'')
  await p.mouse.down()
  await p.waitForTimeout(575)
  await p.mouse.up()
  assert.equal(await path(p),'')
  for(const event of ['blur','pointercancel','secondTouch','visibilitychange']){
    await p.mouse.down()
    await p.evaluate(type=>{
      if(type==='blur')window.dispatchEvent(new Event('blur'))
      if(type==='visibilitychange')document.dispatchEvent(new Event(type))
      if(type==='pointercancel')document.dispatchEvent(new PointerEvent(type,{pointerId:press.id,isPrimary:true}))
      if(type==='secondTouch'){
        const b=press.target
        for(const t of ['pointerdown','pointerup'])b.dispatchEvent(new PointerEvent(t,{bubbles:true,pointerId:92,button:0}))
      }
    },event)
    await p.mouse.up()
    assert.equal(await path(p),'',event)
  }
  await p.touchscreen.tap(x,y)
  assert.equal(await path(p),'a')
  await p.setViewportSize({width:844,height:390})
  for(const k of ['a','b']){
    const b=await p.locator('#targets [data-key='+k+']').first().boundingBox()
    assert(b.height>=32&&b.y>=0&&b.y+b.height<=390)
  }
  await p.setViewportSize({width:390,height:844})
  await button(p,'#back')
  await scene(p,3)
  assert.deepEqual(await p.evaluate(()=>[mealPose(900,'a').pick,mealPose(900,'b').pick,mealPose(1800).pick,mealPose(3600).pick]),['a','b','b','a'])
  await tap(p,'m')
  assert.equal(await path(p),'a')
  await button(p,'#rewind')
  await p.waitForSelector('#stage[data-pick="b"]')
  await tap(p,'m')
  assert.equal(await path(p),'b')
  await button(p,'#still')
  assert.equal(await p.locator('#targets button').count(),2)
  await tap(p,'a')
  assert.equal(await path(p),'a')
  await scene(p,6)
  await tap(p,'a')
  await tap(p,'c')
  assert.equal(await p.evaluate(()=>still),false,'the lunchbox setting is local to episode 3')
  await p.waitForFunction(()=>age>670)
  assert.equal(await path(p),'ac')
  await p.close()
  console.log('Blind read, drag, long press, cancel, interruption, two pointers, moving lunchbox and final cut')
}
try{
  await screen(source)
  await screen(single)
  await gestures()
  assert.deepEqual(errors,[])
}finally{await browser.close()}
