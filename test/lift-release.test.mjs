import assert from 'node:assert/strict'
import test from 'node:test'
import sharp from 'sharp'
import {readFile} from 'node:fs/promises'
import {match,routes,titles,marker,checkRibbon,backs} from '../tools/lift-frames.mjs'
import {checkedReport} from '../tools/lift-verify.mjs'

test('an incorrect employee or ending cannot pass because the retry controls match',async()=>{
  const labels=titles
  const samples=await Promise.all(labels.map((_,i)=>sharp('qa/lift/frames.png')
    .extract({left:0,top:82*i,width:326,height:82}).removeAlpha().raw().toBuffer()))
  for (const [i,id] of labels.entries()) {
    assert.equal(match(id,samples[i],labels,samples,9,6),0)
    assert.throws(()=>match(id,samples[(i+1)%samples.length],labels,samples,9,6),/wrong frame/)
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
      assert.equal(name,marker[target]+'.png')
      const data=await sharp('qa/lift/'+name).metadata()
      assert.ok(data.format==='png' && Math.min(data.width,data.height)>=8)
      marks.add(target)
    }
  }
  assert.deepEqual([...marks].sort(),[...titles].sort())
})

test('only explicit null is an empty CLI warning list',()=>{
  assert.deepEqual(checkedReport({warnings:null}).warnings,[])
  assert.deepEqual(checkedReport({warnings:['unsupported']}).warnings,['unsupported'])
  assert.equal(checkedReport({}).warnings,undefined)
})

test('each ticket back is legible and belongs to its employee',async()=>{
  const refs=await Promise.all(backs.map((_,i)=>sharp('qa/lift/backs.png')
    .extract({left:0,top:i*30,width:80,height:30}).removeAlpha().raw().toBuffer()))
  for (const [i,id] of backs.entries()) {
    assert.equal(match(id,refs[i],backs,refs,9,6),0)
    for (const [j,other] of refs.entries()) {
      if (j!==i) assert.throws(()=>match(id,other,backs,refs,9,6),/wrong frame/)
    }
  }
})

test('small vertical movement is allowed, an empty voucher or a missing bow is not',async()=>{
  const ref=await sharp('qa/lift/frames.png').extract({left:414,top:6*165,width:78,height:64})
    .removeAlpha().raw().toBuffer()
  const blank=Buffer.alloc(ref.length)
  for(const offset of [-2,-1,0,1,2]){
    const views=Array(5).fill(blank)
    views[offset+2]=ref
    assert.equal(checkRibbon(ref,views).offset,offset)
  }
  assert.throws(()=>checkRibbon(ref,Array(5).fill(blank)),/Missing red voucher/)
  const plain=Buffer.from(ref)
  for(let y=4;y<16;y++) for(let x=55;x<78;x++) {
    const i=3*(y*78+x)
    plain[i]=plain[i+1]=plain[i+2]=45
  }
  assert.throws(()=>checkRibbon(ref,Array(5).fill(plain)),/Missing or obscured red bow/)
})
