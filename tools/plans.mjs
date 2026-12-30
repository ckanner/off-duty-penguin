// All groups are required. Each official Feed plan has at most 12 taps
// and a separate, complete DPR 1 and 2 session against the same package.
import { createHash } from 'node:crypto'
import assert from 'node:assert/strict'
import { fileURLToPath } from 'node:url'
import { readFile, readdir, lstat, mkdir, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { sources } from './sources.mjs'
import { audioAssets } from '../game/art.js'

export const seasonNames=['continuous','rescue','overtime','duty','hired','rest','carpet','guest','postcard','dispatch','hush']
export const plans = [
  {folder:'', name:'feed', path:'qa/feed.json'},
  {folder:'miss', name:'opposite', path:'qa/markers/opposite.json'},
  {folder:'near', name:'timing', path:'qa/markers/timing.json'},
  ...['sides','quilt','message'].map(name=>({folder:name,name,path:'qa/markers/'+name+'.json'})),
  ...seasonNames.map(name=>({folder:'series-'+name,name,path:'qa/season/'+name+'.json'}))
]

// Reuse one half of the existing timing sweep. Actual simulator latency
// can move the double catch to either half. The CLI step names record
// which cues were used. The 12 taps and their checks stay the same.
export async function timingPlan(name,dir,part,create=false) {
  assert.ok(name==='quilt'||name==='message','Sampling requires a second-act plan')
  assert.ok(['early','late'].includes(part),'Invalid timing sample')
  const start=part==='early'?1:4
  const root=fileURLToPath(new URL('../qa/markers/',import.meta.url))
  const read=async k=>JSON.parse(await readFile(join(root,k+'.json'),'utf8'))
  const plan=await read(name)
  const timing=await read('timing')
  for (const i of [0,1,2]) {
    const cue=timing.steps[(start+i-1)*2], step=plan.steps[i*4]
    assert.equal(cue.id,'time-'+(start+i))
    assert.equal(step.id,'drop-'+(1+i))
    step.target=cue.target
    step.name+='（时机 '+(start+i)+'）'
  }
  const input=join(dir,'input')
  if(create) await mkdir(input)
  assert.ok((await lstat(input)).isDirectory(),'Invalid input directory')
  const files=new Map([['plan.json',Buffer.from(JSON.stringify(plan,null,2)+'\n')]])
  for(const step of plan.steps) for(const key of [step.target,step.expect.appear]){
    assert.match(key,/^[a-z0-9-]+\.png$/)
    if(!files.has(key))files.set(key,await readFile(join(root,key)))
  }
  for(const [key,bytes] of files){
    const path=join(input,key)
    if(create) await writeFile(path,bytes,{flag:'wx'})
    assert.ok((await lstat(path)).isFile() && bytes.equals(await readFile(path)),'Timing sample input changed: '+key)
  }
  assert.equal((await readdir(input)).length,files.size,'Extra sample inputs')
  return join(input,'plan.json')
}

// Keep every additional capture. One bad run must stop verification,
// even if a different session happened to cover that ending.
export async function sessions(root) {
  const extra = []
  for (const folder of (await readdir(root)).filter(n=>n.startsWith('sample-')).sort()) {
    const m = /^sample-(sides|quilt|message)(?:-(early|late))?-([A-Za-z0-9]{6})$/.exec(folder)
    if (!m || !(await lstat(join(root,folder))).isDirectory()) throw Error('Invalid sample directory')
    const plan=plans.find(p=>p.name===m[1])
    const path=m[2]?await timingPlan(plan.name,join(root,folder),m[2]):plan.path
    extra.push({...plan,folder,path})
  }
  return [...plans,...extra]
}

// Fail closed when the authored sources or any assertion input drifts.
// Documentation and the install-specific SDK are accounted for separately.
export async function evidenceKey(root) {
  const files = [...sources.map(s=>'game/'+s), 'qa/feed.json', 'tools/media.mjs', 'tools/plates.mjs',
    ...(await readdir(join(root,'design/season/plates'))).map(s=>'design/season/plates/'+s),
    'design/season/lines.mjs',
    ...(await readdir(join(root,'qa/season'))).map(s=>'qa/season/'+s),
    'design/words.png', ...audioAssets.map(s=>'foley/'+s+'.mp3'),
    ...(await readdir(join(root,'design/raw'))).filter(s=>s.endsWith('.png')).map(s=>'design/raw/'+s),
    ...(await readdir(join(root,'qa/markers'))).filter(s=>/\.(png|json)$/.test(s)).map(s=>'qa/markers/'+s)]
  const hash = createHash('sha256')
  for (const name of files.sort()) {
    hash.update(name).update('\0')
    hash.update(createHash('sha256').update(await readFile(join(root,name))).digest())
  }
  return hash.digest('hex')
}
