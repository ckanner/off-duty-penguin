// Measure the actual visible label and enabled control in the CLI's unedited PNGs.
// This reader never opens the simulator or talks to the game.
import { fileURLToPath } from 'node:url'
import { basename, join } from 'node:path'
import assert from 'node:assert/strict'
import sharp from 'sharp'

const markers=fileURLToPath(new URL('../qa/markers/',import.meta.url))
const first=['home','both','bag'], second=['sleep','voice']
const areas={first:[109,169,172,20],second:[109,169,172,20],
  bonus:[207,517,84,32],retry:[98,518,64,31],replay:[145,517,100,32]}
for(const key of [...first,...second]) areas[key]=[103,147,184,41]

const raw=image=>image.removeAlpha().toColourspace('srgb').raw().toBuffer()
const references=new Map()
async function difference(frame,key){
  const [x,y,w,h]=areas[key]
  if (!references.has(key)) references.set(key,await raw(sharp(join(markers,key+'.png'))))
  const pixels=references.get(key)
  assert.equal(pixels.length,w*h*3)
  let total=0
  for (let row=0;row<h;row++) for(let k=0;k<w*3;k++) {
    total+=Math.abs(pixels[row*w*3+k]-frame[((y+row)*390+x)*3+k])
  }
  return total/pixels.length
}

export async function readOutcome(file,dpr,id){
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
  for (const button of first.includes(key)?['retry','bonus']:second.includes(key)?['replay']:[]){
    assert.ok(await difference(frame,button)<12,basename(file)+' missing '+button)
  }
  return key
}

export async function readSequence(bundle, test, route){
  const results=[]
  for(const run of test.pixel_ratio_runs){
    const dpr=run.device_pixel_ratio, states=[]
    for(const [index,step] of run.steps.entries()){
      const prefix='dpr-'+dpr+'-action-'+String(index+1).padStart(2,'0')+'-'
      const files=run.evidence.map(p=>basename(p)).filter(name=>name.startsWith(prefix))
      assert.equal(files.length,1,'Missing or ambiguous '+prefix)
      assert.doesNotMatch(files[0],/failure/)
      states.push(await readOutcome(join(bundle,'actions-1',files[0]),dpr,step.id))
    }
    if(route==='opposite') assert.deepEqual(states,['bag','second','voice','first'])
    results.push({dpr,states})
  }
  return results
}

export function verifyOutcomes(routes){
  for(const dpr of [1,2]){
    const seen=new Set(routes.flat().filter(row=>row.dpr===dpr).flatMap(row=>row.states))
    for(const key of ['first',...first,'second',...second]){
      assert.ok(seen.has(key),'DPR '+dpr+' missing '+key+' in rendered evidence')
    }
  }
}
