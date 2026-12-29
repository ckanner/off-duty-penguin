import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { measurements, screeningTimes } from '../tools/season-metrics.mjs'
import { schedule, summarize } from '../tools/sampling.mjs'

const editions=[['pilot','firstCut'],['pilot','compact'],['firstCut','compact'],['pilot','season'],['season','pilot']]
const player='ddb003d9c7fa41102d561e4f5c7cc434be751c2430ad03420b3f2174ee1c9ba4'
const pack='3a59233d69771c5df3d7183a7a49e3d35495748e42a7b006a081daeaa4290494'
const sizes={
  player:[1222400,2774017,2595493,2595526],
  simulator:[976357,2119932,1986411,1986433]
}

test('the five alternating pairs keep both files, the measured order and the time origin',async()=>{
  const report=await readFile('docs/season-build.md','utf8')
  for(const type of ['player','simulator']){
    const rows=await measurements(type)
    const modes=type==='player'?['newPage','reload']:['feed']
    const expected=editions.flatMap((versions,b)=>schedule(2,24).flatMap(({index,round})=>
      modes.map(mode=>[b+1,versions[index],round,mode])))
    assert.deepEqual(rows.map(r=>[r.batch,r.version,r.round,r.mode]),expected)
    const hashes=new Map()
    for(const row of rows){
      const {version,bytes,sha256}=row
      assert.equal(bytes,sizes[type][['pilot','firstCut','compact','season'].indexOf(version)])
      if(!hashes.has(version))hashes.set(version,sha256)
      assert.equal(sha256,hashes.get(version))
      if(type==='player'){
        assert.ok(row.loaded<=row.ready&&row.ready<=row.afterPaintOpportunity&&row.afterPaintOpportunity<=row.release)
        assert.ok(row.toPlay<=row.toPlaying)
      }else{
        assert.equal(row.localToReady,row.toFrame+row.ready)
        assert.equal(row.localToCard,row.toFrame+row.card)
        assert.ok(row.runtimeDraw<=row.runtimeReady&&row.ready<=row.card)
      }
    }
    assert.equal(new Set(hashes.values()).size,4)
    assert.equal(hashes.get('season'),type==='player'?player:pack)
    for(const sha of hashes.values())assert.ok(report.includes(sha))
  }
})

test('the title probe comparison stays separate from the final player',async()=>{
  const [before,after]=await Promise.all(['observer','calibrated'].map(measurements))
  assert.notDeepEqual(before,after)
  const inputs=rows=>rows.map(r=>[r.round,r.mode,r.sha256,r.bytes])
  assert.deepEqual(inputs(before),inputs(after))
  for(const r of [...before,...after]){
    assert.equal(r.version,'compact')
    assert.equal(r.bytes,sizes.player[2])
    assert.equal(r.sha256,'6861ea816375553c9f77bebd31baed0e5810ae1030a9b9ea24e38d051e43fed3')
  }
  assert.equal(before.length,40)
})

test('the fastest chase uses the final player and the two separate screen densities',async()=>{
  const rows=await measurements('chase')
  assert.deepEqual(rows.map(r=>[r.round,r.mode]),schedule(2,20).map(r=>[r.round,'dpr'+(1+r.index)]))
  for(const r of rows){
    assert.equal(r.sha256,player)
    assert.equal(r.version,'season')
    assert.equal(r.bytes,sizes.player[3])
    assert.ok(r.nextFrame<r.firstOptions&&r.firstOptions<r.secondOptions&&r.chapterTwo>0)
    assert.ok(Math.abs(r.secondOptions-r.sevenLoads-r.lastLoadBeforeChase)<.001)
  }
})

test('a screening shows the paired measurements only for the corresponding build',async()=>{
  assert.equal(await screeningTimes('0'.repeat(64)),null)
  assert.equal(await screeningTimes(player,'0'.repeat(64)),null)
  const data=await screeningTimes(player,pack)
  assert.deepEqual(data,await screeningTimes(player))
  assert.equal(data.rows.length,6)
  const rows=(await measurements('simulator')).filter(r=>r.batch>=4&&r.version==='season')
  const {median,p95}=summarize(rows.map(r=>r.localToCard))
  assert.deepEqual(data.rows.at(-1).slice(2),[median,p95].map(x=>Math.round(x)+' ms'))
})
