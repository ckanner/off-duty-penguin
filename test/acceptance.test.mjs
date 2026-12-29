// Synthetic examples only. These exercise the report reader, never provide release evidence.
import test from 'node:test'
import assert from 'node:assert/strict'
import { verifyPreview, verifyPackage } from '../tools/acceptance.mjs'
import sharp from 'sharp'
import { verifyOutcomes, verifyOpening, verifyInventory, verifyReply } from '../tools/outcomes.mjs'
const sample={sha256:'a'.repeat(64),cli:'unit-test',sdk:'3',projectSDK:'c'.repeat(64)}

function examples() {
  const plan={feed_only:true,steps:[{
    id:'begin',name:'点冰',scene:'feed',gesture:{type:'tap'},canvas_point:{x:.5,y:.5},
    expect:{appear:'result.png',region_change:{min_fraction:.8}}
  }]}
  const session={cli_version:'unit-test',environment:{kind:'headless-browser-simulator'},
    startup:'passed',stability:'passed',round_trip:'not_covered'}
  const run=(dpr,scene='feed')=>({...session,device_pixel_ratio:dpr,
    visuals:[{scene,non_black_ratio:.8,luma_std:50,effective_pixel_ratio:dpr}],
    actions:'passed',steps:[{id:'begin',name:'点冰',scene,status:'passed',stage:'complete',
      dispatch:'sent',sent_events:2,locator:'canvas_point',point:{x:600,y:434.5},
      observed:{region_change_fraction:.9}}]})
  const selftest={...session,actions:'passed',pixel_ratio_runs:[run(1),run(2)],
    dpr_visual_checks:[{stage:'feed-init',dpr_layout_mismatch:false}]}
  const report={started:true,screen_painted:true,acceptance:{animation_frame_observed:true},
    build:{source_hash:sample.sha256,warnings:[]},
    first_playable_frame_ms:50,scene_7001_mode:'explicit',scene_7001_ms:40,scene_7001_count:1,
    playable_to_7001_ms:-10,errors:[],warnings:[],unsupported_api:[],compatibility:[],
    runtime_performance:{incidents:[],omitted_incidents:0}}
  const log=['touchstart','touchend','touchstart','touchend']
    .map(kind=>JSON.stringify({level:'info',text:'触摸来源 canvas '+kind})).join('\n')
  return {plan,log,feed:{ok:true,report,selftest},direct:{ok:true,
    report:{...report,acceptance:{...report.acceptance,detail_delivered:true}},selftest:run(1,'detail')}}
}

test('reject missing interactions, wrong DPR, noise, hidden runtime failures and blank cold start', () => {
  const read=({feed,log,plan})=>verifyPreview(feed,log,sample,plan)
  const a=examples()
  assert.equal(read(a).runs.length,2)
  assert.equal(verifyPreview(a.direct,a.log,sample).cold,true)
  for (const fault of [
    x=>{x.feed.selftest_blocked=true},
    x=>{x.feed.report.build.source_hash='b'.repeat(64)},
    x=>{x.feed.report.build.warnings.push('new warning')},
    x=>{x.feed.selftest.error='timeout'},
    x=>{x.feed.report.unsupported_api.push('safeArea.toJSON')},
    x=>{x.feed.report.errors.push('crash')},
    x=>{x.feed.report.warnings.push('review')},
    x=>{x.feed.report.runtime_performance.incidents.push('incident')},
    x=>{x.feed.report.scene_7001_mode='legacy'},
    x=>{x.feed.report.scene_7001_count=2},
    x=>{x.feed.report.first_playable_frame_ms=null},
    x=>{x.feed.selftest.pixel_ratio_runs.pop()},
    x=>{x.feed.selftest.pixel_ratio_runs[1].device_pixel_ratio=1},
    x=>{x.feed.selftest.pixel_ratio_runs[1].visuals[0].effective_pixel_ratio=1},
    x=>{x.feed.selftest.dpr_visual_checks[0].dpr_layout_mismatch=true},
    x=>{x.feed.selftest.pixel_ratio_runs[1].steps=[]},
    x=>{x.feed.selftest.pixel_ratio_runs[0].steps[0].dispatch='not_sent'},
    x=>{x.feed.selftest.pixel_ratio_runs[1].steps[0].sent_events=1},
    x=>{x.feed.selftest.pixel_ratio_runs[0].steps[0].stage='assert'},
    x=>{x.feed.selftest.pixel_ratio_runs[1].steps[0].observed.region_change_fraction=.79},
    x=>{x.feed.selftest.pixel_ratio_runs[0].steps[0].point.y+=1},
    x=>{x.plan.steps[0].target='missing.png';delete x.plan.steps[0].canvas_point},
    x=>{x.feed.selftest.pixel_ratio_runs[0].steps[0].locator='mouse'},
    x=>{x.log=x.log.replace('touchstart','mousedown')},
    x=>{x.log=x.log.replace('info','error')},
  ]) {
    const x=examples()
    fault(x)
    assert.throws(()=>read(x),String(fault))
  }
  a.direct.selftest.visuals[0].luma_std=0
  assert.throws(()=>verifyPreview(a.direct,a.log,sample),/blank/)
})

test('package checks cannot approve another ZIP, a missing check, or a warning', () => {
  const passed={status:'passed'}
  const ok={ok:true,errors:[],warnings:[],container:passed,api_compatibility:passed,
    build_meta:{sdk_version:'3',cli_version:'unit-test',sdk_sha256:sample.projectSDK.slice(0,12)},
    language_compatibility:passed,package:{zip_bytes:158,main:{compressed_bytes:123}},files:21}
  const identity={...sample,bytes:158,archive:{entries:21,zipBytes:158,mainBytes:123,preflightDelta:0}}
  const captured={ok:true,sha256:identity.sha256,findings:[],
    checks:{'check-zip':0,'static-zip':0,'actions-1':0}}
  const data={checked:ok,packed:{...ok,...identity},zipCheck:ok,identity,captured,inspection:{...identity.archive},
    canvas:{...ok,targets:{'web-policy-v1':'v1'}},android:{...ok,targets:{'android-detail-41.5.0-sample':'sample'}}}
  verifyPackage(data)
  const preflight={...ok,package:{zip_bytes:159,main:{compressed_bytes:124}}}
  const separate={...identity,archive:{...identity.archive,preflightDelta:1}}
  verifyPackage({...data,checked:preflight,identity:separate})
  assert.throws(()=>verifyPackage({...data,checked:preflight}))
  assert.throws(()=>verifyPackage({...data,checked:preflight,identity:separate,zipCheck:preflight}))
  verifyPackage({...data,zipCheck:preflight,inspection:{...identity.archive,preflightDelta:1}})
  for (const fault of [
    x=>{x.captured.sha256='b'.repeat(64)},
    x=>{x.packed.bytes++},
    x=>{x.packed.files++},
    x=>{x.identity.archive.mainBytes++},
    x=>{x.identity.archive.zipBytes++},
    x=>{x.packed.build_meta.sdk_sha256='wrong'},
    x=>{delete x.captured.checks['static-zip']},
    x=>{x.captured.checks['actions-1']=5},
    x=>{x.android.warnings=['unknown']},
    x=>{x.android.targets={}},
    x=>{x.zipCheck.api_compatibility={status:'requires_review'}},
  ]) {
    const x=structuredClone(data)
    fault(x)
    assert.throws(()=>verifyPackage(x),String(fault))
  }
})

test('coverage on one DPR cannot fill a missing ending on the other', () => {
  const routes = ['home','both','bag'].flatMap(a=>['sleep','voice'].map(b=>
    [1,2].map(dpr=>({dpr,states:[a,'second',b,'first']}))))
  verifyOutcomes(routes)
  routes[3].pop()
  assert.throws(()=>verifyOutcomes(routes),/DPR 2 missing full path both -> voice/)
  routes[2].pop()
  assert.throws(()=>verifyOutcomes(routes),/DPR 2 missing both/)
  routes[0][0].states.pop()
  assert.throws(()=>verifyOutcomes(routes),/DPR 1 incomplete path/)
})

test('a reply has to match the immediately preceding catch in the same image sequence', async () => {
  const blank=()=>sharp({create:{width:390,height:761,channels:3,background:'#092639'}})
  for (const a of ['home','both','bag']) {
    const frame=await blank().composite([{input:'qa/markers/from-'+a+'.png',left:88,top:328}])
      .removeAlpha().raw().toBuffer()
    for (const b of ['home','both','bag']) {
      if (a===b) await verifyReply(frame,b)
      else await assert.rejects(verifyReply(frame,b),/Wrong or absent reply/)
    }
    await assert.rejects(verifyReply(await blank().raw().toBuffer(),a),/Wrong or absent reply/)
    await assert.rejects(verifyReply(frame,'voice'),/No preceding first catch/)
  }
})

test('a missing or empty startup screenshot fails even when the report is green', async () => {
  await assert.rejects(verifyOpening('qa/absent-detail-frame.png','detail'),/missing|input/i)
  for(const [scene,width,height] of [['detail',1200,1000],['feed',390,761]]) {
    const blank=await sharp({create:{width,height,channels:3,background:'#00222a'}}).png().toBuffer()
    await assert.rejects(verifyOpening(blank,scene),/Missing .* instruction/)
  }
})

test('every CLI screenshot must be in the hashed inventory', () => {
  const run={device_pixel_ratio:1,evidence:['dpr-1-feed-init-4.png','dpr-1-feed-first-screen.png','dpr-1-action-01-7.png']}
  const files=Object.fromEntries(run.evidence.map(name=>['actions-1/'+name,'placeholder']))
  verifyInventory(files,run)
  delete files['actions-1/'+run.evidence.at(-1)]
  assert.throws(()=>verifyInventory(files,run),/Unbound/)
  run.evidence.shift()
  assert.throws(()=>verifyInventory(files,run),/Missing Feed opening/)
})
