import assert from 'node:assert/strict'
import {test} from 'node:test'
import {makeShot,decide,stepShot,stillAt} from '../game/serial.js'
import {rolling,pace,switchBox} from '../game/pace.js'
import {layout} from '../game/layout.js'
import {seriesHit,letterArea} from '../game/stage.js'

const path=['home','sleep','tea','paw','hush','play','leave']
test('the clock never chooses for a player, and pauses on the real fork and finale',()=>{
  for(let i=2;i<=7;i++){
    const s=makeShot(path.slice(0,i)),auto=pace()
    assert.equal(auto.enabled(),false)
    auto.toggle()
    auto.enter(s)
    assert.equal(auto.enabled(),i!==7)
    assert.equal(auto.step(s,65535,false),false)
    decide(s,i%2===0?'drop':'right')
    stepShot(s,stillAt(s.result)-1)
    assert.ok(!rolling(s,true))
    assert.equal(auto.step(s,1,false),false)
    stepShot(s,1)
    assert.equal(rolling(s,true),i>=3&&i<=6)
    assert.equal(auto.step(s,2999,false),false)
    assert.equal(auto.step(s,1,false),i>=3&&i<=6)
    auto.enter(null)
    assert.equal(auto.enabled(),false)
  }
})
test('a hand on the screen, episode transition or disabling the switch reinstates the full reading time',()=>{
  const s=makeShot(path.slice(0,3)),auto=pace()
  decide(s,'right')
  stepShot(s,2332)
  auto.toggle()
  assert.ok(!auto.step(s,2999,false))
  assert.ok(auto.remaining()<=.001)
  assert.ok(!auto.step(s,1,true))
  assert.equal(auto.remaining(),1)
  assert.ok(!auto.step(s,2999,false))
  auto.reset()
  assert.equal(auto.remaining(),1)
  auto.toggle()
  assert.ok(!auto.step(s,60000,false))
  auto.toggle()
  assert.ok(!auto.step(s,2987,false))
  auto.enter(s)
  assert.equal(auto.remaining(),1)
  assert.equal(auto.enabled(),true)
})

test('switch hit area remains in the safe stage, separate from aim and choice',()=>{
  for (const [width,height] of [[320,568],[360,640],[375,667],[390,761],[390,844],[430,932],[412,915],[414,760]]){
    for(const right of [.76,.8,.82,.93,1]) for(const bottom of [.72,.75,.79,.87,1]){
      const view=layout(width,height,{safeArea:{left:.1*width,top:.13*height,right:right*width,bottom:bottom*height},
        avoidAreas:[{left:.72*width,right:width,top:.54*height,bottom:.72*height}]})
      assert.ok(!view.collided)
      const r=switchBox(view)
      assert.ok(r.right-r.left>=88&&r.bottom-r.top>=88)
      for(const x of [r.left,r.right])for(const y of [r.top,r.bottom]){
        const s=makeShot(path.slice(0,2))
        assert.equal(seriesHit(view,s,{x,y}),'pace')
        assert.equal(seriesHit(view,makeShot(path),{x,y}),null)
        assert.equal(seriesHit(view,s,{x:0,y}),null)
      }
      assert.ok(r.top>view.heading.y+63)
      assert.ok(r.bottom<view.line.y-46)
      const seal=letterArea(view)
      assert.ok(seal.right-seal.left>=88&&seal.bottom-seal.top>=88)
      assert.ok(seal.top>view.heading.y+63&&seal.bottom<view.line.y-46)
      assert.ok(seal.cy-239*seal.scale>=view.heading.y+63)
      assert.ok(seal.cy+241*seal.scale<view.line.y-46)
      const end=makeShot(path)
      decide(end,'right')
      stepShot(end,3100)
      for(const x of [seal.left,seal.right])for(const y of [seal.top,seal.bottom]){
        assert.equal(seriesHit(view,end,{x,y}),'letter')
        assert.equal(seriesHit(view,makeShot(path),{x,y}),null)
      }
    }
  }
})
