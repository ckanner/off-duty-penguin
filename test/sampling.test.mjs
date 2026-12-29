import { test } from 'node:test'
import assert from 'node:assert/strict'
import { summarize, schedule, describe, startup } from '../tools/sampling.mjs'

test('paired order and distributions preserve the slow observations',()=>{
  const plan=schedule(2,4)
  assert.deepEqual(plan.map(p=>p.index),[0,1,1,0,0,1,1,0])
  assert.deepEqual(summarize([100,12,10,13]),{n:4,min:10,median:12.5,p95:100,max:100})
  const groups=describe(plan.map(({index})=>({index,mode:'feed',times:{ready:30+index}})))
  assert.equal(groups['1-feed'].ready.median,31)
  assert.equal(groups['0-feed'].ready.n,4)
  for(const x of [[],[null],[NaN],[5,-1]])assert.throws(()=>summarize(x))
  for(const x of [0,1.2,Infinity])assert.throws(()=>schedule(2,x))
})

test('a CLI startup sample needs the matching ZIP, a painted Feed and both clocks',()=>{
  const sha='b'.repeat(64)
  const payload={
    ok:true,selftest:{startup:'passed',stability:'passed',device_pixel_ratio:1,cli_version:'sample',
      environment:{browser:'sample',policy_sha256:'sample',kind:'headless-browser-simulator'},
      visuals:[{scene:'feed',effective_pixel_ratio:1,non_black_ratio:.9,luma_std:10}]},
    report:{build:{source_hash:sha},errors:[],warnings:[],unsupported_api:[],started:true,screen_painted:true,
      runtime_performance:{incidents:[],omitted_incidents:0},scene_7001_mode:'explicit',scene_7001_count:1,
      first_playable_frame_ms:82,scene_7001_ms:56,preview_feed_card_presented_ms:111}
  }
  assert.deepEqual(startup(payload,sha).times,{ready:82,notice:56,card:111})
  for(const edit of [p=>p.report.build.source_hash='c'.repeat(64),p=>p.report.screen_painted=false,
    p=>p.report.scene_7001_count=2,p=>p.report.preview_feed_card_presented_ms=null,
    p=>p.selftest.visuals[0].non_black_ratio=0,p=>p.report.runtime_performance.incidents.push({}),
    p=>p.selftest.device_pixel_ratio=2]){
    const copy=structuredClone(payload)
    edit(copy)
    assert.throws(()=>startup(copy,sha))
  }
})
