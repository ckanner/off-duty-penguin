import { test } from 'node:test'
import assert from 'node:assert/strict'
import { soundBank } from '../game/foley.js'
import { newRound, advance, commit } from '../game/rules.js'

function stage() {
  const events=[], clips=new Map()
  const bank=soundBank(id=>{
    const clip={
      ended:false,seeks:0,position:0,
      get currentTime(){return this.position},
      set currentTime(v){this.seeks++;this.position=v},
      pause(){events.push('stop-'+id)},
      play(){this.ended=false;events.push(id)}
    }
    clips.set(id,clip)
    return clip
  })
  return {events,bank,clips}
}
function step(bank,s,ms){
  const before=s.age
  const impact=advance(s,ms)
  bank.update(s,before,impact)
}
test('first play and finished clips skip a seek, partial cues restart at their beginning',()=>{
  const {bank,clips,events}=stage()
  bank.prime('crack')
  assert.deepEqual(events,[])
  bank.action('crack')
  const clip=clips.get('crack')
  assert.equal(clip.seeks,0)
  clip.position=.38
  clip.ended=true
  clip.onended()
  bank.action('crack')
  assert.equal(clip.seeks,0)
  clip.position=.07
  bank.action('crack')
  assert.equal(clip.seeks,1)
  assert.equal(clip.currentTime,0)
  assert.deepEqual(events,['crack','crack','stop-crack','crack'])
})

test('each motion plays one matching sound at its own frame, even with uneven steps',()=>{
  for(const [act,wait,expected] of [
    [1,780,[['crack',0],['bounce',500],['sigh',835]]],
    [1,1900,[['crack',0],['thud',500],['clasp',810]]],
    [1,2410,[['crack',0],['thud',500],['clasp',810]]],
    [2,0,[['swish',0],['pop',500],['gasp',746]]],
    [2,870,[['swish',0],['duvet',500],['sigh',928]]]
  ])for(const dt of [1,17,91]){
    const {bank,events}=stage()
    const s=newRound(act)
    step(bank,s,wait)
    assert.deepEqual(events,[])
    bank.action(commit(s,'drop'))
    const trace=[]
    for(let i=0;s.age<1550;step(bank,s,dt)){
      for(;i<events.length;i++)if(!events[i].startsWith('stop-'))trace.push([events[i],s.age])
    }
    assert.deepEqual(trace.map(t=>t[0]),expected.map(t=>t[0]))
    trace.forEach(([,at],i)=>assert.ok(at>=expected[i][1] && at<expected[i][1]+dt))
  }
})
test('a new drop cuts a rolling seat, no loop, no late replay after audio interruption',()=>{
  const {bank,events}=stage()
  const s=newRound(2)
  bank.action('click')
  step(bank,s,191)
  assert.deepEqual(events,['click'])
  step(bank,s,1)
  step(bank,s,3200)
  assert.deepEqual(events,['click','glide'])
  bank.action(commit(s,'drop'))
  assert.deepEqual(events.slice(-3),['stop-click','stop-glide','swish'])
  bank.interrupt(true)
  step(bank,s,80)
  step(bank,s,420)
  step(bank,s,460)
  bank.interrupt(false)
  step(bank,s,540)
  assert.equal(events.at(-1),'stop-swish')
  bank.action(commit(s,'again'))
  assert.equal(events.at(-1),'click')
})
test('a quick release or hiding the scene cancels the opening room cue',()=>{
  for (const skip of ['hide','tap']){
    const {bank,events}=stage()
    const s=newRound()
    bank.action('click')
    step(bank,s,120)
    if(skip==='hide')bank.pause()
    else bank.action(commit(s,'drop'))
    step(bank,s,240)
    assert.ok(!events.includes('glide'))
  }
})

test('dispose releases listeners and stops current cues without touching filtered audio fields',()=>{
  const {bank,clips,events}=stage()
  bank.prime('crack')
  const clip=clips.get('crack')
  clip.play=()=>events.push('crack')
  Object.defineProperty(clip,'ended',{get(){throw Error('outside contract')}})
  bank.action('crack')
  bank.destroy()
  bank.action('crack')
  assert.deepEqual(events,['crack','stop-crack'])
  assert.equal(clip.onended,null)
})

test('a denied play never blocks the next interaction',async()=>{
  const events=[]
  const bank=soundBank(id=>({pause(){},play(){
    events.push(id)
    return id==='crack'?Promise.reject(Object.assign(new Error(),{name:'NotAllowedError'})):Promise.resolve()
  }}))
  bank.action('crack')
  await Promise.resolve()
  bank.action('click')
  assert.deepEqual(events,['crack','click'])
})

// The pilot once reported canplay after the landing had already silenced
// the crack. A slow HTML playback promise must not stall or replay the act.
test('landing wins over a pending first decode, a late abort leaves the next cue intact', async()=>{
  const {bank,clips,events}=stage()
  const s=newRound()
  const clip=bank.prime('crack')
  let abort
  clip.play=()=>{
    events.push('crack')
    return new Promise((resolve,reject)=>{abort=reject})
  }
  bank.action(commit(s,'drop'))
  step(bank,s,499)
  assert.deepEqual(events,['crack'])
  step(bank,s,1)
  assert.deepEqual(events,['crack','stop-crack','bounce'])
  abort(Object.assign(new Error(),{name:'AbortError'}))
  await Promise.resolve()
  step(bank,s,335)
  assert.deepEqual(events,['crack','stop-crack','bounce','sigh'])
  assert.ok(clips.has('sigh'))
  step(bank,s,650)
  bank.action(commit(s,'again'))
  bank.action(commit(s,'drop'))
  assert.equal(clip.seeks,1)
  assert.equal(events.at(-1),'crack')
  abort(Object.assign(new Error(),{name:'AbortError'}))
  await Promise.resolve()
  bank.destroy()
})
