import test from 'node:test'
import assert from 'node:assert/strict'
import { cp, mkdir, mkdtemp, readFile, rm, appendFile, writeFile, symlink } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, dirname } from 'node:path'
import { plans, sessions, evidenceKey, timingPlan, seasonNames } from '../tools/plans.mjs'
import { verifyOutcomes } from '../tools/outcomes.mjs'
import { spawnSync } from 'node:child_process'

async function scratch(t) {
  const root=await mkdtemp(join(tmpdir(),'episode-plans-'))
  t.after(()=>rm(root,{recursive:true,force:true}))
  return root
}

test('all challenge plans use distinct ids, packaged visual locators and 1 to 12 real Feed taps', async () => {
  assert.equal(plans.length,17)
  assert.equal(seasonNames.length,11)
  for (const {path,name} of plans) {
    const plan=JSON.parse(await readFile(path,'utf8'))
    assert.equal(plan.feed_only,true)
    assert.ok(plan.steps.length>=1 && plan.steps.length<=12)
    assert.equal(new Set(plan.steps.map(s=>s.id)).size,plan.steps.length)
    for (const step of plan.steps) {
      assert.equal(step.gesture.type,'tap')
      assert.equal(step.scene,'feed')
      assert.ok(step.expect.region_change.min_fraction>0)
      const files=[step.expect.appear]
      if (seasonNames.includes(name)) {
        assert.equal(plan.steps.length,12)
        assert.ok(!!step.target!==!!step.canvas_point)
        if(step.target)files.push(step.target)
        else for(const axis of ['x','y'])assert.ok(step.canvas_point[axis]>.2&&step.canvas_point[axis]<.75)
      } else if (name!=='feed') {
        if(name==='timing' && step.id.startsWith('again-')) assert.deepEqual(step.canvas_point,{x:.335,y:.7})
        else assert.equal(step.canvas_point,undefined)
        files.push(step.target)
      }
      for (const file of files) {
        assert.match(file,/^(?:markers\/)?[a-z0-9-]+\.png$/)
        const data=await readFile(join(dirname(path),file))
        for (const offset of [16,20]) assert.ok(data.readUInt32BE(offset)>=8&&data.readUInt32BE(offset)<=500)
      }
    }
  }
})

test('coverage diagnostics list every missing route without borrowing from a different density', () => {
  const states=['home','second','sleep','first','bag','second','voice','first','both','first']
  assert.throws(()=>verifyOutcomes([[{dpr:1,states},{dpr:2,states}]]),e=>
    e.code==='MISSING_PAIR' && e.message.split('\n').length===8 &&
    e.message.includes('DPR 1 missing full path both -> sleep') &&
    e.message.includes('DPR 2 missing full path both -> voice'))
  const noDouble=states.slice(0,8)
  assert.throws(()=>verifyOutcomes([[{dpr:1,states:noDouble},{dpr:2,states}]]),e=>
    e.code==='MISSING_PAIR' && e.message.includes('DPR 1 missing both in rendered evidence'))
  const broken=states.slice(1)
  assert.throws(()=>verifyOutcomes([[{dpr:1,states:broken},{dpr:2,states}]]),e=>
    e.code!=='MISSING_PAIR' && e.message.includes('incomplete path'))
})

test('changing game inputs, challenge plans or a visual oracle invalidates the review', async t=>{
  const root=await scratch(t)
  for (const path of ['game','qa','foley','design/raw','design/season/lines.mjs','design/words.png','tools/media.mjs','tools/plates.mjs','design/season/plates']) {
    await cp(path,join(root,path),{recursive:true})
  }
  assert.equal(await evidenceKey(root),await evidenceKey('.'))
  for (const file of ['game/rules.js','qa/markers/sides.json','qa/markers/from-home.png','design/words.png','design/season/plates/bai.png','qa/season/guest.json','qa/season/on.png']) {
    const previous=await evidenceKey(root)
    await appendFile(join(root,file),'changed')
    assert.notEqual(await evidenceKey(root),previous)
  }
})

test('both timing sweeps retain real cues and reject modified plans or image files', async t=>{
  for (const part of ['early','late']) for (const name of ['message','quilt']) {
    const start=part==='early'?1:4
    const root=await scratch(t)
    const dir=join(root,'sample-'+name+'-'+part+'-abc123')
    await mkdir(dir)
    const path=await timingPlan(name,dir,part,true)
    const original=await readFile(path)
    const sample=JSON.parse(original)
    const initial=JSON.parse(await readFile('qa/markers/'+name+'.json'))
    assert.equal((await sessions(root)).at(-1).path,path)
    for (const [index,step] of sample.steps.entries()) {
      const expected=initial.steps[index]
      if (index%4===0) {
        expected.name+='（时机 '+(start+index/4)+'）'
        expected.target='near'+(start+index/4)+'.png'
      }
      assert.deepEqual(step,expected)
    }
    await assert.rejects(timingPlan('sides',dir,part),/second-act/)
    await assert.rejects(timingPlan(name,dir,'other'),/Invalid timing/)
    await assert.rejects(timingPlan(name,dir,part==='late'?'early':'late'),/input changed/)
    await appendFile(path,' ')
    await assert.rejects(sessions(root),/input changed/)
    await writeFile(path,original)
    await appendFile(join(dirname(path),'near'+(start+1)+'.png'),'x')
    await assert.rejects(sessions(root),/input changed/)
  }
})

test('keep every added run and reject invalid sample entries or an incomplete candidate', async t=>{
  const root=await scratch(t)
  await mkdir(join(root,'sample-sides-abCD09'))
  assert.equal((await sessions(root)).at(-1).path,'qa/markers/sides.json')
  const run=spawnSync(process.execPath,['tools/sample.mjs',root,'sides'],{encoding:'utf8'})
  assert.equal(run.status,1)
  assert.match(run.stderr,/candidate\.json/)
  assert.equal((await sessions(root)).length,plans.length+1)
  await writeFile(join(root,'sample-quilt-abcdef'),'invalid')
  await assert.rejects(sessions(root),/Invalid sample/)
  await rm(join(root,'sample-quilt-abcdef'))
  await symlink('sample-sides-abCD09',join(root,'sample-message-abcdef'),'dir')
  await assert.rejects(sessions(root),/Invalid sample/)
})
