import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {createHash} from 'node:crypto'
import {readFile,readdir,lstat} from 'node:fs/promises'
import {basename,join} from 'node:path'
import {verifyArchive,verifyPackage,verifyPreview} from './acceptance.mjs'
import {routes,inspectFrames} from './lift-frames.mjs'

export const digest=data=>createHash('sha256').update(data).digest('hex')
export const sha=async file=>digest(await readFile(file))
export const json=async file=>JSON.parse(await readFile(file,'utf8'))
export const plans=Object.keys(routes)

export function revision() {
  const git=(...args)=>execFileSync('git',args,{encoding:'utf8'}).trim()
  assert.equal(git('status','--porcelain','--untracked-files=all'),'','Use a clean checkout')
  // Documentation and independently generated run IDs are allowed to change.
  // Reuse a receipt only with identical source, checks, assets, and inputs.
  const tree=git('ls-tree','-r','HEAD','--','lift','game','foley','design','qa/lift','test',
    'tools','package.json','package-lock.json','.github/workflows/ci.yml')
  assert.match(tree,/lift\/main.js/)
  return {source:git('rev-parse','HEAD'),inputs:digest(tree)}
}

export async function inventory(dir,base='') {
  const result={}
  for(const name of (await readdir(join(dir,base))).sort()) {
    if (!base && name==='.douyin-interact-bridge-cli') continue
    const key=join(base,name), file=join(dir,key)
    const item=await lstat(file)
    if (item.isDirectory()) Object.assign(result,await inventory(dir,key))
    else {
      assert.ok(item.isFile(),'Unexpected project entry '+key)
      result[key]=await sha(file)
    }
  }
  return result
}

// CLI 1.3.4 explicitly serializes an empty check warning list as null.
// An omitted key or a populated list must still fail.
export function checkedReport(value) {
  return value.warnings===null?{...value,warnings:[]}:value
}

export async function verify(root,identity) {
  assert.equal(revision().inputs,identity.inputs,'Candidate belongs to a different tree')
  const location=file=>join(root,file)
  const report=file=>json(location(file+'.json'))
  const checked=checkedReport(await report('check')), packed=checkedReport(await report('pack'))
  assert.equal(await sha(location('episode.zip')),identity.sha256)
  assert.deepEqual(await inventory(location('project')),identity.project)
  assert.equal(identity.project['douyin-interact-bridge-sdk.js'],identity.projectSDK)
  assert.deepEqual(verifyArchive(root),identity.archive)
  assert.ok(identity.bytes<2*1024*1024,'Over the story budget')
  assert.equal(packed.package.subpackages.length,1)
  assert.equal(packed.package.subpackages[0].root,'detail/')
  assert.equal(packed.package.main.compressed_bytes,identity.archive.mainBytes)
  const assets=await report('textures')
  assert.deepEqual(assets.map(item=>item.path).sort(),
    Object.keys(identity.project).filter(name=>/\.(jpg|png)$/.test(name)).sort())
  assert.ok(assets.every(item=>item.role==='keep' && item.width>0 && item.height>0 &&
    Math.max(item.width,item.height)<=1024 && item.rgba8===item.width*item.height*4))
  assert.deepEqual((await report('batch')).slim.colorEdges,{})
  assert.equal(assets.reduce((sum,row)=>sum+row.rgba8,0),packed.asset_budget.packages[0].decoded_rgba8_bytes)
  const android=await report('android')
  const feed={},screens={}
  for (const plan of plans) {
    const spec=await json('qa/lift/'+plan+'.json')
    const session=location(plan)
    const file=name=>report(plan+'/evidence/'+name)
    const inspection=verifyArchive(root,session)
    const zipCheck=checkedReport(await file('check-zip'))
    const canvas=await file('static-zip')
    verifyPackage({checked,packed,zipCheck,canvas,android,identity,
      captured:await report(plan+'/result'),inspection})
    const result=await file('actions-1')
    const dir=join(session,'evidence','actions-1')
    const saved=await json(join(dir,'selftest-report.json'))
    assert.deepEqual(saved,result,'Stale action evidence')
    feed[plan]=verifyPreview(result,await readFile(dir+'.log','utf8'),identity,spec)
    screens[plan]=await inspectFrames('qa/lift/frames.png',dir,result,plan)
  }
  const cold=await report('direct-result')
  assert.deepEqual(await report('direct/selftest-report'),cold,'Stale cold launch evidence')
  const direct=verifyPreview(cold,await readFile(location('direct-result.log'),'utf8'),identity)
  assert.equal(cold.selftest.evidence.length,1)
  const first=basename(cold.selftest.evidence[0])
  assert.match(first,/^dpr-1-detail-init-\d+\.png$/)
  const snapshot='four/evidence/actions-1/dpr-1-feed-first-screen.png'
  const files={}
  for (const name of ['cover.png','crop.png',snapshot,'direct/'+first]) files[name]=await sha(location(name))
  return {sha256:identity.sha256,bytes:identity.bytes,feed,screens,direct,snapshot,files}
}
