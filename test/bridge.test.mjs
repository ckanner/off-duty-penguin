// Contract-level unit tests only. No platform runtime, SDK emulation or device claims.
import test from 'node:test'
import assert from 'node:assert/strict'
import { connect } from '../game/bridge.js'
import { layoutKey } from '../game/episode.js'
import { detailArea } from '../game/scenes/detail.js'
import { pointerToCanvasUV } from '../game/pointer-coordinates.js'

test('layout cache never queries non-SDK members and detects every geometry change', () => {
  const rect = changes => new Proxy({left:1,top:2,right:387,bottom:701,...changes},{
    get(target, key) {
      assert.ok(Object.hasOwn(target,key), 'unexpected SDK property ' + String(key))
      return target[key]
    }
  })
  const key = (safe = {}, avoid = {}, ratio = 2) =>
    layoutKey(390,844,ratio,{safeArea:rect(safe),avoidAreas:[rect(),rect(avoid)]})
  assert.equal(key(),key())
  assert.notEqual(key(),key({}, {}, 1))
  assert.notEqual(key(),layoutKey(390,844,2,null))
  assert.notEqual(key(),layoutKey(390,844,2,{safeArea:rect(),avoidAreas:[rect()]}))
  for (const side of ['left','top','right','bottom']) {
    assert.notEqual(key(),key({[side]:25}))
    assert.notEqual(key(),key({}, {[side]:25}))
  }
})

function fixture(initial,watchAudio) {
  const history = []
  let change, receive, enter
  const pending = new Promise(resolve => { enter = resolve })
  const events = new Map()
  const host = {
    innerWidth: 390, innerHeight: 844, devicePixelRatio: 2,
    addEventListener(k, fn) { events.set(k, fn) },
    removeEventListener(k, fn) { assert.equal(events.get(k), fn); events.delete(k) }
  }
  const snapshot = {safeArea:{left:1,top:2,right:387,bottom:701},avoidAreas:[]}
  const ports = {
    watchAudio,
    watchSafeArea(fn) {
      receive = fn
      fn(snapshot)
      return { supportsChanges: true, unsubscribe() { history.push('unsubscribe') } }
    },
    onLifecycleChange(fn) { change = fn; fn(initial) },
    offLifecycleChange(fn) { assert.equal(change,fn); history.push('off') },
    refreshSafeArea() { return snapshot }
  }
  const episode = {
    resize: (...args) => history.push(args),
    show: state => history.push(state),
    interrupt: value => history.push(value?'mute':'unmute'),
    destroy: () => history.push('end')
  }
  const exit = connect(ports, episode, host, () => pending)
  return { history, change, receive, events, exit, enter: () => enter({detailArea}) }
}

test('initial null scene stays in Feed, subsequent snapshots and teardown are synchronous', () => {
  const f = fixture({visible:true,scene:null})
  assert.equal(f.history[0][3].avoidAreas.length,0)
  assert.equal(f.history[1],true)
  f.change({visible:false,scene:'feed'})
  f.receive(null)
  assert.equal(f.history.at(-1),false)
  f.change({visible:true,scene:'feed'})
  assert.equal(f.history.at(-2)[3],null)
  f.events.get('pagehide')({persisted:true})
  assert.equal(f.events.size,2)
  f.exit()
  f.exit()
  assert.deepEqual(f.history.slice(-3),['end','unsubscribe','off'])
  assert.equal(f.events.size,0)
})

test('audio interruption subscriptions follow the scene lifetime, not each change of visibility',()=>{
  let handler,removed=0
  const f=fixture({visible:true,scene:'feed'},fn=>{handler=fn;return ()=>{removed++}})
  handler(true)
  assert.equal(f.history.at(-1),'mute')
  f.change({scene:'feed',visible:false})
  f.change({scene:'feed',visible:true})
  handler(false)
  assert.equal(f.history.at(-1),'unmute')
  assert.equal(removed,0)
  f.exit()
  f.exit()
  assert.equal(removed,1)
  handler(true)
  assert.equal(f.history.at(-1),'off')
})

test('throwing optional audio hooks cannot prevent layout or cleanup',t=>{
  const warnings=t.mock.method(console,'warn',()=>{})
  const unavailable=()=>{throw Error('unavailable')}
  for(const watch of [unavailable,()=>unavailable]){
    const f=fixture({visible:true,scene:'feed'},watch)
    assert.equal(f.history[1],true)
    f.exit()
    assert.deepEqual(f.history.slice(-3),['end','unsubscribe','off'])
    assert.equal(f.events.size,0)
  }
  assert.equal(warnings.mock.callCount(),2)
})

test('direct detail mount protects right edge, keeps the original insets and can return', async () => {
  const f = fixture({visible:true,scene:'detail'})
  assert.deepEqual(f.history,[])
  f.enter()
  await Promise.resolve()
  assert.equal(f.history[0][3].safeArea.top,2)
  assert.equal(f.history[0][3].avoidAreas[0].left,346)
  f.change({visible:true,scene:'feed'})
  assert.equal(f.history.at(-3),false)
  assert.equal(f.history.at(-2)[3].avoidAreas.length,0)
  assert.equal(f.history.at(-1),true)
  const absent = detailArea(390,844,null)
  assert.equal(absent.safeArea.bottom,.9*844)
  assert.equal(absent.avoidAreas.length,1)
})

test('an obsolete dynamic import cannot remount over Feed or wake a dismissed page', async () => {
  for (const next of ['feed','hide','exit']) {
    const f = fixture({visible:true,scene:'detail'})
    if (next === 'exit') f.exit()
    else f.change({visible:next==='feed',scene:next==='feed'?'feed':'detail'})
    const before = f.history.length
    f.enter()
    await Promise.resolve()
    assert.equal(f.history.length,before)
  }
})

test('use displayed canvas rect even when letterboxed in desktop browser', () => {
  const rect = {left: 400, top: 20, width: 390, height: 844}
  const p = {clientX: 595, clientY: 442}
  assert.deepEqual(pointerToCanvasUV(p, {getBoundingClientRect: () => rect}),{x:.5,y:.5})
  assert.equal(pointerToCanvasUV(p, {getBoundingClientRect: () => ({...rect,width:0})}),null)
})
