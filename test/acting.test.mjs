import { test } from 'node:test'
import assert from 'node:assert/strict'
import { firstPose, secondPose, titleOpacity } from '../game/acting.js'
import { CHOICE, LAND, POSE } from '../game/rules.js'

test('the three seats each have their own silent reaction before the title',()=>{
  const take=(name,...ms)=>ms.map(t=>firstPose(name,t).face)
  assert.deepEqual(take('home',0,180,390),['shock','tired','happy'])
  assert.ok(firstPose('home',200).eyes>.9)
  assert.deepEqual(take('both',0,175,345),['shock','happy','tired'])
  assert.ok(firstPose('both',376).crowded>.9)
  assert.deepEqual(take('bag',0,392,550),['shock','shock','tired'])
  for(const key of ['both','bag'])assert.ok(firstPose(key,325).clasp>.9)
  assert.equal(firstPose('home',325).clasp,0)
  assert.equal(firstPose('bag',400).eyes,1)
  assert.equal(firstPose('bag',721).eyes,0)
  assert.equal(firstPose('both',721).eyes,1)
  for(const [key,t] of [['home',366],['bag',566],['both',424],['voice',315],['sleep',350]]){
    assert.equal(titleOpacity(key,t),0,key+' cannot give away the outcome')
    assert.equal(titleOpacity(key,850),1)
  }
})

test('sleep is convincing until the speech bubble wakes the penguin',()=>{
  const quilt=t=>secondPose(true,t),voice=t=>secondPose(false,t)
  assert.equal(voice(150).face,'sleep')
  assert.equal(quilt(150).face,'sleep')
  assert.ok(voice(212).pulse>0 && voice(212).startle===0)
  assert.equal(voice(315).face,'shock')
  assert.ok(voice(414).startle>.9 && voice(414).pulse>0)
  assert.ok(quilt(446).tug>.9 && quilt(648).exhale>.9)
  assert.equal(quilt(647).face,'sleep')
  assert.equal(voice(900).face,'shock')
})

test('reactions stay finite and settle before the frame loop is parked',()=>{
  assert.equal(LAND,500)
  assert.equal(POSE,950)
  assert.equal(CHOICE,1450)
  const freeze=CHOICE-LAND
  for(const key of ['home','both','bag','voice','sleep']){
    const pose=ms=>['voice','sleep'].includes(key)?secondPose(key==='sleep',ms):firstPose(key,ms)
    for(let ms=-500;ms<=freeze;ms++){
      for(const v of Object.values(pose(ms)))if(typeof v==='number')assert.ok(Number.isFinite(v))
      assert.ok(titleOpacity(key,ms)>=0&&titleOpacity(key,ms)<=1)
    }
    assert.deepEqual(pose(freeze-42),pose(freeze+2000),key)
  }
})
