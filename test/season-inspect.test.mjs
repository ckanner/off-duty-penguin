import test from 'node:test'
import assert from 'node:assert/strict'
import {mkdtemp,rm} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import sharp from 'sharp'
import {seasonNames} from '../tools/plans.mjs'
import {readCard,checkPath,checkSeason} from '../tools/season-inspect.mjs'

const endings={
  continuous:'tea tea fileAim clockAim catHost signBag sitAim lost',
  rescue:'red fileAim paw paw clockAim kunHost signBag rescue',
  overtime:'red fileAim file clockAim ring kunHost play signBoss',
  duty:'tea catHost tuck signBag work workCat duty first',
  hired:'red kunHost tuck signBag work workKun hired signBag',
  rest:'tea catHost play signBoss leave sitAim all signBoss',
  carpet:'red kunHost play signBoss leave sitAim carpet first',
  guest:'tea catHost tuck signBag leave sitAim guest signBag',
  hush:'red fileAim paw clockAim hush kunHost tuck signBag',
  postcard:'red kunHost play signBoss leave sitAim all mail-all',
  dispatch:'tea catHost tuck signBag work workCat duty mail-cat'
}
const route=(dpr,name)=>({dpr,route:name,states:['home','second','sleep','teaAim',...endings[name].split(' ')]})

test('each density must independently show every complete trip, including the correct sender',()=>{
  assert.deepEqual(Object.keys(endings).sort(),[...seasonNames].sort())
  const list=Object.keys(endings).map(name=>[route(1,name),route(2,name)])
  checkSeason(list,seasonNames)
  for(const name of Object.keys(endings)){
    const row=list.find(([r])=>r.route===name)
    const missing=row.pop()
    assert.throws(()=>checkSeason(list,seasonNames))
    row.push({...missing,dpr:1})
    assert.throws(()=>checkSeason(list,seasonNames))
    row.pop()
    row.push(missing)
    for(let i=0;i<12;i++){
      const cut=missing.states.slice()
      cut[i]='blank'
      assert.throws(()=>checkPath(name,cut))
    }
  }
  const replace=(name,index,key)=>{
    const copy=route(2,name).states
    copy[index]=key
    assert.throws(()=>checkPath(name,copy))
  }
  replace('continuous',4,'red')
  replace('rescue',11,'leave')
  replace('duty',9,'workKun')
  replace('dispatch',11,'mail-duty')
  replace('postcard',11,'mail-cat')
  replace('overtime',9,'catHost')
  replace('hush',8,'ring')
  replace('guest',11,'signBoss')
  const other=route(1,'dispatch').states
  other[4]='red';other[5]='kunHost';other[9]='workKun';other[11]='mail-duty'
  checkPath('dispatch',other)
})

test('a heading alone, a missing line, a stale switch or the wrong retake cannot pass',async t=>{
  const dir=await mkdtemp(join(tmpdir(),'screen-reader-'))
  t.after(()=>rm(dir,{recursive:true,force:true}))
  const paste=(name,x,y)=>({input:'qa/season/'+name+'.png',left:405+x,top:54+y})
  const label=name=>paste('title-'+name,100,129)
  const reply=[label('tea'),paste('fast',89,517),paste('night',208,517)]
  const file=join(dir,'proof.png')
  const render=async (...layers)=>sharp({create:{width:1200,height:1000,channels:3,background:'#08131f'}})
    .composite(layers).png().toFile(file)
  await render(...reply,paste('off',232,229))
  assert.equal(await readCard(file,1,false),'tea')
  await assert.rejects(readCard(file,1,true),/switch/)
  await assert.rejects(readCard(file,2,false))
  await render(...reply,paste('on',232,229),{
    input:{create:{width:190,height:24,channels:3,background:'#08131f'}},left:505,top:222
  })
  await assert.rejects(readCard(file,1,true),/subtitle/)
  await render(label('tea'))
  await assert.rejects(readCard(file,1,false),/left control/)
  const mail=[label('all'),paste('post',158,243),paste('close',89,517)]
  await render(...mail,paste('retake2',208,517),paste('quote-all',91,309))
  assert.equal(await readCard(file,1,false,true),'mail-all')
  await assert.rejects(readCard(file,1,false),/Missing letter/)
  await render(...mail,paste('retake7',208,517),paste('quote-all',91,309))
  await assert.rejects(readCard(file,1,false,true),/retake/)
  await render(...mail,paste('retake2',208,517),paste('quote-cat',91,309))
  await assert.rejects(readCard(file,1,false,true))
  await render(label('duty'),...mail.slice(1),paste('retake7',208,517),paste('quote-cat',91,309))
  assert.equal(await readCard(file,1,false,true),'mail-cat')
})
