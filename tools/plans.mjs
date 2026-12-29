// All groups are required. Each official Feed plan has at most 12 taps
// and a separate, complete DPR 1 and 2 session against the same package.
import { createHash } from 'node:crypto'
import { readFile, readdir, lstat } from 'node:fs/promises'
import { join } from 'node:path'
import { sources } from './sources.mjs'
import { sounds } from '../game/art.js'

export const plans = [
  {folder:'', name:'feed', path:'qa/feed.json'},
  {folder:'miss', name:'opposite', path:'qa/markers/opposite.json'},
  {folder:'near', name:'timing', path:'qa/markers/timing.json'},
  ...['sides','quilt','message'].map(name=>({folder:name,name,path:'qa/markers/'+name+'.json'}))
]

// Keep every additional capture. One bad run must stop verification,
// even if a different session happened to cover that ending.
export async function sessions(root) {
  const extra = []
  for (const folder of (await readdir(root)).filter(n=>n.startsWith('sample-')).sort()) {
    const m = /^sample-(sides|quilt|message)-([A-Za-z0-9]{6})$/.exec(folder)
    if (!m || !(await lstat(join(root,folder))).isDirectory()) throw Error('Invalid sample directory')
    extra.push({...plans.find(p=>p.name===m[1]),folder})
  }
  return [...plans,...extra]
}

// Fail closed when the authored sources or any assertion input drifts.
// Documentation and the install-specific SDK are accounted for separately.
export async function evidenceKey(root) {
  const files = [...sources.map(s=>'game/'+s), 'qa/feed.json', 'tools/media.mjs',
    'design/words.png', ...sounds.map(s=>'foley/'+s+'.mp3'),
    ...(await readdir(join(root,'design/raw'))).filter(s=>s.endsWith('.png')).map(s=>'design/raw/'+s),
    ...(await readdir(join(root,'qa/markers'))).filter(s=>/\.(png|json)$/.test(s)).map(s=>'qa/markers/'+s)]
  const hash = createHash('sha256')
  for (const name of files.sort()) {
    hash.update(name).update('\0')
    hash.update(createHash('sha256').update(await readFile(join(root,name))).digest())
  }
  return hash.digest('hex')
}
