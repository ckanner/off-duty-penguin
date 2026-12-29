import {readFile,mkdir,writeFile} from 'node:fs/promises'
import {join,basename} from 'node:path'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
import {seriesSheets,scenery} from '../game/plates.js'
import {titlesheets} from '../game/types.js'

const plates='design/season/plates/'
const load=async k=>JSON.parse(await readFile(plates+k+'.json','utf8'))

export async function screened(file,expected) {
  const bytes=await readFile(file)
  assert.equal(createHash('sha256').update(bytes).digest('hex'),expected,'Review updated picture or lettering source: '+file)
  return bytes
}

// Both packages copy the screened bytes, including the same colour tables.
// Fail on stale exports even when the dimensions happen to agree.
export async function exportPlates(root) {
  const art=await load('art'),text=await load('letters')
  for(const file of ['game/letters.js','design/season/lines.mjs','design/season/stage.ttf','design/season/star.ttf',
    'tools/season-type.mjs','game/types.js'])await screened(file,text[file])
  const files=[]
  let total=0
  await mkdir(join(root,'assets'),{recursive:true})
  for(const k of Object.keys(seriesSheets)){
    const name=scenery(k),target=join(root,name),file=plates+basename(name)
    const source=art[basename(name)]
    if(!titlesheets[k])await screened(source.raw,source.source)
    const bytes=await screened(file,titlesheets[k]?text[file]:source.exported)
    await writeFile(target,bytes)
    total+=bytes.length
    files.push(target)
  }
  return {files,total}
}
