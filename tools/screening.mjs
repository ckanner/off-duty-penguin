// A private file:// screening room. No network calls, account, or simulator
// required. The only optional simulator link stays in the ignored output.
import { readFile, mkdir, writeFile, copyFile, stat, mkdtemp, rename, rm } from 'node:fs/promises'
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { strict as assert } from 'node:assert'
import sharp from 'sharp'
import { proof } from './screening-proof.mjs'
import { screeningTimes } from './season-metrics.mjs'

const kit=process.argv[2]==='--kit'
if(process.argv.length!==(kit?3:2))throw Error('Usage: node tools/screening.mjs [--kit]')
const stage=kit?await mkdtemp('out/season-kit-'):null
try{
  await render(kit?stage+'/acceptance/':'out/acceptance/')
  if(kit){
    execFileSync('python3',['-I','-B','tools/screening-kit.py',stage],{stdio:'inherit'})
    const target='out/接住我别接活-第一季审片.zip'
    await rename(stage+'/screening.zip',target)
    console.log(target)
  }
}finally{
  if(kit)await rm(stage,{recursive:true,force:true})
}

async function render(out){
  const assets=out+'images/'
  const template='design/screening/'
  const json=async p=>JSON.parse(await readFile(p,'utf8'))
  const hash=async p=>createHash('sha256').update(await readFile(p)).digest('hex')
  const html=await hash('out/play.html')
  const tests=await json('out/season/paths.json')
  assert.equal(tests.sha256,html,'Run npm run season for this player first')
  const report=tests.reports.find(r=>r.width===390&&r.height===761&&r.dpr===1)
  assert.ok(report)
  const local=kit?null:process.env.PENGUIN_PREVIEW
  if(local){
    const url=new URL(local)
    const scene=new URLSearchParams(url.hash.slice(1))
    assert.ok(url.protocol==='http:'&&url.hostname==='127.0.0.1'&&url.port&&!url.username&&!url.password
      &&url.pathname==='/'&&!url.search&&scene.get('cli')&&scene.get('scene')==='feed'
      &&Array.from(scene.keys()).join(',')==='cli,scene','Only the local Feed preview can be linked')
  }
  const prior=!kit&&(await stat('out/m42-acceptance/index.html').catch(()=>null))?.isFile()?'../m42-acceptance/index.html':null
  const parts={
    friday:['猫咪救场',456,[[0,'只接企鹅'],[13,'先抱猫，还是先抢稿'],[29,'公文包拿到公章'],[38,'屋顶多了个人'],[47,'再给周五让个座']]],
    monday:['周末排班',154,[[0,'包先一步'],[10,'谁回谁讲'],[21,'一张加班单'],[32,'值班人来信'],[37,'工牌的新主人']]],
    snore:['早会实况',748,[[0,'关了机也得回话'],[12,'终稿又长了一版'],[22,'最后一秒语音'],[39,'白总说的梦话'],[43,'这回换猫主持']]]
  }
  const movies=[]
  await mkdir(assets,{recursive:true,mode:0o700})
  const still=(k,n)=>'out/reels/'+k+'-stills/'+String(n).padStart(4,'0')+'.jpg'
  const crop=(p,name,box,width)=>sharp(p).extract(box).resize({width}).jpeg({quality:90,chromaSubsampling:'4:4:4'}).toFile(assets+name+'.jpg')
  for(const [key,[tag,n,part]] of Object.entries(parts)){
    const {source,title,duration,shots,fps,movie,stills}=await json('out/reels/'+key+'.json')
    assert.equal(source,html,'The reel belongs to another player')
    assert.equal(movie,await hash('out/reels/'+key+'.mp4'),'The movie differs from the screened edit')
    assert.ok(part.at(-1)[0]<duration&&shots.some(([frame])=>frame===n+2))
    assert.ok(stills,'Regenerate the edit with its frame digests')
    for(const i of [0,...shots.map(([frame])=>frame-2),fps*duration-1]){
      assert.equal(await hash(still(key,i)),stills[i],'Changed still in '+key+' at frame '+i)
    }
    const beats=shots.map(([t,,,name])=>[t/fps,name])
    movies.push({key,tag,part,title,duration,beats})
    const poster=still(key,n)
    await sharp(poster).resize(800).jpeg({quality:90,chromaSubsampling:'4:4:4'}).toFile(assets+key+'.jpg')
    await crop(poster,key+'-small',{left:166,top:652,width:748,height:612},500)
  }
  const times=[25,316,456,643,796,979,1144]
  for(const [i,n] of times.entries()){
    const box=i===0?{left:0,top:517,width:1080,height:791}:{left:70,top:555,width:940,height:688}
    await crop(still('friday',n),'scene'+(i+1),box,620)
  }
  const endings=['carpet','all','guest','lost','hired','duty']
  for(const id of [...endings,...[...endings,'catDuty'].map(k=>'mail-'+k)]){
    const orig='out/season/dpr1-'+id+'.png'
    assert.equal(await hash(orig),report.shots[id].sha256,'The photo has changed '+id)
    await crop(orig,id,{left:0,top:100,width:390,height:475},390)
  }
  await sharp('design/raw/characters.png').extract({left:642,top:18,width:576,height:557})
    .resize(136).webp({quality:94}).toFile(assets+'kun.webp')
  await copyFile('design/season/star.ttf',assets+'star.ttf')
  await copyFile('design/fonts/heading-OFL.txt',assets+'OFL.txt')
  for(const file of ['screen.css','screen.js'])await copyFile(template+file,out+file)
  const frames=kit?null:await proof(process.env.PENGUIN_CAPTURE)
  const measures=await screeningTimes(html,frames?.sha256)
  const payload=JSON.stringify({movies,prior,local,measures,proof:frames}).replaceAll('<','\\u003c')
  const contents=await readFile(template+'index.html','utf8')
  assert.equal(contents.split('/*SCREENING*/null').length,2)
  await writeFile(out+'index.html',contents.replace('/*SCREENING*/null',()=>payload),{mode:0o600})
  if(!kit)console.log(out+'index.html',movies.length,'reels',measures?'measured':'no measurements',local?'with simulator link':'offline')
}
