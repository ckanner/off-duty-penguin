// Inspect the saved official screenshot strips. A shared "try again" button
// cannot distinguish the different floors, returns and ticket backs.
import sharp from 'sharp'
import assert from 'node:assert/strict'
import { basename,join } from 'node:path'

export const titles=['open','hint','a','b','aa','ab','ba','bb','one','eighteen',
  'hat','pilot','quilt','alarm','staff','guest','parcel','relative','secret']
const poses=['aa','ab','ba','bb','one','eighteen','tickets','single','end']
export const routes={
  four:['hint','a','aa','one','hat','staff','secret','aa','eighteen','quilt','secret','open'],
  alternates:['b','ba','b','bb','one','pilot','relative','secret','bb','eighteen','alarm','secret'],
  family:['a','ab','eighteen','quilt','guest','secret','open','b','ba','one','pilot','secret'],
  carry:['b','bb','b','ba','eighteen','alarm','parcel','secret','open','a','ab']
}
export const marker={
  open:'open',hint:'hint',a:'wear',b:'wear',aa:'floor',ab:'floor',ba:'floor',bb:'floor',
  one:'case',eighteen:'case',hat:'tickets',pilot:'tickets',quilt:'tickets',alarm:'tickets',
  staff:'single',guest:'single',parcel:'single',relative:'single',secret:'end'
}

function pixels(file,left,top,width,height,w=width,h=height) {
  return sharp(file).extract({left,top,width,height}).resize(w,h).removeAlpha().raw().toBuffer()
}
export function distance(a,b) {
  assert.equal(a.length,b.length)
  let sum=0
  for (let i=0;i<a.length;i++) sum+=Math.abs(a[i]-b[i])
  return sum/a.length
}
export function match(want,seen,labels,marks,limit,gap) {
  const ranking=marks.map((buf,i)=>({id:labels[i],diff:distance(seen,buf)})).sort((a,b)=>a.diff-b.diff)
  const [one,two]=ranking
  assert.equal(one.id,want,'Visually wrong frame, expected '+want)
  assert.ok(one.diff<limit && two.diff-one.diff>gap,'Ambiguous '+want+' '+JSON.stringify([one,two]))
  return Math.round(one.diff*10)/10
}

export async function inspectFrames(fixture,dir,result,route) {
  const expectations=routes[route]
  const text=await Promise.all(titles.map((_,i)=>pixels(fixture,0,i*82,326,82)))
  const characters=await Promise.all(poses.map((_,i)=>pixels(fixture,326,i*165,172,165)))
  const proof=[]
  for(const run of result.selftest.pixel_ratio_runs){
    const d=run.device_pixel_ratio
    assert.deepEqual(run.steps.length,expectations.length)
    const names=run.evidence.map(f=>basename(f))
    const locate=prefix=>{
      const hits=names.filter(f=>f.startsWith('dpr-'+d+'-'+prefix) && f.endsWith('.png'))
      assert.equal(hits.length,1,'Require a unique screenshot per step')
      return join(dir,hits[0])
    }
    const first=locate('feed-first-screen')
    const initial=await sharp(first).metadata()
    // CLI 1.3.4 saves the upload still at CSS size in both runs.
    // The uncropped evidence below stays at native pixel density.
    assert.equal(initial.width,390); assert.equal(initial.height,761)
    const header=await pixels(first,32,146,326,82)
    match('open',header,titles,text,9,6)
    for (const [index,id] of ['open',...expectations].entries()) {
      const file=locate(index?'action-'+String(index).padStart(2,'0')+'-':'feed-init-')
      const size=await sharp(file).metadata()
      assert.equal(size.width,1200*d); assert.equal(size.height,1000*d)
      const area=(x,y,w,h,tw,th)=>pixels(file,(405+x)*d,(54+y)*d,w*d,h*d,tw,th)
      const heading=await area(32,146,326,82,326,82)
      const record={dpr:d,index,id,header:match(id,heading,titles,text,9,6)}
      const role=poses.includes(id)?id:marker[id]
      if (poses.includes(role)) {
        const pose=await area(66,248,258,247,172,165)
        record.pose=match(role,pose,poses,characters,21,6)
        if (role==='tickets'||role==='single') {
          // The cord and voucher are above the actors. Check them separately
          // so a missing second ticket cannot hide in a good overall pose.
          const expected=await pixels(fixture,326+88,poses.indexOf(role)*165,78,64)
          const seen=await area(198,248,117,96,78,64)
          record.tickets=Math.round(distance(seen,expected)*10)/10
          assert.ok(record.tickets<9,'Missing red voucher')
        }
      }
      proof.push(record)
    }
  }
  return proof
}
