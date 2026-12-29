// Read only CLI output. A valid file and zero exit code alone don't prove the player saw a result.
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { tmpdir } from 'node:os'
import { relative, join } from 'node:path'
import { cp, realpath } from 'node:fs/promises'

export function verifyArchive(root, session) {
  const script=fileURLToPath(new URL('./archive.py',import.meta.url))
  const args=['-B',script,root]
  if(session) args.push(session)
  return JSON.parse(execFileSync('python3',args,{encoding:'utf8',stdio:['ignore','pipe','pipe']}))
}

// Copy only the local CLI's own export check, before its temporary files
// disappear. Subsequent verification uses the retained files exclusively.
export async function retainInspection(root,session,zipCheck) {
  assert.equal(await realpath(zipCheck.project),await realpath(join(root,'episode.zip')))
  const product=await realpath(zipCheck.product)
  const name=relative(await realpath(tmpdir()),product).replaceAll('\\','/')
  assert.match(name,/^douyin-export-build-\d+\/product$/)
  await cp(product,join(session,'inspected'),{recursive:true,errorOnExist:true,force:false})
  return verifyArchive(root,session)
}

export function verifyPackage({checked, packed, zipCheck, canvas, android, identity, captured, inspection}) {
  assert.deepEqual({...inspection,preflightDelta:0},{...identity.archive,preflightDelta:0})
  for (const [name, report] of Object.entries({checked,packed,zipCheck,canvas,android})) {
    assert.equal(report.ok,true,name)
    if (name !== 'packed' || 'errors' in report) assert.deepEqual(report.errors,[],name+' errors')
    assert.deepEqual(report.warnings,[],name+' warnings need review')
    if (['canvas','android'].includes(name)) continue
    for (const gate of ['container','api_compatibility','language_compatibility']) {
      assert.equal(report[gate].status,'passed',name+' '+gate)
    }
    assert.ok(report.package.main.compressed_bytes>0)
    // check and check-zip estimate the sizes of their own build products.
    // The archived file's size is exact. Both estimates are independently
    // reconciled to their retained products by verifyArchive.
    const delta=name==='checked'?identity.archive.preflightDelta:name==='zipCheck'?inspection.preflightDelta:0
    assert.equal(report.package.main.compressed_bytes,identity.archive.mainBytes+delta)
    assert.equal(report.package.zip_bytes,identity.archive.zipBytes+delta)
    assert.equal(report.build_meta.sdk_version,identity.sdk)
    assert.equal(report.build_meta.cli_version,identity.cli)
    assert.match(identity.projectSDK,/^[a-f0-9]{64}$/)
    assert.equal(report.build_meta.sdk_sha256,identity.projectSDK.slice(0,12))
  }
  assert.ok(Object.hasOwn(canvas.targets,'web-policy-v1'))
  assert.ok(Object.hasOwn(android.targets,'android-detail-41.5.0-sample'))
  assert.match(identity.sha256,/^[a-f0-9]{64}$/)
  assert.equal(packed.sha256,identity.sha256)
  assert.equal(packed.bytes,identity.bytes)
  assert.equal(identity.archive.zipBytes,identity.bytes)
  assert.equal(identity.archive.entries,packed.files)
  assert.equal(captured.ok,true)
  assert.equal(captured.sha256,identity.sha256)
  assert.deepEqual(captured.findings,[])
  assert.deepEqual(captured.checks,{'check-zip':0,'static-zip':0,'actions-1':0})
}

function checkVisual(run, scene, dpr) {
  assert.equal(run.device_pixel_ratio,dpr)
  assert.equal(run.environment.kind,'headless-browser-simulator')
  assert.ok(!run.error && !run.webgl_errors?.length)
  assert.equal(run.startup,'passed')
  assert.equal(run.stability,'passed')
  const visual=run.visuals.find(v=>v.scene===scene)
  assert.ok(visual && visual.non_black_ratio>=.05 && visual.luma_std>=4.5,scene+' blank')
  assert.equal(visual.effective_pixel_ratio,dpr)
}

export function verifyPreview(result, log, identity, plan = null) {
  const {report:r, selftest:t}=result
  assert.equal(result.ok,true)
  assert.ok(!result.selftest_blocked && !t.error)
  assert.equal(t.cli_version,identity.cli)
  assert.match(identity.sha256,/^[a-f0-9]{64}$/)
  assert.equal(r.build.source_hash,identity.sha256,'Wrong simulator ZIP')
  assert.deepEqual(result.warnings??[],[])
  for (const note of r.build.warnings) {
    assert.ok(['未声明 webPreview.assetRoots；保留包内全部资源和相对路径，不假设资源目录名为 assets。',
      'Web 预览禁止互动内容发起网络请求，请使用包内资源。'].includes(note),'Review Web preview note')
  }
  assert.equal(t.startup,'passed')
  assert.equal(t.stability,'passed')
  assert.equal(r.started,true)
  assert.equal(r.screen_painted,true)
  assert.equal(r.acceptance.animation_frame_observed,true)
  for (const key of ['errors','warnings','unsupported_api']) assert.deepEqual(r[key],[],key)
  assert.deepEqual(r.runtime_performance.incidents,[])
  assert.equal(r.runtime_performance.omitted_incidents,0)
  assert.equal(r.scene_7001_mode,'explicit')
  assert.equal(r.scene_7001_count,1)
  for (const key of ['first_playable_frame_ms','scene_7001_ms']) {
    assert.ok(Number.isFinite(r[key]) && r[key]>=0,key)
  }
  const events=log.trim().split(/\r?\n/).filter(Boolean).map(line=>JSON.parse(line))
  assert.ok(events.length && events.every(e=>['info','log','debug'].includes(e.level)),'Review simulator log')
  const summary={playableMs:r.first_playable_frame_ms,noticeMs:r.scene_7001_ms,
    noticeDeltaMs:r.playable_to_7001_ms,compatibility:r.compatibility.map(x=>x.api)}
  if (!plan) {
    checkVisual(t,'detail',1)
    assert.equal(r.acceptance.detail_delivered,true)
    return {...summary,scene:'detail',cold:true,dpr:1}
  }
  assert.equal(plan.feed_only,true)
  assert.equal(t.actions,'passed')
  assert.equal(t.round_trip,'not_covered')
  assert.ok(plan.steps.length>0 && plan.steps.length<=12)
  assert.deepEqual(t.pixel_ratio_runs.map(x=>x.device_pixel_ratio).sort(),[1,2])
  assert.ok(t.dpr_visual_checks.some(c=>c.stage==='feed-init'))
  for (const c of t.dpr_visual_checks) assert.equal(c.dpr_layout_mismatch,false)
  const runs=[]
  for (const run of t.pixel_ratio_runs) {
    const dpr=run.device_pixel_ratio
    checkVisual(run,'feed',dpr)
    assert.equal(run.actions,'passed')
    assert.equal(run.steps.length,plan.steps.length)
    for (const [index,s] of run.steps.entries()) {
      const required=plan.steps[index]
      assert.equal(required.gesture.type,'tap')
      assert.equal(required.scene,'feed')
      assert.equal(s.scene,required.scene)
      assert.equal(s.id,required.id)
      assert.equal(s.name,required.name)
      assert.equal(s.status,'passed')
      assert.equal(s.stage,'complete')
      assert.equal(s.dispatch,'sent')
      assert.equal(s.sent_events,2)
      // The CLI can choose the declared canvas coordinate when its primary
      // image is ambiguous. Require the exact CSS point in the recorded
      // 390 × 761 Feed viewport. Image-only timing cues have no fallback.
      if (s.locator==='canvas_point') {
        assert.ok(required.canvas_point)
        assert.ok(Math.abs(s.point.x-(405+390*required.canvas_point.x))<.01)
        assert.ok(Math.abs(s.point.y-(54+761*required.canvas_point.y))<.01)
      } else {
        assert.equal(s.locator,'png')
        assert.ok(required.target)
      }
      assert.ok(!s.error_code && !s.error)
      assert.ok(Number.isFinite(s.point.x) && Number.isFinite(s.point.y))
      assert.ok(required.expect.appear && s.observed.region_change_fraction>=required.expect.region_change.min_fraction)
    }
    runs.push({dpr,taps:run.steps.length})
  }
  // The adapter logs the first touch pair for each browser session. Per-step
  // delivery comes from the CLI step records above, never from game code.
  for (const kind of ['touchstart','touchend']) {
    assert.ok(events.filter(e=>e.text?.includes('触摸来源 canvas '+kind)).length>=2,'Missing '+kind)
  }
  return {...summary,scene:'feed',runs}
}
