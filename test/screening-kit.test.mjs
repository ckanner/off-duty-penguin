import test from 'node:test'
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {readFile, mkdtemp, mkdir, writeFile, rm} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {join,resolve} from 'node:path'

// Exercise the actual packer against a throwaway project. The source gallery
// contains local state and should be ignored, even if a similarly named file exists.
test('offline gallery includes just the two boards, player, films and clean viewing assets',async()=>{
  const root=await mkdtemp(join(tmpdir(),'episode-kit-'))
  const stage='out/season-kit-test'
  const write=async (key,value='fixture')=>{
    const file=join(root,key)
    await mkdir(join(file,'..'),{recursive:true})
    await writeFile(file,value)
  }
  const program=resolve('tools/screening-kit.py')
  const run=()=>execFileSync('python3',['-I','-B',program,stage],{cwd:root,stdio:'pipe'})
  try{
    const names=[
      'out/play.html','out/season/paths.json','docs/season-boards.jpg','release/cover.jpg',
      'design/index.html','design/copy.js','design/typeset.js','design/study.js',
      'design/season/index.html','design/season/board.js',
      ...['body','heading'].flatMap(n=>['.ttf','-OFL.txt'].map(ext=>'design/fonts/'+n+ext)),
      ...['room','ice','props','characters'].map(k=>'design/raw/'+k+'.png'),
      ...['props','bai','roof','office','friday'].map(k=>'design/season/art/'+k+'.png'),
      ...['friday','monday','snore'].map(k=>'out/reels/'+k+'.mp4')
    ]
    const page=stage+'/acceptance/'
    const images=['OFL.txt','star.ttf','kun.webp']
    for(const k of ['friday','monday','snore'])images.push(k+'.jpg',k+'-small.jpg')
    for(let i=1;i<=7;i++)images.push('scene'+i+'.jpg')
    for(const k of ['hired','carpet','all','guest','lost','duty'])images.push(k+'.jpg','mail-'+k+'.jpg')
    images.push('mail-catDuty.jpg')
    const screens=['index.html','screen.css','screen.js',...images.map(n=>'images/'+n)]
    for(const f of [...names,...screens.map(k=>page+k)])await write(f)
    for(const decoy of ['out/acceptance/index.html','out/reels/monday.json','out/play.log',page+'images/extra.txt']){
      await write(decoy,'PRIVATE')
    }
    const gallery=x=>'window.screening='+JSON.stringify(x)+'</script>'
    for(const key of ['proof','local','prior']){
      await write(page+'index.html',gallery({[key]:'PRIVATE'}))
      assert.throws(run,/local links/)
    }
    await write(page+'index.html',gallery({movies:[]}))
    await write('out/play.html','<a href="#cli=sample">')
    assert.throws(run,/Local reference/)
    await write('out/play.html','offline')
    await rm(join(root,stage,'screening.zip'),{force:true})
    run()
    const summary=JSON.parse(execFileSync('python3',['-I','-B','-c',`
from zipfile import ZipFile
import json
with ZipFile('out/season-kit-test/screening.zip') as z:
    print(json.dumps([sorted(z.namelist()), any(b'PRIVATE' in z.read(n) for n in z.namelist())]))
`],{cwd:root,encoding:'utf8'}))
    assert.deepEqual(summary,[['index.html',...names,...screens.map(k=>'out/acceptance/'+k)].sort(),false])
    const input=await readFile(join(root,'out/acceptance/index.html'),'utf8')
    assert.equal(input,'PRIVATE')
  }finally{await rm(root,{recursive:true,force:true})}
})
