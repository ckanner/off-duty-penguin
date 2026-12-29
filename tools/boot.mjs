// macOS/Linux workstation. Only the official CLI sees the local ZIPs.
// The reports contain local paths and belong in the ignored evidence tree.
import assert from 'node:assert/strict'
import { execFileSync, spawnSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { mkdtemp, mkdir, readFile, writeFile } from 'node:fs/promises'
import { resolve, join } from 'node:path'
import { describe, schedule, startup, localStages } from './sampling.mjs'

process.umask(0o077)
const paths=process.argv.slice(2).map(name=>resolve(name))
const order=schedule(paths.length,Number(process.env.SAMPLES??8))
const cli='douyin-interact-bridge-cli'
const access=JSON.parse(execFileSync(cli,['auth','status','--require-access','--json'],{stdio:['ignore','pipe','ignore']}))
assert.equal(access.access_granted,true)
const digest=async path=>{
  const bytes=await readFile(path)
  assert.equal(bytes.readUInt32LE(0),0x04034b50,'ZIP input required')
  return {sha256:createHash('sha256').update(bytes).digest('hex'),bytes:bytes.length}
}
const ids=await Promise.all(paths.map(digest))
await mkdir('out/boot',{recursive:true})
const root=await mkdtemp(resolve('out/boot/session-'))
console.log('Private evidence',root)
const rows=[]
let environment
for(const {round,index} of order){
  const stem=join(root,round+'-'+index)
  const child=spawnSync(cli,['preview',paths[index],'--no-open','--port','0','--scene','feed',
    '--selftest-browser','auto','--evidence',stem,'--json'],{encoding:'utf8',maxBuffer:32*1024*1024})
  if(child.error)throw child.error
  await writeFile(stem+'.json',child.stdout,{flag:'wx'})
  await writeFile(stem+'.log',child.stderr,{flag:'wx'})
  assert.equal(child.status,0,'Review the raw log for '+stem)
  const {env,times}=startup(JSON.parse(child.stdout),ids[index].sha256)
  if(!environment)environment=env
  assert.deepEqual(env,environment,'Do not combine different simulator environments')
  const stages=localStages(child.stderr,times)
  rows.push({index,round,mode:'feed',times:{...times,...stages}})
  console.log(index,round,times.ready,times.card,stages.localToCard)
}
assert.deepEqual(await Promise.all(paths.map(digest)),ids)
const summary=describe(rows)
await writeFile(join(root,'report.json'),JSON.stringify({ids,environment,unit:'ms',rows,summary},null,2)+'\n',{flag:'wx'})
console.log(JSON.stringify(summary))
