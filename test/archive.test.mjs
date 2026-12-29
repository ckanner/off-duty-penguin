// Pure synthetic ZIPs. The actual candidate has to pass the CLI separately.
import test from 'node:test'
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {mkdtemp,rm,writeFile,readFile} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {verifyArchive} from '../tools/acceptance.mjs'

test('the preflight can differ only at built_at, never in code, art or the archive budget', async t=>{
  const dir=await mkdtemp(join(tmpdir(),'episode-archive-'))
  t.after(()=>rm(dir,{recursive:true,force:true}))
  execFileSync('python3',['-B','-c',`
from pathlib import Path
from zipfile import ZipFile, ZIP_DEFLATED
import json
meta={'built_at':'2026-12-29T07:21:02Z','sdk':'test','padding':'p'*300}
for i in range(2):
    if i: meta['built_at']='2026-12-29T07:21:05Z'
    files={'game.js':b'hello', 'assets/t.png':b'asset', 'detail/game.js':b'chunk',
           'dy-build-meta.json':json.dumps(meta).encode()}
    name=['check','pack'][i]
    file=Path(['pre.zip','episode.zip'][i])
    with ZipFile(file,'w',ZIP_DEFLATED) as z:
        for path,data in files.items():
            if not i:
                p=Path('preflight')/path
                p.parent.mkdir(exist_ok=True,parents=True)
                p.write_bytes(data)
            z.writestr(path,data)
    with ZipFile(file) as z:
        def part(members):
            return {'compressed_bytes':sum(z.getinfo(n).compress_size for n in members),
                    'unpacked_bytes':sum(z.getinfo(n).file_size for n in members)}
        main=part([n for n in files if not n.startswith('detail/')])
        sub=dict(part(['detail/game.js']),root='detail/')
    size=file.stat().st_size
    Path(name+'.json').write_text(json.dumps({'bytes':size,'build_meta':meta,'files':4,
        'package':{'main':main,'zip_bytes':size,'subpackages':[sub]}}))
Path('project/assets').mkdir(parents=True)
Path('project/assets/t.png').write_bytes(b'asset')
`],{cwd:dir})
  assert.equal(verifyArchive(dir).entries,4)
  for(const [target,replace] of [
    ['preflight/game.js',v=>v.replace('hello','Hello')],
    ['preflight/detail/game.js',v=>v.replace('chunk','Chunk')],
    ['preflight/dy-build-meta.json',v=>v.replace('test','Test')],
    ['project/assets/t.png',v=>v.replace('asset','Asset')],
    ['check.json',v=>{const j=JSON.parse(v);j.package.main.compressed_bytes++;return JSON.stringify(j)}],
    ['pack.json',v=>{const j=JSON.parse(v);j.bytes++;return JSON.stringify(j)}]
  ]){
    const path=join(dir,target)
    const original=await readFile(path,'utf8')
    await writeFile(path,replace(original))
    assert.throws(()=>verifyArchive(dir),target)
    await writeFile(path,original)
  }
  await writeFile(join(dir,'preflight/surprise.txt'),'extra')
  assert.throws(()=>verifyArchive(dir),/Product inventory changed/)
})
