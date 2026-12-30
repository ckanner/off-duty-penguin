import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { createHash } from 'node:crypto'
import sharp from 'sharp'
import { cuts } from '../game/art.js'
import { layout, target } from '../game/layout.js'
import { makeScene } from '../game/scene.js'
import { newRound, commit } from '../game/rules.js'
import { verifyOpening } from '../tools/outcomes.mjs'

test('the approved cold open occupies only the spare column of the reply atlas', async () => {
  const line='我都下班了，包怎么还跟着我？'
  for(const file of ['design/copy.js','design/season/board.js','game/index.html','web/index.html']){
    assert.ok((await readFile(file,'utf8')).includes(line),file)
  }
  assert.deepEqual(cuts.aside,['words',576,1980,296,136])
  const rgba=await sharp('design/words.png').extract({left:576,top:1980,width:296,height:136})
    .ensureAlpha().raw().toBuffer()
  assert.equal(createHash('sha256').update(rgba).digest('hex'),
    '495f80bdf2a60f7558bede784eeb96923719c95f2b14c7c23c56b15d4fe612dd')
})

test('the first line is visible and tappable, and yields to release, the next act and resume', () => {
  const noop=()=>{}
  const ctx=new Proxy({},{get:(o,key)=>o[key]??noop})
  const calls=[]
  const watch=(...args)=>calls.push(args)
  const pen=new Proxy({sprite:watch,button:watch},{get:(o,key)=>o[key]??noop})
  const draw=makeScene(ctx,pen)
  for (const [w,h] of [[280,448],[320,568],[360,780],[390,761],[430,932]]){
    const view=layout(w,h,null)
    assert.equal(view.collided,false)
    const first=newRound()
    const render=(round,press,bookmark)=>{
      calls.length=0
      draw(view,round,press,true,bookmark)
      return calls.filter(c=>c[0]==='aside')
    }
    assert.deepEqual(render(first,null,null),[['aside',360,773.5,333]])
    const p={x:view.stage.x,y:view.origin+773.5*view.scale}
    assert.equal(target(view,first,false,p),'drop')
    first.age=4500
    assert.equal(render(first,'drop',null).length,1)
    assert.equal(render(first,null,4).length,0)
    assert.ok(calls.some(([hit])=>hit===view.resume))
    assert.equal(target(view,first,false,{x:view.stage.x,y:view.origin+817*view.scale},true,true),'resume')
    assert.equal(commit(first,'drop'),'crack')
    assert.equal(render(first,null,null).length,0)
    assert.equal(render(newRound(2,'home'),null,null).length,0)
  }
})

test('a title alone or a blank speech bubble cannot pass the opening check', async () => {
  for(const [scene,width,height,x,y,stamp,left,top,w,h] of [
    ['feed',390,761,109,169,'aside',125,347,140,45],
    ['detail',1200,1000,514,240,'aside-detail',528,449,144,47]
  ]){
    const canvas=(...extras)=>sharp({create:{width,height,channels:3,background:'#00222a'}})
      .composite([{input:'qa/markers/first.png',left:x,top:y},...extras]).png().toBuffer()
    const words={input:'qa/markers/'+stamp+'.png',left,top}
    await verifyOpening(await canvas(words),scene)
    await assert.rejects(verifyOpening(await canvas(),scene),/opening dialogue/)
    for(const row of [0,1]){
      const blank={input:{create:{width:w,height:Math.ceil(h/2),channels:3,background:'#fff3d3'}},
        left,top:top+Math.floor(h/2)*row}
      await assert.rejects(verifyOpening(await canvas(words,blank),scene),/opening dialogue/)
    }
  }
})
