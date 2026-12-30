// Exercise only the scene module. No bridge, device or platform APIs.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createEpisode } from '../game/episode.js'
import { seriesSheets } from '../game/plates.js'
import { sheets } from '../game/art.js'

function theater(t, options={}) {
  const keys=['Image','document','window','requestAnimationFrame','cancelAnimationFrame']
  const kept=keys.map(k=>Object.getOwnPropertyDescriptor(globalThis,k))
  t.after(()=>keys.forEach((k,i)=>{
    if(kept[i])Object.defineProperty(globalThis,k,kept[i])
    else delete globalThis[k]
  }))
  const pending=[],created=[],events=[],draws=[]
  const frames=new Map(),layers=[]
  const handlers={}
  let next=0, now=0
  const ctx=new Proxy({
    createLinearGradient:()=>({addColorStop(){}}),
    drawImage(image){if(image.src)draws.push(image.src)}
  },{get:(o,k)=>o[k]??(()=>{})})
  const canvas={
    getContext:()=>ctx,
    getBoundingClientRect:()=>({left:0,top:0,width:360,height:780}),
    addEventListener:(name,fn)=>{handlers[name]=fn},
    removeEventListener:(name,fn)=>{if(handlers[name]===fn)delete handlers[name]}
  }
  globalThis.document={createElement:type=>{
    layers.push(type)
    return {getContext:()=>ctx}
  }}
  globalThis.window=new EventTarget()
  globalThis.Image=class{
    set src(path){this.path=path;[this.width,this.height]={...sheets,...seriesSheets}[path.split('/').pop().split('.')[0]];pending.push(this)}
    get src(){return this.path}
  }
  globalThis.requestAnimationFrame=fn=>{frames.set(++next,fn);return next}
  globalThis.cancelAnimationFrame=id=>frames.delete(id)
  function step(ms) {
    for (let left=ms;left>0;left-=20){
      const list=[...frames.values()]
      frames.clear()
      now+=Math.min(left,20)
      for(const f of list)f(now)
    }
  }
  const pointer=(kind,x,y)=>handlers['pointer'+kind]?.({type:'pointer'+kind,pointerId:1,clientX:x,clientY:y,timeStamp:now})
  const tap=(x=145,y=255)=>{pointer('down',x,y);pointer('up',x,y)}
  function create(id){
    if (id==='clockwork') return options.score?.(events) ?? {play(){},pause(){}}
    created.push(id)
    if(options.clip)return options.clip(id,events)
    return {play:()=>events.push(id),pause:()=>events.push('pause:'+id)}
  }
  const ready=()=>{
    assert.ok(draws.includes('./assets/room.jpg'))
    assert.ok(draws.includes('./assets/characters.png'))
    assert.ok(draws.includes('./assets/words.png'))
    events.push('ready')
    if(options.tapAtReady)tap()
  }
  const app=createEpisode(canvas,ready,path=>path,create,options.archive)
  app.resize(360,780,2,{safeArea:{left:0,top:0,right:360,bottom:780}})
  app.show(true)
  return {app,frames,pending,events,created,step,pointer,tap,draws,layers}
}

test('no early Ready or lost first input with reordered slow artwork',async t=>{
  const {app,pending,events,created,step,tap}=theater(t,{tapAtReady:true})
  assert.equal(pending.length,5)
  assert.deepEqual(created,['crack'],'only the opening clip is staged before image decode')
  assert.deepEqual(events,[],'no autoplay')
  const last=pending.shift()
  for(const item of pending.reverse())item.onload()
  await new Promise(resolve=>setImmediate(resolve))
  tap()
  assert.deepEqual(events,[])
  last.onload()
  await app.loaded
  assert.deepEqual(events,['ready','crack'])
  assert.deepEqual(created,['crack'])
  step(120)
  assert.ok(created.includes('bounce'))
  assert.ok(!created.includes('thud') && !created.includes('duvet'))
  assert.deepEqual(events,['ready','crack'])
  assert.ok(!created.includes('gasp'),'no second decoder for the opening breath')
  step(420)
  assert.equal(events.at(-1),'bounce')
  app.destroy()
})

test('hide while loading, background during fall and destroy cannot leak input or late Ready',async t=>{
  const {app,frames,pending,events,created,step,tap}=theater(t)
  app.show(false)
  pending.forEach(img=>img.onload())
  await app.loaded
  tap()
  assert.deepEqual(events,[])
  app.show(true)
  assert.deepEqual(created,['crack'])
  tap()
  step(100)
  app.show(false)
  assert.equal(frames.size,0)
  step(8000)
  assert.ok(!events.includes('bounce'))
  app.show(true)
  step(460)
  assert.equal(events.filter(k=>k==='bounce').length,1)
  assert.equal(events.filter(k=>k==='ready').length,1)
  app.destroy()
  tap()
  assert.equal(frames.size,0)
  assert.equal(events.filter(k=>k==='crack').length,1)
})

test('a rejected first audio device still allows a visible tap and landing',async t=>{
  const warnings=t.mock.method(console,'warn',()=>{})
  const {app,pending,events,created,step}=theater(t,{
    tapAtReady:true,
    clip(id,log){
      if(id==='crack')throw Error('audio unavailable')
      return {play(){log.push(id)},pause(){}}
    }
  })
  pending.forEach(image=>image.onload())
  await app.loaded
  assert.deepEqual(events,['ready'])
  step(560)
  assert.deepEqual(events,['ready','bounce'])
  assert.equal(created.filter(id=>id==='crack').length,1)
  assert.equal(warnings.mock.callCount(),1)
  app.destroy()
})

test('failed textures never report a playable screen',async t=>{
  const {app,pending,events}=theater(t)
  pending.pop().onerror()
  await assert.rejects(app.loaded,/packaged image/)
  assert.deepEqual(events,[])
  app.destroy()
})

test('a late successful load cannot resurrect a destroyed episode',async t=>{
  const clip={play(){assert.fail('play after disposal')}}
  const {app,pending,events,created,layers}=theater(t,{clip:()=>clip})
  assert.deepEqual(created,['crack'])
  assert.equal(typeof clip.onended,'function')
  app.destroy()
  assert.equal(clip.onended,null)
  pending.forEach(img=>img.onload())
  await app.loaded
  app.show(true)
  assert.deepEqual(events,[])
  assert.deepEqual(created,['crack'],'no further media created after teardown')
  assert.equal(clip.onended,null)
  assert.deepEqual(layers,[],'no offscreen buffers allocated after disposal')
})

const flush=()=>new Promise(resolve=>setImmediate(resolve))
async function warmCast(pending) {
  for (let i=0;i<7;i++) {
    assert.equal(pending.length,1)
    pending.pop().onload()
    await flush()
  }
  assert.equal(pending.length,0)
}
async function opening(theatre) {
  assert.equal(theatre.pending.length,5)
  theatre.pending.splice(0).forEach(i=>i.onload())
  await theatre.app.loaded
  assert.equal(theatre.pending.length,0)
  theatre.tap()
  theatre.step(1650)
  theatre.tap(232,546)
  theatre.step(670)
  theatre.tap()
  theatre.step(1560)
}

test('a late sequel cannot steal a finger held on the former replay button',async t=>{
  const th=theater(t)
  const {app,frames,draws,events,tap,pointer,pending,step}=th
  await opening(th)
  assert.equal(frames.size,0)
  assert.equal(draws.includes('./assets/tickets.png'),false)
  const last=events.at(-1)
  pointer('down',231,546)
  await warmCast(pending)
  assert.equal(draws.at(-1),'./assets/tickets.png')
  pointer('up',231,546)
  assert.equal(frames.size,0)
  assert.equal(events.at(-1),last)
  tap(231,546)
  assert.ok(draws.includes('./assets/premiere.png'))
  assert.equal(frames.size,1)
  tap()
  step(375)
  app.show(false)
  const sounds=events.slice()
  step(3900)
  assert.deepEqual(events,sounds)
  app.show(true)
  step(1510)
  assert.equal(events.filter(k=>k==='pearls').length,1)
  assert.equal(events.filter(k=>k==='paw').length,1)
  assert.equal(events.filter(k=>k==='ready').length,1)
  assert.equal(frames.size,0)
  app.destroy()
})

test('a damaged later image permits replay, resumes decoding and does not replace the initial barrier',async t=>{
  const warn=t.mock.method(console,'warn',()=>{})
  const th=theater(t)
  const {app,pending,frames,tap,step,events}=th
  await opening(th)
  pending.pop().onerror()
  await flush()
  assert.equal(warn.mock.callCount(),1)
  tap(180,546)
  assert.equal(frames.size,1)
  await warmCast(pending)
  step(81)
  tap()
  assert.equal(events.at(-1),'crack')
  app.destroy()
})

test('one uninterrupted muted audience can see all seven chapters with no second ready or timer',async t=>{
  const th=theater(t,{clip(){return {play(){return Promise.reject({name:'NotAllowedError'})},pause(){}}}})
  await opening(th)
  const {app,pending,frames,draws,tap,step,events}=th
  await warmCast(pending)
  for(const [n,isTimed] of [[2,true],[3,false],[4,true],[5,false],[6,true],[7,false]]) {
    tap(232,546)
    step(131)
    const start=draws.length
    if(isTimed)tap()
    else tap(232,546)
    step(2451)
    assert.equal(frames.size,0,'episode '+n)
    const assets=draws.slice(start)
    assert.ok(assets.includes('./assets/'+(n===7?'roof':n>=5?'office':'room')+'.jpg'))
    assert.ok(assets.includes('./assets/premiere.png'))
    assert.ok(assets.includes('./assets/tickets.png'))
  }
  assert.deepEqual(events,['ready'])
  tap(120,546)
  assert.ok(frames.size)
  app.destroy()
  await flush()
  assert.equal(frames.size,0)
})

test('a crease cannot consume a second tap, save a letter or replay the last sound', async t=>{
  const route=['home','voice','tea','paw','hush','play','rescue']
  const writes=[]
  const archive=JSON.stringify({version:1,route})
  const th=theater(t,{archive:{
    load:async()=>({ok:true,code:0,exist:true,archive}),
    save:async data=>{writes.push(JSON.parse(data));return {ok:true,code:0}}
  }})
  const {app,events,step,pending,pointer,tap,frames}=th
  pending.splice(0).forEach(i=>i.onload())
  await app.loaded
  await flush()
  await warmCast(pending)
  step(40) // give the warmed cast a visible frame for the bookmark
  tap(180,409)
  assert.equal(events.at(-1),'click')
  step(313)
  tap(234,546);step(1350)
  const before=events.filter(k=>k==='flip').length
  tap(218,264);step(1500)
  assert.equal(frames.size,0)
  pointer('down',218,264);pointer('move',240,264);pointer('up',218,264)
  pointer('down',218,264);step(560);pointer('up',218,264)
  pointer('down',218,264);pointer('cancel',218,264);pointer('up',218,264)
  assert.equal(events.filter(k=>k==='flip').length,before)
  tap(218,264);step(90);tap(234,546)
  assert.equal(frames.size,1)
  app.show(false);step(6900)
  assert.equal(frames.size,0)
  app.show(true);step(700)
  assert.equal(frames.size,0,events.join(' '))
  assert.equal(events.filter(k=>k==='flip').length,before+1)
  assert.equal(events.filter(k=>k==='sigh').length,1)
  tap(120,546)
  const closed=th.draws.length
  step(500)
  assert.equal(th.draws.length,closed,'the score release cannot turn another page')
  assert.equal(frames.size,0)
  await flush()
  assert.deepEqual(writes,[])
  tap(218,264);step(700);tap(234,546)
  await flush()
  assert.equal(frames.size,1)
  assert.deepEqual(writes,[{version:1,route:route.slice(0,3)}])
  app.destroy()
})

test('a late bookmark is opt-in and never displaces an ice tap already in progress',async t=>{
  let deliver
  const deferred=new Promise(resolve=>{deliver=resolve})
  const writes=[]
  const th=theater(t,{archive:{
    load:()=>deferred,save:async text=>{writes.push(text);return {ok:true,code:0}}
  }})
  const {app,events,step,pending,pointer,tap}=th
  pending.splice(0).forEach(i=>i.onload())
  await app.loaded
  assert.deepEqual(events,['ready'])
  pointer('down',180,409)
  deliver({ok:true,code:0,exist:true,archive:JSON.stringify({version:1,route:['home','sleep','tea',null,null]})})
  await flush()
  await warmCast(pending)
  step(120)
  pointer('up',180,409)
  assert.equal(events.at(-1),'crack')
  assert.equal(writes.length,0)
  step(1630)
  tap(120,546)
  step(75)
  tap(180,409)
  assert.equal(events.at(-1),'click')
  assert.ok(th.draws.includes('./assets/office.jpg'))
  assert.equal(writes.length,0)
  app.destroy()
})

test('show with a slow load never blocks the ready barrier or resurrects a retired player',async t=>{
  let deliver
  const response=new Promise(resolve=>{deliver=resolve})
  let loads=0
  const {app,events,pending}=theater(t,{archive:{load:()=>{loads++;return response}}})
  assert.equal(loads,0)
  pending.splice(0).forEach(i=>i.onload())
  await app.loaded
  assert.deepEqual(events,['ready'])
  assert.equal(loads,1)
  app.destroy()
  deliver({ok:true,code:0,exist:true,archive:JSON.stringify({version:1,route:['bag','voice']})})
  await flush()
  assert.equal(pending.length,0)
})

test('the progress line stops at the player, cancels safely and survives interruption without a jump',async t=>{
  const th=theater(t)
  const {app,pending,frames,tap,step,pointer,draws,events}=th
  await opening(th)
  await warmCast(pending)
  tap(231,546);step(140)
  tap(245,264)
  tap();step(6000)
  assert.equal(frames.size,0,'must wait for an explicit overnight choice')
  tap(230,546);step(141)
  tap(230,546);step(4490)
  const before=draws.length
  step(90)
  assert.equal(draws.length,before,'reading time must not redraw the stage')
  pointer('down',231,546)
  step(3980)
  pointer('up',231,546)
  assert.equal(events.at(-1),'sigh')
  step(2720)
  app.show(false);step(6710);app.show(true);step(2820)
  assert.equal(events.at(-1),'pause:sigh')
  tap(245,264)
  const stopped=draws.length
  step(248)
  assert.equal(draws.length,stopped)
  step(252)
  assert.equal(draws.length,stopped,'no progress during music recovery')
  assert.equal(frames.size,0)
  assert.ok(draws.includes('./assets/tickets.png'))
  tap(245,264)
  step(3320)
  assert.ok(frames.size)
  tap();step(976)
  assert.ok(events.includes('muffle'))
  app.destroy()
})

test('one music track opens after Ready, follows visibility and leaves all button sounds intact',async t=>{
  const bed={volume:1,currentTime:0}
  const th=theater(t,{score(events){
    events.push('score')
    bed.play=()=>events.push('music')
    bed.pause=()=>events.push('stop')
    return bed
  }})
  const {app,events,step,tap,pending}=th
  assert.deepEqual(events,[])
  app.show(false)
  pending.splice(0).forEach(i=>i.onload())
  await app.loaded
  assert.deepEqual(events,[])
  app.show(true)
  assert.deepEqual(events,['ready','score','music'])
  assert.equal(bed.loop,true)
  tap()
  assert.equal(events.at(-1),'crack')
  assert.equal(bed.volume,.4)
  step(480)
  assert.equal(bed.volume,1)
  step(90)
  assert.equal(events.at(-1),'bounce')
  assert.equal(bed.volume,.4)
  step(1100)
  tap(232,546)
  step(290)
  assert.equal(events.filter(x=>x==='music').length,1)
  assert.equal(events.at(-1),'glide')
  app.interrupt(true)
  assert.equal(events.filter(x=>x==='stop').length,1,'a call must silence the bed before the page hides')
  app.show(false)
  app.interrupt(false)
  assert.equal(events.filter(x=>x==='stop').length,1)
  assert.equal(events.filter(x=>x==='music').length,1)
  app.show(true)
  assert.equal(events.at(-1),'music')
  app.destroy()
  assert.equal(events.filter(x=>x==='score').length,1)
  assert.equal(events.filter(x=>x==='stop').length,2)
  assert.equal(th.frames.size,0)
})

test('a failed score leaves the first real impact and its timing playable',async t=>{
  t.mock.method(console,'warn',()=>{})
  const th=theater(t,{score(){throw Error('No music device')}})
  th.pending.splice(0).forEach(i=>i.onload())
  await th.app.loaded
  th.tap()
  th.step(560)
  assert.deepEqual(th.events,['ready','crack','pause:crack','bounce'])
  th.app.destroy()
})

test('a bridge refusal retries on the first deliberate release only, never on a swipe',async t=>{
  let tries=0
  const th=theater(t,{score:()=>({
    play(){
      if(++tries===1)return Promise.reject(new Error("play() failed because the user didn't interact with the document first."))
    },
    pause(){}
  })})
  th.pending.splice(0).forEach(i=>i.onload())
  await th.app.loaded
  await flush()
  th.pointer('down',155,260)
  th.pointer('move',156,320)
  th.pointer('up',156,320)
  assert.equal(tries,1)
  th.tap()
  assert.equal(tries,2)
  assert.equal(th.events.at(-1),'crack')
  th.step(1610)
  th.tap(232,546)
  assert.equal(tries,2)
  th.app.destroy()
})
