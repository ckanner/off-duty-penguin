// Creator workstation only. No platform upload, publication or task mutation.
import {execFileSync,spawnSync} from 'node:child_process'
import {homedir} from 'node:os'
import {resolve,join} from 'node:path'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
import {mkdir,mkdtemp,cp,copyFile,stat,writeFile} from 'node:fs/promises'
import {root,stage,prepare,local} from './lift-build.mjs'
import {inventory,json,plans,revision,sha,verify} from './lift-verify.mjs'
import {verifyArchive,retainInspection} from './acceptance.mjs'
import {cover} from './lift-cover.mjs'

process.umask(0o077)
const skill=process.env.DOUYIN_INTERACT_BRIDGE_SKILL_DIR ||
  join(homedir(),'.agents','skills','douyin-interact-bridge-skill')
const cli='douyin-interact-bridge-cli'
const script=name=>join(skill,'scripts',name)
const title='我的包转正了'
const save=(file,obj)=>writeFile(file+'.json',JSON.stringify(obj,null,2)+'\n',{flag:'wx'})

async function run(bin,args,stem) {
  const p=spawnSync(bin,args,{encoding:'utf8',maxBuffer:64*1024*1024})
  if (p.error) throw p.error
  if (stem) {
    await writeFile(stem+'.json',p.stdout,{flag:'wx'})
    await writeFile(stem+'.log',p.stderr,{flag:'wx'})
  }
  if (p.status!==0) throw Error('Review local '+(stem||'CLI access')+' (exit '+p.status+')')
  const value=JSON.parse(p.stdout)
  if (bin!=='bash') assert.equal(value.ok,true,stem||'CLI access')
  return value
}

async function produce() {
  const version=revision()
  const auth=await run(cli,['auth','status','--require-access','--json'])
  assert.equal(auth.access_granted,true,'Author access is required')
  const tools=await run(cli,['version','--json'])
  await prepare()
  await local()
  const releases=resolve(root,'acceptance')
  await mkdir(releases,{recursive:true})
  const dir=await mkdtemp(join(releases,version.source.slice(0,10)+'-'))
  const file=name=>join(dir,name)
  const project=file('project'), ref=file('reference'), zip=file('episode.zip')
  console.log('Local evidence',dir)
  await run(cli,['template',ref,'--engine','canvas','--name',title,'--json'],file('template'))
  await cp(stage,project,{recursive:true,force:false,errorOnExist:true})
  await mkdir(join(project,'.dy'),{recursive:true})
  for (const name of ['.dy/dy.d.ts','douyin-interact-bridge-sdk.js','pointer-coordinates.js']) {
    await copyFile(join(ref,name),join(project,name))
  }
  await cover(project,dir)
  const atlas=await import(pathToFileURL(join(stage,'atlas.js')).href)
  // Each sheet has cropped consumers. Declare the original pixel grid.
  await save(file('roles'),Object.values(atlas.files).map(name=>[name.slice(2),'keep',0]))
  for(const [op,stem] of [['audit','textures'],['batch','batch']]) {
    await run('bash',[script('optimize-images.sh'),op,project,file('roles.json')],file(stem))
  }
  assert.deepEqual((await json(file('batch.json'))).slim.colorEdges,{})
  const before=await inventory(project)
  const audit=await run(cli,['check',project,'--platform','mobile','--json'],file('check'))
  assert.deepEqual(audit.errors,[])
  assert.ok(audit.warnings===null || Array.isArray(audit.warnings)&&audit.warnings.length===0)
  assert.equal(resolve(audit.product),join(project,'.douyin-interact-bridge-cli','build'))
  await cp(audit.product,file('preflight'),{recursive:true})
  const packed=await run(cli,['pack',project,'--platform','mobile','--out',zip,'--json'],file('pack'))
  const identity={...version,cli:tools.version,sdk:tools.sdk_version,project:before,
    projectSDK:before['douyin-interact-bridge-sdk.js'],archive:verifyArchive(dir),sha256:await sha(zip),
    bytes:(await stat(zip)).size}
  assert.equal(identity.sha256,packed.sha256)
  assert.deepEqual(await inventory(project),before)
  assert.ok(identity.bytes<2*1024*1024)
  await save(file('candidate'),identity)
  console.log('CLI',tools.version,'SDK',tools.sdk_version,packed.package_summary,identity.bytes,'bytes',identity.sha256)
  await run('python3',['-B',script('check-canvas2d.py'),zip,'--target','android-detail-41.5.0-sample'],file('android'))
  for (const plan of plans) {
    const folder=file(plan)
    await mkdir(folder)
    console.log('Real touch dispatch at two pixel ratios',plan)
    await run('python3',['-B',script('verify-canvas2d-report.py'),'capture',zip,
      '--actions',resolve('qa/lift',plan+'.json'),'--out',join(folder,'evidence')],join(folder,'result'))
    await retainInspection(dir,folder,await json(join(folder,'evidence','check-zip.json')))
  }
  await run(cli,['preview',zip,'--no-open','--port','0','--selftest-browser','auto','--scene','detail',
    '--evidence',file('direct'),'--json'],file('direct-result'))
  assert.deepEqual(revision(),version)
  const receipt=await verify(dir,identity)
  await save(file('accepted'),receipt)
  console.log('Verified the five acts, both stops and the red voucher. Inspect cover, crop, screens and target device separately.')
}

async function reopen(mode,path) {
  const dir=resolve(path)
  const identity=await json(join(dir,'candidate.json'))
  const receipt=await verify(dir,identity)
  assert.deepEqual(receipt,await json(join(dir,'accepted.json')))
  console.log('Rechecked',receipt.sha256,receipt.bytes,'bytes')
  if (mode==='--serve') {
    execFileSync(cli,['preview',join(dir,'episode.zip'),'--scene','feed','--no-open','--port','0'],{stdio:'inherit'})
  }
}

const [mode,path,...rest]=process.argv.slice(2)
if (mode===undefined) await produce()
else if (['--check','--serve'].includes(mode) && path && !rest.length) await reopen(mode,path)
else throw Error('Expected no arguments, --check DIR or --serve DIR')
