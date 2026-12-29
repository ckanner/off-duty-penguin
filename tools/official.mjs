// Local creator workstation only. Never upload, publish, enumerate unrelated
// works or place account-bearing output in version control.
import { spawnSync, execFileSync } from 'node:child_process'
import { homedir, tmpdir } from 'node:os'
import { join, resolve, basename } from 'node:path'
import { createHash } from 'node:crypto'
import { cp, mkdir, mkdtemp, readFile, rm, stat, writeFile } from 'node:fs/promises'
import { plans, evidenceKey } from './plans.mjs'
import { exportPlates } from './plates.mjs'
import { exportMedia } from './media.mjs'
import { copySources } from './sources.mjs'
import { retainInspection, verifyArchive, verifyPackage, verifyPreview } from './acceptance.mjs'

const cli = 'douyin-interact-bridge-cli'
const skill = process.env.DOUYIN_INTERACT_BRIDGE_SKILL_DIR ||
  join(homedir(),'.agents','skills','douyin-interact-bridge-skill')
const sha = async file => createHash('sha256').update(await readFile(file)).digest('hex')
const projectName = '接住我，别接活'
const wrapper = join(skill,'scripts','verify-canvas2d-report.py')
process.umask(0o077)

async function run(label, tool, args, file) {
  const result = spawnSync(tool,args,{encoding:'utf8',maxBuffer:64*1024*1024})
  if (result.error) throw result.error
  if (file) {
    await writeFile(file+'.json',result.stdout,{flag:'wx'})
    await writeFile(file+'.log',result.stderr,{flag:'wx'})
  }
  let info
  try { info=JSON.parse(result.stdout) } catch { throw Error(label+' did not return a JSON report') }
  if (result.status !== 0 || info.ok !== true) {
    process.exitCode = result.status || 1
    const note = label === 'auth' ? 'Check local CLI login and creator access.' : 'Inspect the private report.'
    throw Error(label+' failed (exit '+result.status+'). '+note)
  }
  return info
}

async function candidate() {
  // Do not log, persist or send a login response.
  const auth = await run('auth',cli,['auth','status','--require-access','--json'])
  if (auth.access_granted !== true) throw Error('Access was not confirmed')
  const version = await run('version',cli,['version','--json'])
  console.log('CLI',version.version,'SDK',version.sdk_version)
  await stat(wrapper)
  const source = execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim()
  const dirty = execFileSync('git',['status','--porcelain','--untracked-files=all'],{encoding:'utf8'})
  if (dirty) throw Error('Use a clean checkout to identify this candidate')
  const base = resolve('out/official')
  await mkdir(base,{recursive:true})
  const root = await mkdtemp(join(base,source.slice(0,10)+'-'))
  const project = join(root,'project'), zip = join(root,'episode.zip')
  console.log('Private report directory:',root)
  const tmp = await mkdtemp(join(tmpdir(),'penguin-template-'))
  try {
    const ref = join(tmp,'ref')
    await run('template',cli,['template',ref,'--engine','canvas','--name',projectName,'--json'],join(root,'template'))
    await copySources(project,ref)
    // Keep the exact template as a private sibling so upgrades can be reviewed.
    await cp(ref,join(root,'reference'),{recursive:true})
  } finally { await rm(tmp,{recursive:true,force:true}) }
  const total = (await exportMedia(project)).total + (await exportPlates(project)).total
  const checked = await run('check',cli,['check',project,'--platform','mobile','--json'],join(root,'check'))
  if (resolve(checked.product)!==join(project,'.douyin-interact-bridge-cli','build')) throw Error('Unexpected build directory')
  await cp(checked.product,join(root,'preflight'),{recursive:true})
  const packed = await run('pack',cli,['pack',project,'--platform','mobile','--out',zip,'--json'],join(root,'pack'))
  const size = (await stat(zip)).size
  if (size <= 0 || size >= 50*1024*1024) throw Error('Invalid ZIP size')
  const digest = await sha(zip)
  const plan = resolve('qa/feed.json')
  const identity = {source,archive:verifyArchive(root),cli:version.version,sdk:version.sdk_version,mediaBytes:total,bytes:size,sha256:digest,
    actions:await sha(plan),profiles:await evidenceKey(resolve('.')),projectSDK:await sha(join(project,'douyin-interact-bridge-sdk.js'))}
  await writeFile(join(root,'candidate.json'),JSON.stringify(identity,null,2)+'\n')
  console.log('ZIP SHA-256',digest,'bytes',size,'main compressed bytes',
    packed.package?.main?.compressed_bytes ?? checked.package?.main?.compressed_bytes ?? 'see report')
  const android = await run('Android scan','python3',['-B',join(skill,'scripts','check-canvas2d.py'),
    zip,'--target','android-detail-41.5.0-sample'],join(root,'android'))
  const json = async path => JSON.parse(await readFile(path,'utf8'))
  // All sessions point at this exact ZIP. Exercise discrete taps only in Feed.
  async function exercise(dir, actionPlan, label) {
    console.log('Testing',label,'on both densities')
    const base = join(root,dir)
    if (dir) await mkdir(base)
    const actionHash = await sha(actionPlan)
    const captured = await run(label,'python3',['-B',wrapper,'capture',zip,'--actions',actionPlan,
      '--out',join(base,'evidence')],join(base,dir?'result':'capture-result'))
    const file = name => join(base,'evidence',name)
    const zipCheck = await json(file('check-zip.json'))
    const canvas = await json(file('static-zip.json'))
    const inspection=await retainInspection(root,base,zipCheck)
    verifyPackage({checked,packed,zipCheck,canvas,android,identity,captured,inspection})
    if (await sha(actionPlan)!==actionHash) throw Error('Action plan changed')
    return verifyPreview(await json(file('actions-1.json')),
      await readFile(file('actions-1.log'),'utf8'),identity,await json(actionPlan))
  }
  const feed = await exercise('',plan,'Feed')
  const cold = await run('cold',cli,['preview',zip,'--no-open','--port','0','--selftest-browser','auto',
    '--scene','detail','--evidence',join(root,'direct'),'--json'],join(root,'direct-result'))
  const direct = verifyPreview(cold,await readFile(join(root,'direct-result.log'),'utf8'),identity)
  const coldFrames=cold.selftest.evidence.map(f=>basename(f))
  if (coldFrames.length!==1 || !/^dpr-1-detail-init-\d+\.png$/.test(coldFrames[0])) throw Error('Unexpected Detail evidence')
  const launchScreen=await sha(join(root,'direct',coldFrames[0]))
  for (const {folder,path,name} of plans.slice(1)) await exercise(folder,resolve(path),name)
  if (await sha(zip) !== digest || await sha(plan) !== identity.actions) throw Error('Candidate changed')
  await writeFile(join(root,'local-checks.json'),JSON.stringify({identity,feed,direct,launchScreen},null,2)+'\n')
  const check=spawnSync(process.execPath,['tools/preview.mjs','--check',root],{stdio:'inherit'})
  if(check.error) throw check.error
  if(check.status!==0){
    process.exitCode=check.status===3?3:1
    return
  }
  console.log('Review the actual screens, timing and device behavior.')
}

candidate().catch(error => {
  console.error(error.message)
  process.exitCode ||= 1
})
