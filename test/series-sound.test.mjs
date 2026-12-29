import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {soundEvents,beats,seriesSounds} from '../game/series-sound.js'
import {sounds} from '../game/art.js'
import {soundBank} from '../game/foley.js'

test('each new performance has one release cue and bounded follow-up Foley on the same clock',()=>{
  const results='tea red paw file hush ring play tuck leave work rescue carpet all guest lost duty hired'.split(' ')
  assert.deepEqual(Object.keys(beats).sort(),results.sort())
  const seen=new Set()
  for(const [key,list] of Object.entries(beats)){
    assert.equal(list[0][0],0)
    const actual=[], record=id=>actual.push(id)
    for(let i=0;i<list.length;i++){
      const [at,id]=list[i]
      assert.ok(at<2000 && (i===0 || list[i-1][0]<at))
      assert.ok([...sounds,...seriesSounds].includes(id))
      seen.add(id)
    }
    let before=-1
    for(const t of [0,0,16,190,275,281,282,283,465,482,482,780,945,1100,1212,1680,2000]){
      soundEvents(key,before,t,record)
      assert.deepEqual(actual,list.filter(([at])=>at<=t).map(([,id])=>id))
      before=t
    }
    soundEvents(key,2000,0,record)
    soundEvents(null,-1,460,record)
    assert.equal(actual.length,list.length)
  }
  assert.equal(seriesSounds.filter(k=>seen.has(k)).length,8)
})

test('a hidden reaction never plays old cues on a later frame',()=>{
  const log=[]
  const audio=soundBank(id=>({pause(){log.push('-'+id)},play(){log.push(id)}}))
  const run=(start,end)=>soundEvents('rescue',start,end,id=>audio.action(id))
  run(-1,280)
  audio.interrupt(true)
  run(280,1100)
  audio.interrupt(false)
  run(1100,2000)
  assert.deepEqual(log,['click','-click','paw','-paw','sigh'])
})

test('eight local mono cues have distinct MP3 payloads and a small footprint',async()=>{
  let total=0
  const clips=new Set()
  for(const key of seriesSounds){
    const b=await readFile('foley/'+key+'.mp3')
    assert.equal(b.toString('ascii',0,3),'ID3')
    const len=10+(b[6]<<21)+(b[7]<<14)+(b[8]<<7)+b[9]
    assert.equal(b[len],255)
    assert.equal(b[len+1]&254,250)
    assert.equal(b[len+3]>>6,3)
    assert.ok(b.length>1800 && b.length<9500)
    total+=b.length
    clips.add(b.subarray(len+400).toString('base64'))
  }
  assert.equal(clips.size,8)
  assert.ok(total<42000)
})
