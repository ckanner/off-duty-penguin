// Measure the actual visible label and enabled control in the CLI's unedited PNGs.
// This reader never opens the simulator or talks to the game.
import { fileURLToPath } from 'node:url'
import { basename, join } from 'node:path'
import assert from 'node:assert/strict'
import sharp from 'sharp'
import {seasonNames} from './plans.mjs'
import {readCard,checkPath} from './season-inspect.mjs'

const markers=fileURLToPath(new URL('../qa/markers/',import.meta.url))
const first=['home','both','bag'], second=['sleep','voice']
const areas={first:[109,169,172,20],second:[109,169,172,20],
  aside:[125,347,140,45], 'aside-detail':[528,449,144,47],
  bonus:[207,517,84,32],retry:[98,518,64,31],chase:[207,517,84,32]}
for(const key of [...first,...second]) {
  areas[key]=[103,147,184,41]
  areas[key+'-line']=[84,190,222,20]
}
for (const key of first) areas['from-'+key]=[88,328,118,21]

const raw=image=>image.removeAlpha().toColourspace('srgb').raw().toBuffer()
const references=new Map()
async function difference(frame,key,width=390,[x,y,w,h]=areas[key]){
  if (!references.has(key)) references.set(key,await raw(sharp(join(markers,key+'.png'))))
  const pixels=references.get(key)
  assert.equal(pixels.length,w*h*3)
  let total=0
  for (let row=0;row<h;row++) for(let k=0;k<w*3;k++) {
    total+=Math.abs(pixels[row*w*3+k]-frame[((y+row)*width+x)*3+k])
  }
  return total/pixels.length
}

async function verifyAside(pixels,width,detail=false) {
  const key=detail?'aside-detail':'aside'
  assert.ok(await difference(pixels,key,width)<12,'Missing or changed opening dialogue')
}

export async function verifyOpening(file,scene) {
  // The full detail image includes the simulator chrome. Its 390 × 844
  // viewport places the instruction 17 CSS px lower than Feed.
  assert.ok(['detail','feed'].includes(scene))
  const detail=scene==='detail'
  const image=sharp(file)
  const {width,height,format}=await image.metadata()
  assert.deepEqual([format,width,height],detail?['png',1200,1000]:['png',390,761])
  const pixels=await raw(image)
  const area=detail?[514,240,172,20]:areas.first
  assert.ok(await difference(pixels,'first',width,area)<12,'Missing '+scene+' instruction')
  await verifyAside(pixels,width,detail)
}

export function verifyInventory(files, run) {
  const names=run.evidence.map(p=>basename(p))
  const prefix='dpr-'+run.device_pixel_ratio+'-feed-'
  assert.equal(names.filter(f=>f.startsWith(prefix+'init-')).length,1,'Missing Feed opening')
  assert.ok(names.includes(prefix+'first-screen.png'),'Missing Feed card')
  assert.equal(new Set(names).size,names.length)
  for (const name of names) assert.ok(Object.hasOwn(files,'actions-1/'+name),'Unbound '+name)
}

export async function verifyReply(frame,prior) {
  assert.ok(first.includes(prior),'No preceding first catch')
  const scores=[]
  for (const key of first) scores.push([key,await difference(frame,'from-'+key)])
  scores.sort((a,b)=>a[1]-b[1])
  const [[seen,delta]]=scores
  assert.ok(seen===prior && delta<12 && scores[1][1]-delta>12,
    'Wrong or absent reply to '+prior+' '+JSON.stringify(scores))
}

export async function readOutcome(file,dpr,step,prior){
  const id=step.replace(/-\d+$/,'')
  const src=sharp(file)
  const {width,height}=await src.metadata()
  assert.deepEqual([width,height],[1200*dpr,1000*dpr],'Recalibrate for this CLI viewport')
  const frame=await raw(src.extract({left:405*dpr,top:54*dpr,width:390*dpr,height:761*dpr})
    .resize(390,761,{fit:'fill'}))
  const expected=id==='bonus'?['second']:id==='replay'||id.startsWith('again')?['first']:
    id==='cover'?second:first
  const scores=[]
  for(const key of expected) scores.push([key,await difference(frame,key)])
  scores.sort((a,b)=>a[1]-b[1])
  const [[key,delta]]=scores
  assert.ok(delta<12 && (!scores[1]||scores[1][1]-delta>12),basename(file)+' cannot identify '+id+' '+JSON.stringify(scores))
  if (key==='first') await verifyAside(frame,390)
  if (key==='second') await verifyReply(frame,prior)
  if (first.includes(key)||second.includes(key)) {
    assert.ok(await difference(frame,key+'-line')<12,basename(file)+' missing subtitle for '+key)
  }
  for (const button of first.includes(key)?['retry','bonus']:second.includes(key)?['retry','chase']:[]){
    assert.ok(await difference(frame,button)<12,basename(file)+' missing '+button)
  }
  return key
}

export async function readSequence(bundle, test, route){
  const results=[]
  for(const run of test.pixel_ratio_runs){
    const dpr=run.device_pixel_ratio, states=[]
    const serial=seasonNames.includes(route)
    let auto=false
    await verifyOpening(join(bundle,'actions-1','dpr-'+dpr+'-feed-first-screen.png'),'feed')
    for(const [index,step] of run.steps.entries()){
      const prefix='dpr-'+dpr+'-action-'+String(index+1).padStart(2,'0')+'-'
      const files=run.evidence.map(p=>basename(p)).filter(name=>name.startsWith(prefix))
      assert.equal(files.length,1,'Missing or ambiguous '+prefix)
      assert.doesNotMatch(files[0],/failure/)
      const file=join(bundle,'actions-1',files[0])
      if(step.id==='pace')auto=true
      if(serial && index>=3 && step.id!=='restart'){
        states.push(await readCard(file,dpr,auto,step.id==='letter'))
      } else {
        states.push(await readOutcome(file,dpr,step.id==='restart'?'replay':step.id,states.at(-1)))
      }
    }
    if(route==='opposite') assert.deepEqual(states,['bag','second','voice','first'])
    if(serial)checkPath(route,states)
    results.push({dpr,states,route})
  }
  return results
}

export function verifyOutcomes(routes){
  const missing=[]
  for(const dpr of [1,2]){
    const rows=routes.flat().filter(row=>row.dpr===dpr)
    const seen=new Set(rows.flatMap(row=>row.states))
    for(const key of ['first',...first,'second',...second]){
      if (!seen.has(key)) missing.push('DPR '+dpr+' missing '+key+' in rendered evidence')
    }
    // A route must start and end inside one actual capture. A pair of
    // unrelated sessions cannot jointly demonstrate a previous response.
    const pairs = new Set()
    for (const {states} of rows) {
      for (const [i,state] of states.entries()) {
        if (state!=='second') continue
        assert.ok(first.includes(states[i-1]) && second.includes(states[i+1]) && states[i+2]==='first',
          'DPR '+dpr+' incomplete path through the second act')
        pairs.add(states[i-1]+' -> '+states[i+1])
      }
    }
    for (const a of first) for (const b of second) {
      if (!pairs.has(a+' -> '+b)) missing.push('DPR '+dpr+' missing full path '+a+' -> '+b)
    }
  }
  if (missing.length) throw Object.assign(new Error(missing.join('\n')), {code:'MISSING_PAIR'})
}
