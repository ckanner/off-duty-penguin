import test from 'node:test'
import assert from 'node:assert/strict'
import { layout, target, band } from '../game/layout.js'

test('portrait sizing sweep including 360x640 exact-fit rounding', () => {
  let count = 0
  for (let w = 280; w <= 500; w++) {
    for (let h = Math.round(w*1.6); h <= w*2.45; h++) {
      const v = layout(w,h,null)
      assert.ok(!v.collided, w+'x'+h)
      assert.ok(v.origin + 967*v.scale < v.line.y - 46)
      assert.ok(v.ending.y + 63 < v.origin + 500*v.scale)
      assert.ok(v.heading.y + 63 < v.origin + 443*v.scale)
      assert.ok(v.stage.x + v.scale*214 <= v.safe.right)
      for (const b of [...v.first, v.solo]) {
        assert.ok(b.left >= v.safe.left && b.right <= v.safe.right)
        assert.ok(b.bottom <= v.safe.bottom && b.top >= v.safe.top)
        assert.ok(b.right - b.left >= 88 && b.bottom - b.top >= 88)
      }
      count++
    }
  }
  assert.equal(count, 73378)
})

test('snapshot beats fallback, obstruction is local to its row and never mirrors a dead zone', () => {
  const safeArea = { left: 10, top: 60, right: 342, bottom: 621 }
  const v = layout(360,780,{safeArea,avoidAreas:[{left: 269,top: 521,right: 360,bottom: 604}]})
  assert.equal(v.collided, false)
  assert.equal(v.fallback, false)
  assert.equal(v.heading.width, 432)
  assert.equal(v.line.x, 360)
  assert.ok(v.line.width < 418)
  assert.ok(v.first[1].right < 538)
  const tap = (x,y) => target(v, {aiming:true}, false, {x,y})
  assert.equal(tap(40,1100), 'drop')
  assert.equal(tap(539,1100), null)
  assert.equal(tap(538,1042), null)
  assert.equal(tap(539,540), 'drop')
  assert.equal(tap(9,600), null)
  assert.equal(tap(361,1250), null)
  const button = (act,x,available=true) => target(v, {aiming:false, act}, available, {x, y:v.line.y})
  assert.equal(button(1, v.first[0].left+1), 'again')
  assert.equal(button(1, v.first[1].left-1), null)
  assert.equal(button(1, v.first[1].left+1), 'bonus')
  assert.equal(button(1, v.first[1].left+1, false), null)
  assert.equal(button(2, 360), 'again')
  assert.equal(button(2, v.first[1].right), null)
  const sequel=x=>target(v,{aiming:false,act:2},true,{x,y:v.line.y},true)
  assert.equal(sequel(240),'again')
  assert.equal(sequel(360),'chase')
  assert.equal(sequel((v.first[0].right+v.first[1].left)/2),null)
})

test('640 combinations of notch, author area and controls keep the pose above its CTA', () => {
  let checked = 0
  for (const [w,h] of [[320,568],[360,640],[375,667],[390,844],[393,852],[430,932],[412,915],[414,760]]) {
    for (const top of [28,65,90,110]) for (const right of [44,56,72,84]) {
      for (const bottom of [98,140,160,190,210]) {
        const id = [w,h,top,right,bottom].join('/')
        const v = layout(w,h,{
          safeArea:{top,left:14,bottom:h-bottom,right:w-8},
          avoidAreas:[{left:w-right,top:h*.29,right:w,bottom:h-98}]
        })
        const pose = v.pose
        assert.ok(!v.collided,id)
        assert.ok(pose.origin+994*pose.scale <= v.line.y-46-9.9,id+' pose overlaps button')
        assert.ok(pose.origin+504*pose.scale >= v.ending.y+63+8.9,id+' overlaps heading')
        assert.ok(v.origin+1068*v.scale <= v.safe.bottom,id+' feet')
        assert.ok(v.origin+443*v.scale >= v.heading.y+63,id+' ice')
        assert.ok(v.line.y+46 <= v.safe.bottom,id+' button')
        checked++
      }
    }
  }
  assert.equal(checked,640)
})

test('a blocked axis moves vertically first and never shrinks below the minimum', () => {
  const v = layout(720,1560,null)
  v.blocks = [{left:345,top:1060,right:375,bottom:1140}]
  const line = band(v,1092,96,418,304,920,1160)
  assert.equal(line.x, 360)
  assert.equal(line.collided, false)
  assert.ok(line.y + 48 < 1060)
  v.blocks = [{left:499,top:1060,right:710,bottom:1140}]
  const impossible = band(v,1092,96,418,304,920,1160)
  assert.equal(impossible.y,1092)
  assert.equal(impossible.reason,'below-min-width')
  assert.equal(impossible.collided,true)
  const blocked = layout(720,1560,{safeArea:v.safe,avoidAreas:[{left:0,top:0,right:720,bottom:1560}]})
  assert.equal(blocked.collided,true)
  assert.equal(target(blocked, {aiming:true}, false, {x:360,y:657}),null)
})
