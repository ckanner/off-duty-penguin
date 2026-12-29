// Independent audit of the season. Inputs are CLI screenshots only.
import {fileURLToPath} from 'node:url'
import {basename,join} from 'node:path'
import assert from 'node:assert/strict'
import sharp from 'sharp'
import {cards} from '../design/season/lines.mjs'

const root=fileURLToPath(new URL('../qa/season/',import.meta.url))
const ids=Object.keys(cards)
const images=new Map()
const rgb=img=>img.removeAlpha().toColourspace('srgb').raw().toBuffer()
async function score(frame,x,y,w,h,id,start=0,end=h){
  if(!images.has(id))images.set(id,await rgb(sharp(join(root,id+'.png'))))
  const ref=images.get(id)
  assert.equal(ref.length,w*h*3)
  let sum=0
  for(let j=start;j<end;j++)for(let i=0;i<w*3;i++)sum+=Math.abs(frame[(y+j)*390*3+x*3+i]-ref[j*w*3+i])
  return sum/((end-start)*w*3)
}

const left={paw:'again',file:'again',hush:'alarm-again',ring:'alarm-again',tuck:'again',play:'again',
  sitAim:'cat-seat',workCat:'stay',workKun:'stay',tea:'fast',red:'fast',fileAim:'draft',catHost:'play',kunHost:'play',work:'redo',leave:'redo',rescue:'redo'}
const right={tea:'night',red:'night',fileAim:'hug',paw:'go',file:'go',ring:'attend',hush:'attend',
  catHost:'tuck',kunHost:'tuck',tuck:'apply',play:'apply',leave:'top',work:'top',rescue:'top',
  sitAim:'share',workKun:'pass',workCat:'pass'}
for(const name of ['all','guest','hired','lost','carpet','duty']){
  left[name]='restart'
  right[name]='end'
}

export async function readCard(file,dpr,enabled,letter=false) {
  const src=sharp(file),info=await src.metadata()
  assert.deepEqual([info.width,info.height],[1200*dpr,1000*dpr])
  const frame=await rgb(src.extract({left:405*dpr,top:54*dpr,width:390*dpr,height:761*dpr}).resize(390,761,{fit:'fill'}))
  const ranked=await Promise.all(ids.map(async key=>[key,await score(frame,100,129,190,63,'title-'+key.toLowerCase(),0,39)]))
  ranked.sort((a,b)=>a[1]-b[1])
  const [[k,delta],[second,next]]=ranked
  assert.ok(delta<14 && next-delta>12,basename(file)+' unreliable title '+JSON.stringify({k,delta,second,next}))
  assert.ok(await score(frame,100,129,190,63,'title-'+k.toLowerCase(),39,63)<12,'Missing subtitle on '+k)
  if(letter){
    assert.ok(k==='duty'||k==='all')
    assert.ok(await score(frame,158,243,87,27,'post')<11,'No Monday letter')
    assert.ok(await score(frame,89,517,82,32,'close')<12,'Missing return control')
    const options=k==='all'?['retake2','retake7']:['retake7','retake2']
    const desired=await score(frame,208,517,85,32,options[0])
    const other=await score(frame,208,517,85,32,options[1])
    assert.ok(desired<10 && desired+.6<other,'Incorrect retake '+JSON.stringify({desired,other}))
    const candidates=await Promise.all(['all','duty','cat'].map(async sender=>
      [sender,await score(frame,91,309,207,65,'quote-'+sender)]))
    candidates.sort((a,b)=>a[1]-b[1])
    assert.ok(candidates[0][1]<10 && candidates[1][1]-candidates[0][1]>12,'Ambiguous note '+JSON.stringify(candidates))
    const who=candidates[0][0]
    assert.equal(who==='all',k==='all')
    return 'mail-'+who
  }
  if(right[k]==='end')assert.ok(await score(frame,192,224,90,33,'letter')<11,'Missing letter on '+k)
  if(left[k])assert.ok(await score(frame,89,517,82,32,left[k])<12,'Missing left control on '+k)
  if(right[k])assert.ok(await score(frame,208,517,85,32,right[k])<12,'Missing right control on '+k)
  if(!['all','guest','hired','lost','carpet','duty','sitAim','workKun','workCat'].includes(k)) {
    const yes=await score(frame,232,229,68,23,enabled?'on':'off')
    const no=await score(frame,232,229,68,23,enabled?'off':'on')
    assert.ok(yes<9 && yes+6<no,basename(file)+' switch '+k+' '+JSON.stringify({enabled,yes,no}))
  }
  return k
}

// A route name never substitutes for an observed title. In a given
// performance only the person who actually answered may host the meeting.
export function checkPath(name,states) {
  assert.equal(states.length,12)
  const [seat,second,bed,setup,reply]=states
  assert.ok(['home','bag','both'].includes(seat))
  assert.equal(second,'second')
  assert.ok(['voice','sleep'].includes(bed))
  assert.equal(setup,'teaAim')
  assert.ok(['tea','red'].includes(reply))
  const host=reply==='tea'?'catHost':'kunHost'
  const duty=reply==='tea'?'workCat':'workKun'
  const paths={
    continuous:[reply,'fileAim','clockAim',host,'signBag','sitAim','lost'],
    rescue:['fileAim','paw','paw','clockAim',host,'signBag','rescue'],
    overtime:['fileAim','file','clockAim','ring',host,'play','signBoss'],
    duty:[host,'tuck','signBag','work',duty,'duty','first'],
    hired:[host,'tuck','signBag','work',duty,'hired','signBag'],
    rest:[host,'play','signBoss','leave','sitAim','all','signBoss'],
    carpet:[host,'play','signBoss','leave','sitAim','carpet','first'],
    guest:[host,'tuck','signBag','leave','sitAim','guest','signBag'],
    hush:['fileAim','paw','clockAim','hush',host,'tuck','signBag'],
    postcard:[host,'play','signBoss','leave','sitAim','all','mail-all'],
    dispatch:[host,'tuck','signBag','work',duty,'duty',reply==='tea'?'mail-cat':'mail-duty']
  }
  if(name==='continuous')assert.equal(reply,'tea','Hidden ending requires the drink')
  assert.deepEqual(states.slice(5),paths[name],'Wrong screen order for '+name+' · '+states.join('/'))
}

export function checkSeason(routes,tripNames) {
  for(const dpr of [1,2]){
    const rows=routes.flat().filter(row=>row.dpr===dpr)
    assert.deepEqual(rows.map(row=>row.route).sort(),[...tripNames].sort())
    for(const row of rows)checkPath(row.route,row.states)
    const frames=new Set(rows.flatMap(r=>r.states))
    for(const key of ['catHost','kunHost','paw','file','rescue','work','leave','hush','ring','mail-all','all','hired','carpet','guest','duty','lost']){
      assert.ok(frames.has(key),'Unseen '+key+' DPR '+dpr)
    }
  }
}
