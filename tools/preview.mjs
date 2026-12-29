// Reopen the exact CLI artifact that passed local acceptance, without rebuilding it.
import { createHash } from 'node:crypto'
import { readFile, stat } from 'node:fs/promises'
import { join, resolve, relative, isAbsolute, basename } from 'node:path'
import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import assert from 'node:assert/strict'
import { readSequence, verifyOutcomes, verifyOpening, verifyInventory } from './outcomes.mjs'
import { checkSeason } from './season-inspect.mjs'
import { sessions, evidenceKey, seasonNames } from './plans.mjs'
import { verifyArchive, verifyPackage, verifyPreview } from './acceptance.mjs'

const base=fileURLToPath(new URL('../',import.meta.url))
const json=async file=>JSON.parse(await readFile(file,'utf8'))
const sha=async file=>createHash('sha256').update(await readFile(file)).digest('hex')

async function inspect(root, plan, inputs, route='feed') {
  const bundle=join(root,'evidence')
  const manifest=await json(join(bundle,'capture.json'))
  assert.equal(manifest.sha256,inputs.identity.sha256)
  const captured=await json(join(root,route==='feed'?'capture-result.json':'result.json'))
  assert.deepEqual(manifest.checks,captured.checks)
  const required=['actions-1.json','actions-1.log','static-zip.json','check-zip.json']
  for (const name of required) assert.ok(Object.hasOwn(manifest.files,name),name+' missing')
  for (const [name,expected] of Object.entries(manifest.files)) {
    const file=resolve(bundle,name), rel=relative(bundle,file)
    assert.ok(!isAbsolute(rel) && !rel.startsWith('..'))
    assert.equal(await sha(file),expected,name+' changed')
  }
  const zipCheck=await json(join(bundle,'check-zip.json'))
  const canvas=await json(join(bundle,'static-zip.json'))
  const inspection=verifyArchive(inputs.root,root)
  verifyPackage({...inputs,captured,zipCheck,canvas,inspection})
  const report=await json(join(bundle,'actions-1.json'))
  const log=await readFile(join(bundle,'actions-1.log'),'utf8')
  const checks=verifyPreview(report,log,inputs.identity,await json(plan))
  for (const run of report.selftest.pixel_ratio_runs) verifyInventory(manifest.files,run)
  const states=await readSequence(bundle,report.selftest,route)
  return {checks,states}
}

async function start() {
  const args=process.argv.slice(2)
  const verifyOnly=args.includes('--check')
  const dirs=args.filter(arg=>arg!=='--check')
  if (dirs.length>1 || dirs.some(d=>d.startsWith('-'))) throw Error('Usage: npm run preview -- [--check] [candidate-directory]')
  const root=dirs.length?resolve(dirs[0]):join(base,'out/reviewed')
  const file=name=>join(root,name)
  const zip=file('episode.zip')
  const identity=await json(file('candidate.json'))
  assert.equal(await sha(zip),identity.sha256,'ZIP changed')
  assert.equal((await stat(zip)).size,identity.bytes)
  assert.deepEqual(verifyArchive(root),identity.archive,'Product or package changed')
  const checks=await json(file('local-checks.json'))
  assert.deepEqual(identity,checks.identity)
  const plan=join(base,'qa/feed.json')
  assert.equal(await sha(plan),identity.actions,'Feed plan changed')
  assert.equal(await evidenceKey(base),identity.profiles,'Candidate inputs or visual references changed')
  const inputs={root,identity,checked:await json(file('check.json')),packed:await json(file('pack.json')),
    android:await json(file('android.json'))}
  const feed=await inspect(root,plan,inputs)
  assert.deepEqual(feed.checks,checks.feed)
  const rawCold=await json(file('direct-result.json'))
  const direct=verifyPreview(rawCold,
    await readFile(file('direct-result.log'),'utf8'),identity)
  assert.deepEqual(direct,checks.direct)
  const names=rawCold.selftest.evidence.map(p=>basename(p))
  assert.equal(names.length,1)
  assert.match(names[0],/^dpr-1-detail-init-\d+\.png$/)
  assert.equal(await sha(file('direct/'+names[0])),checks.launchScreen,'Detail capture changed')
  await verifyOpening(file('direct/'+names[0]),'detail')
  const routes=[feed]
  for (const {folder,name,path} of (await sessions(root)).slice(1)) routes.push(await inspect(file(folder),resolve(base,path),inputs,name))
  const long=routes.filter(r=>seasonNames.includes(r.states[0].route))
  checkSeason(long.map(r=>r.states),seasonNames)
  verifyOutcomes(routes.filter(r=>!long.includes(r)).map(r=>r.states))
  const count=routes.flatMap(r=>r.checks.runs).reduce((n,run)=>n+run.taps,0)
  console.log('两档各自完成首集六种组合和整季十一组操作，六个季终、翻案、来信和详情独立启动通过，共 '+count+' 次触摸。ZIP SHA-256 '+identity.sha256)
  if (verifyOnly) return
  const preview=spawnSync('douyin-interact-bridge-cli',['preview',zip,'--scene','feed'],{stdio:'inherit'})
  if (preview.error) throw preview.error
  process.exitCode=preview.status ?? (preview.signal==='SIGINT'?0:1)
}
start().catch(e=>{
  const gap=e.code==='MISSING_PAIR'
  console.error(gap?'同包触摸记录有效，仍缺以下组合。':'无法核对本机验收包，请检查目录和验收记录。',e.message)
  process.exitCode=gap?3:1
})
