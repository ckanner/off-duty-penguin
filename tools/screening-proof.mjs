// Index only verified local screenshots. Keep CLI logs, raw reports,
// absolute paths and host metadata out of the gallery.
import { readFile, realpath } from 'node:fs/promises'
import { basename, dirname, join } from 'node:path'
import { execFileSync } from 'node:child_process'
import assert from 'node:assert/strict'
import { sessions, seasonNames } from './plans.mjs'

const read=async path=>JSON.parse(await readFile(path,'utf8'))
const names={
  continuous:'连播与隐藏片尾',rescue:'猫爪翻案',overtime:'第十九版 · 闹钟进包',duty:'小困值班再从头追',
  hired:'派包去，再改结局',rest:'全员散会后重盖',carpet:'给猫让座再从头追',guest:'白总来还被子',
  postcard:'白总来信',dispatch:'小困来信',hush:'闹钟也睡了',
  feed:'第一次落座',opposite:'只接到工作',timing:'沙发经过中点',sides:'开场换边',quilt:'前情与棉被',message:'前情与语音'
}

export async function proof(path) {
  if(!path)return null
  const root=await realpath(path)
  assert.equal(dirname(root),await realpath('out/official'))
  assert.match(basename(root),/^[0-9a-f]{10}-[a-zA-Z0-9_-]+$/)
  execFileSync(process.execPath,['tools/preview.mjs','--check',root],{stdio:'inherit'})
  const {sha256}=await read(join(root,'candidate.json'))
  const base='../official/'+basename(root)+'/'
  const list=[],references=new Set()
  let count=0,extra=0
  for(const {name,folder,path:actions} of await sessions(root)){
    assert.ok(Object.hasOwn(names,name))
    const key=folder||'base',dest=join(root,'comparison',key)
    const check=await read(dest+'-verdict.json')
    const survey=await read(dest+'-review.json')
    const {steps}=await read(actions)
    const labels=['本次首屏',...steps.map(s=>s.name)]
    const bundle=await read(join(root,folder,'evidence','capture.json'))
    assert.ok(check.ok&&check.sha256===sha256&&survey.sha256===sha256)
    assert.equal(check.required_assertions.length,labels.length*2)
    const frames=labels.map((label,i)=>{
      const phase=i===0?'feed-init':'action-'+String(i).padStart(2,'0')
      assert.ok(typeof label==='string'&&label.length>0)
      const images=[1,2].map(d=>{
        const prefix=key+'-dpr'+d+'-'+phase+'-'
        const shots=survey.comparisons.filter(r=>r.state.startsWith(prefix))
        assert.equal(shots.length,1)
        const {state,candidate,original,result}=shots[0]
        assert.ok(check.required_assertions.includes(state)&&result==='passed')
        assert.ok(Object.hasOwn(bundle.files,candidate))
        assert.ok(candidate.startsWith('actions-1/dpr-'+d+'-'+phase+'-'))
        assert.match(candidate,/^actions-1\/[a-z0-9-]+\.png$/)
        assert.match(original,/^reference\/[A-Za-z0-9-]+\.png$/)
        references.add(join(root,'comparison',original))
        return [base+(folder?folder+'/':'')+'evidence/'+candidate,base+'comparison/'+original]
      })
      return {label,images}
    })
    count+=steps.length*2
    list.push({label:names[name]+(key.startsWith('sample-')?' · 补测 '+(++extra):''),frames,story:seasonNames.includes(name)})
  }
  await Promise.all([...references].map(async f=>assert.equal(await realpath(f),f)))
  list.sort((a,b)=>Number(b.story)-Number(a.story))
  const screen=(await read(join(root,'direct-result.json'))).selftest.evidence.map(p=>basename(p))
  assert.equal(screen.length,1)
  assert.match(screen[0],/^dpr-1-detail-init-\d+\.png$/)
  return {list,count,sha256,detail:base+'direct/'+screen[0]}
}
