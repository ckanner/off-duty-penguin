import assert from 'node:assert/strict'
import test from 'node:test'
import sharp from 'sharp'
import {readFile} from 'node:fs/promises'
import {match,routes} from '../tools/lift-frames.mjs'
import {checkedReport} from '../tools/lift-verify.mjs'

test('an incorrect employee or ending cannot pass because the retry controls match',async()=>{
  const labels=['open','hint','a','b','aa','ab','ba','bb']
  const samples=await Promise.all(labels.map((_,i)=>sharp('qa/lift/frames.png')
    .extract({left:0,top:82*i,width:326,height:82}).removeAlpha().raw().toBuffer()))
  for (const [i,id] of labels.entries()) {
    assert.equal(match(id,samples[i],labels,samples,9,6),0)
    assert.throws(()=>match(id,samples[i^1],labels,samples,9,6),/wrong frame/)
  }
  assert.throws(()=>match('open',samples[0],labels,labels.map(()=>samples[0]),9,6),/Ambiguous/)
})

test('the official plans stay independent and require visible evidence for every step',async()=>{
  const marks=new Set()
  for (const [key,route] of Object.entries(routes)){
    const plan=JSON.parse(await readFile('qa/lift/'+key+'.json','utf8'))
    assert.equal(plan.feed_only,true)
    assert.equal(route.length,plan.steps.length)
    assert.ok(route.length<=12)
    assert.equal(new Set(plan.steps.map(step=>step.id)).size,route.length)
    for (const [i,step] of plan.steps.entries()){
      assert.equal(step.scene,'feed')
      assert.equal(step.gesture.type,'tap')
      const name=step.expect.appear
      const {x,y}=step.canvas_point
      assert.ok(x>0&&x<1&&y>0&&y<1)
      assert.ok(step.expect.region_change.min_fraction>.1)
      const target=route[i]
      assert.equal(name,({hint:'hint.png',open:'open.png',a:'wear.png',b:'wear.png'})[target]||'end.png')
      const data=await sharp('qa/lift/'+name).metadata()
      assert.ok(data.format==='png' && Math.min(data.width,data.height)>=8)
      marks.add(target)
    }
  }
  assert.deepEqual([...marks].sort(),['a','aa','ab','b','ba','bb','hint','open'])
})

test('only explicit null is an empty CLI warning list',()=>{
  assert.deepEqual(checkedReport({warnings:null}).warnings,[])
  assert.deepEqual(checkedReport({warnings:['unsupported']}).warnings,['unsupported'])
  assert.equal(checkedReport({}).warnings,undefined)
})
