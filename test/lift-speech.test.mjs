import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { createHash } from 'node:crypto'
import { lines, clips, orchestra } from '../lift/sound.js'

function theatre() {
  const bank={}, heard=[]
  const mix=orchestra(id=>bank[id]={paused:true,currentTime:0,volume:1,
    play(){heard.push(id);this.paused=false;this.currentTime=.3},
    pause(){this.paused=true},
    end(){this.pause();this.onended?.()}
  })
  function tick(ms) {
    while (ms>0) { mix.step(Math.min(10,ms));ms-=10 }
  }
  return {mix,bank,heard,tick}
}

test('PA is quiet on entry and uses the right recordings for badge, tag and reverse',async()=>{
  assert.deepEqual(lines,{hint:'pa-limit',a:'pa-staff',b:'pa-item',ab:'pa-family',bb:'pa-family',
    one:'pa-one',eighteen:'pa-eighteen'})
  // Keep the reviewed readings attached to their roles even if two
  // playable MP3s are accidentally swapped during a future edit.
  const readings={
    'pa-one':'045b5100acbf0df35e6f002b7970463be0f88ae103d499e917478862b407d435',
    'pa-eighteen':'4bd7ea3110c388687b619f668cf30b36fb58e44b020cb5a30cc77f04315fb83e',
    'pa-limit': '8c479e337a1e7100a893d1229cbe940627bc9c5a46563dfa3e8133fc79792818',
    'pa-item':  '1238e337be189f4898168d03ee079fbf32a1f831df2927875b503daba9ba737a',
    'pa-staff': '3136c6859870ff7003d88414010e50e34e200087ce02636c64c342e5ff297768',
    'pa-family':'0d5ccf09ef9c29e4a7fa8c531ca539c851f46de3672464ca53dc531b75ffb929'
  }
  let total=0, floors=0
  for (const id of new Set(Object.values(lines))) {
    assert.equal(typeof clips[id],'function')
    const data=await readFile('lift/sounds/'+id+'.mp3')
    if (id==='pa-one'||id==='pa-eighteen') floors+=data.length
    else total+=data.length
    assert.equal(createHash('sha256').update(data).digest('hex'),readings[id],id)
  }
  assert.ok(floors<68*1024,'floor announcements')
  assert.ok(total<100*1024,'keep additions within the second episode audio budget')
  const {mix,bank,heard,tick}=theatre()
  mix.show(true)
  tick(6000)
  assert.deepEqual(Object.keys(bank),['lobby'])
  mix.cut('hint');mix.cut('hint');tick(50);mix.cut('hint')
  assert.deepEqual(heard,['lobby','pa-limit'])
  bank['pa-limit'].end();tick(2100)
  assert.deepEqual(heard,['lobby','pa-limit'])
})

test('a quick flip queues the family announcement, with time between lines and music under both',()=>{
  const {mix,bank,heard,tick}=theatre()
  mix.show(true)
  mix.cut('b')
  tick(614)
  assert.deepEqual(heard,['lobby'])
  tick(1);tick(335)
  assert.equal(heard.at(-1),'pa-item')
  mix.cut('bb')
  mix.play('click')
  tick(1500)
  assert.equal(bank.lobby.volume,.4)
  assert.equal(bank.click.volume,.5)
  assert.ok(!bank['pa-item'].paused && bank['pa-family'].paused)
  bank['pa-item'].end()
  tick(119)
  assert.ok(bank['pa-family'].paused)
  tick(1)
  assert.ok(!bank['pa-family'].paused)
  tick(1250)
  assert.equal(bank.lobby.volume,.4)
  bank['pa-family'].end()
  tick(500)
  assert.ok(!mix.mixing())
  assert.equal(bank.lobby.volume,1)
  mix.cut('')
  tick(1300)
  assert.deepEqual(heard,['lobby','pa-item','click','pa-family'])
})

test('carry lets the PA finish, undo and reset drop stale lines, a replay rewinds',async()=>{
  const {mix,bank,tick}=theatre()
  mix.show(true)
  mix.cut('a')
  const line=bank['pa-staff']
  let decline
  line.play=function(){this.paused=false;this.currentTime=.21;return new Promise((_,reject)=>decline=reject)}
  tick(960)
  const first=line.onended
  mix.cut('aa')
  assert.ok(!line.paused)
  mix.cut('')
  assert.ok(line.paused)
  mix.cut('a')
  const times=[]
  line.play=function(){times.push(this.currentTime);this.paused=false}
  tick(660)
  assert.deepEqual(times,[0])
  first()
  decline(Error('Delayed reject'))
  await Promise.resolve()
  assert.equal(line.paused,false)
  mix.cut('ab')
  mix.cut('')
  tick(5000)
  assert.equal(mix.mixing(),false)
  assert.ok(line.paused && bank['pa-family'].paused)
})

test('hiding, audio interruption and destruction drop both playing and queued lines',()=>{
  for (const leave of [m=>m.show(false),m=>m.interrupt(true),m=>m.destroy()]) {
    for(const elapsed of [0,960]) {
      const {mix,bank,heard,tick}=theatre()
      mix.show(true)
      mix.cut('a')
      tick(elapsed)
      if(elapsed) mix.cut('ab')
      leave(mix)
      assert.ok(bank['pa-staff'].paused && bank.lobby.paused)
      mix.interrupt(false);mix.show(true)
      tick(5000)
      assert.equal(heard.filter(id=>id!=='lobby').length,elapsed?1:0)
      assert.ok(!mix.mixing())
      mix.destroy()
    }
  }
})

test('decoder error, refusal or missing end cannot strand the bed or block another cue',async()=>{
  for (const mode of ['throw','reject','decode','stalled']) {
    const {mix,bank,heard,tick}=theatre()
    mix.show(true)
    mix.cut('b')
    const line=bank['pa-item']
    if (mode==='throw') line.play=()=>{throw Error('audio unavailable')}
    if (mode==='reject') line.play=()=>Promise.reject(Error('no playback'))
    tick(960)
    mix.cut('bb')
    if (mode==='decode') line.onerror()
    await Promise.resolve()
    tick(mode==='stalled'?4000:920)
    assert.equal(heard.at(-1),'pa-family')
    assert.ok(line.paused)
    bank['pa-family'].end();tick(500)
    assert.ok(!mix.mixing())
    assert.equal(bank.lobby.volume,1)
  }
})

test('a fast floor change skips a queued clause but preserves the name and the arrival',()=>{
  for (const [stop,action] of [['one','pilot'],['eighteen','quilt']]) {
    const {mix,bank,heard,tick}=theatre()
    mix.show(true)
    mix.cut('b');tick(950);mix.cut('bb');tick(2420)
    mix.cut(stop)
    assert.ok(!bank['pa-item'].paused)
    tick(290);bank['pa-item'].end()
    tick(249);assert.deepEqual(heard,['lobby','pa-item'])
    tick(1);assert.equal(heard.at(-1),lines[stop])
    assert.ok(bank['pa-family'].paused)
    tick(3300);mix.cut(action)
    assert.ok(!bank[lines[stop]].paused)
    bank[lines[stop]].end()
    tick(500)
    assert.ok(!mix.mixing())
    assert.equal(bank.lobby.volume,1)
    assert.deepEqual(heard,['lobby','pa-item',lines[stop]])
  }
})

test('a family clause already in progress finishes before the selected stop, never after the ride',()=>{
  const {mix,bank,heard,tick}=theatre()
  mix.show(true)
  mix.cut('a');tick(960);mix.cut('ab');tick(1980)
  bank['pa-staff'].end();tick(480)
  assert.equal(heard.at(-1),'pa-family')
  mix.cut('eighteen')
  tick(1260)
  assert.ok(!bank['pa-family'].paused && bank['pa-eighteen'].paused)
  bank['pa-family'].end()
  tick(119);assert.equal(heard.at(-1),'pa-family')
  tick(1);assert.equal(heard.at(-1),'pa-eighteen')
  mix.cut('');assert.ok(bank['pa-eighteen'].paused)
  // A decoder stalled during the ride may not announce a stop in the next act.
  mix.cut('a');tick(700);mix.cut('one');tick(1300);mix.cut('hat')
  tick(5200)
  assert.ok(bank['pa-one'].paused)
  assert.equal(heard.at(-1),'pa-staff')
  assert.ok(!mix.mixing())
})
