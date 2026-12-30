import test from 'node:test'
import assert from 'node:assert/strict'
import { roomScore, musicGain } from '../game/score.js'

function room(play=()=>{}) {
  const events=[]
  const track={
    currentTime:0,
    volume:1,
    play(){events.push('play');return play()},
    pause(){events.push('pause')}
  }
  const bus=roomScore(id=>{
    events.push(id)
    return track
  })
  return {bus,track,events}
}
const flush=()=>new Promise(resolve=>setImmediate(resolve))

test('one loop follows visible Feed and direct Detail, interruptions never resurrect a hidden scene',()=>{
  const {bus,events,track}=room()
  bus.gesture()
  bus.interrupt(true)
  bus.show(true)
  assert.deepEqual(events,[])
  bus.interrupt(false)
  bus.show(true)
  bus.gesture()
  assert.deepEqual(events,['clockwork','play'])
  assert.equal(track.loop,true)
  track.currentTime=9.7
  bus.show(false)
  bus.interrupt(true)
  bus.interrupt(false)
  bus.show(false)
  assert.deepEqual(events,['clockwork','play','pause'])
  bus.show(true)
  bus.interrupt(true)
  bus.show(false)
  bus.show(true)
  bus.interrupt(false)
  bus.interrupt(false)
  assert.equal(track.currentTime,9.7)
  bus.destroy()
  bus.interrupt(true)
  bus.interrupt(false)
  bus.show(true)
  bus.gesture()
  assert.equal(track.onerror,null)
  assert.deepEqual(events,['clockwork','play','pause','play','pause','play','pause'])
})

test('hold through close impacts, release smoothly and cancel the envelope on hide',()=>{
  const {bus,track}=room()
  bus.show(true)
  bus.duck()
  assert.equal(track.volume,.4)
  bus.step(180)
  assert.equal(track.volume,.4)
  bus.step(125)
  assert.equal(track.volume,.7)
  bus.duck()
  bus.step(105)
  assert.equal(track.volume,.4)
  bus.step(325)
  assert.equal(track.volume,1)
  assert.equal(bus.mixing(),false)
  bus.duck()
  bus.show(false)
  bus.step(5000)
  assert.equal(bus.mixing(),false)
  bus.show(true)
  assert.equal(track.volume,1)
  assert.equal(musicGain(Infinity),1)
  for(let i=1;i<=500;i++)assert.ok(musicGain(i)>=musicGain(i-1)&&musicGain(i)<=1)
})

test('only an autoplay denial arms a single gesture retry',async()=>{
  const {bus,events}=room(()=>Promise.reject({name:'NotAllowedError'}))
  bus.show(true)
  await flush()
  bus.show(false)
  bus.gesture()
  bus.show(true)
  bus.interrupt(true)
  bus.gesture()
  bus.interrupt(false)
  assert.deepEqual(events,['clockwork','play','pause','pause'])
  bus.gesture()
  await flush()
  bus.gesture()
  bus.show(false)
  bus.show(true)
  bus.gesture()
  assert.deepEqual(events,['clockwork','play','pause','pause','play','pause'])
})

test('an old asynchronous rejection cannot disarm a resumed track',async()=>{
  let reject
  const first=new Promise((_,r)=>{reject=r})
  let starts=0
  const {bus,events,track}=room(()=>++starts===1?first:Promise.resolve())
  bus.show(true)
  bus.show(false)
  bus.show(true)
  reject({name:'AbortError'})
  await flush()
  bus.gesture()
  bus.duck()
  assert.equal(track.volume,.4)
  assert.deepEqual(events,['clockwork','play','pause','play'])
  bus.destroy()
})

test('a broken audio device cannot cause a per-frame retry, or a deferred play after disposal',async t=>{
  const warnings=t.mock.method(console,'warn',()=>{})
  for (const kind of ['missing','failed','error','volume']) {
    let n=0
    const track={
      play(){if(kind==='failed')return Promise.reject({name:'NotSupportedError'})},
      pause(){},
      set volume(value){if(kind==='volume')throw Error('unsupported')}
    }
    const bus=roomScore(()=>{
      n++
      if(kind==='missing')throw Error('no device')
      return track
    })
    bus.show(true)
    await flush()
    if(kind==='error')track.onerror()
    bus.duck()
    for(let i=0;i<50;i++){bus.step(16);bus.gesture();bus.show(true)}
    assert.equal(bus.mixing(),false)
    bus.show(false)
    bus.show(true)
    bus.destroy()
    assert.equal(n,1)
  }
  assert.equal(warnings.mock.callCount(),4)
})

test('a bridge-wrapped autoplay refusal recovers at one tap or accepts a host unlock',async()=>{
  for(const hostUnlock of [false,true]){
    let starts=0
    const {bus,events,track}=room(()=>{
      if(++starts===1)return Promise.reject(new Error("play() failed because the user didn't interact with the document first."))
    })
    bus.show(true)
    await flush()
    assert.equal(starts,1)
    track.paused=!hostUnlock
    bus.gesture()
    bus.duck()
    bus.gesture()
    assert.equal(starts,hostUnlock?1:2)
    assert.equal(track.volume,.4)
    bus.show(false)
    assert.equal(events.at(-1),'pause')
  }
})
