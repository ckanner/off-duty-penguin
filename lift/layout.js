import { options, readyToChoose, front } from './story.js'

const clamp = (n,a,b) => Math.max(a,Math.min(n,b))
const valid = r => r && [r.left,r.top,r.right,r.bottom].every(Number.isFinite)
  && r.left < r.right && r.top < r.bottom
const inside = (r,x,y) => x>=r.left && x<=r.right && y>=r.top && y<=r.bottom
const rect = (x,y,w,h) => ({x,y,w,h,left:x-w/2,right:x+w/2,top:y-h/2,bottom:y+h/2})

// Retain the optical axis when the platform's side rail is asymmetric.
// Only a covered axis (e.g. a cutout) can move a row off centre.
function strip(view, top, bottom, ideal, min) {
  const {safe,blocks,cx} = view
  let gaps = [[safe.left,safe.right]]
  for (const block of blocks) {
    if (block.top>bottom || block.bottom<top) continue
    const next=[]
    for (const [a,b] of gaps) {
      if (a<block.left) next.push([a,Math.min(b,block.left-1)])
      if (b>block.right) next.push([Math.max(a,block.right+1),b])
    }
    gaps=next
  }
  const middle=gaps.find(([a,b])=>a<=cx && cx<=b)
  const [left,right]=middle || gaps.sort(([a,b],[c,d])=>(d-c)-(b-a))[0] || [cx,cx]
  const span=Math.min(ideal, middle ? 2*Math.min(cx-left,right-cx) : right-left)
  const x=middle ? cx : clamp(cx,left+span/2,right-span/2)
  if (span<min || bottom<=top || top<safe.top || bottom>safe.bottom) view.collided=true
  return rect(x,(top+bottom)/2,Math.max(1,span),Math.max(1,bottom-top))
}

export function dimensions(width,height,ratio,snapshot) {
  const parts=[width,height,ratio]
  // Never stringify a native proxy or read undocumented properties.
  const add = r => { if (r) parts.push(r.left,r.top,r.right,r.bottom); else parts.push('-') }
  add(snapshot?.safeArea)
  for (const r of snapshot?.avoidAreas || []) add(r)
  return parts.join('/')
}

export function layout(width,height,snapshot) {
  const unit=Math.min(width/720,height/1260)
  const w=width/unit,h=height/unit,cx=w/2
  function scale(r) {
    return {left:clamp(r.left/unit,0,w),right:clamp(r.right/unit,0,w),
      top:clamp(r.top/unit,0,h),bottom:clamp(r.bottom/unit,0,h)}
  }
  const area=valid(snapshot?.safeArea) && scale(snapshot.safeArea)
  const safe=valid(area) ? area : {left:w*.2,right:w*.8,top:h*.15,bottom:h*.75}
  const blocks=(snapshot?.avoidAreas || []).filter(valid).map(scale).filter(valid)
  const v={unit,w,h,cx,safe,blocks,collided:false}
  const end=Math.min(safe.bottom-6,h*.83)
  const top=Math.max(safe.top+4,Math.min(h*.157,end-900))
  const span=end-top
  const tail=clamp(span*.136,94,136)
  const button=clamp(span*.104,90,106)
  const rail=end-tail-button
  v.head=strip(v,top,top+clamp(span*.213,126,219),644,294)
  v.actors=strip(v,v.head.bottom+5,rail-14,608,280)
  v.row=strip(v,rail,rail+button,510,194)
  v.tail=strip(v,rail+button+6,end,618,312)
  const gap=clamp(v.row.w*.055,15,30)
  const bw=(v.row.w-gap)/2
  v.buttons=[-1,1].map(sign=>rect(v.row.x+sign*(bw+gap)/2,v.row.y,bw,button))
  const a=v.actors
  v.scale=Math.min(1.1,a.w/544,a.h/504)
  const k=v.scale
  v.ground=a.bottom-Math.max(0,a.h-574*k)*.28
  v.depth=(v.ground-a.top)/k
  v.badgeY=-.5*(v.depth+291)
  function target(x,y,width,height) {
    const w=Math.max(88,width*k),h=Math.max(88,height*k)
    return rect(clamp(a.x+x*k,a.left+w/2,a.right-w/2),
      clamp(v.ground+y*k,a.top+h/2,a.bottom-h/2),w,h)
  }
  v.left=target(-134,-144,263,294)
  v.right=target(134,-128,252,262)
  v.pin=target(0,v.badgeY,206,182)
  v.fold=target(0,v.badgeY,256,104)
  v.badges=[target(-134,-76,166,148),target(134,-113,166,148)]
  v.undo=rect(v.tail.x,v.tail.y,Math.min(v.tail.w,244),88)
  v.single=rect(v.row.x,v.row.y,Math.min(v.row.w,326),button)
  v.level=target(-188,-v.depth+80,142,111)
  v.vouchers=[-1,1].map(sign=>target(sign*122,v.badgeY,226,144))
  if (v.vouchers[0].right>=v.vouchers[1].left) v.collided=true
  if (v.pin.bottom>=v.left.top || v.left.right>=v.right.left) v.collided=true
  return v
}

export function hit(v,s,{x,y}) {
  if (v.collided || !readyToChoose(s) || !inside(v.safe,x,y) ||
      v.blocks.some(r=>inside(r,x,y))) return null
  const choices=options(s.path)
  if (choices.length===1) {
    if (inside(v.single,x,y)) return choices[0]
  } else {
    const button=v.buttons.findIndex(r=>inside(r,x,y))
    if (button>=0) return choices[button]
  }
  if (!s.path) {
    if (inside(v.pin,x,y)) return 'hint'
    if (inside(v.left,x,y)) return 'kun'
    if (inside(v.right,x,y)) return 'bag'
  } else if (s.path.length===1) {
    const issued=v.badges[s.path==='b'?1:0]
    if (inside(issued,x,y) || inside(v.fold,x,y)) return 'turn'
  } else if (s.path.length===2) {
    if (inside(v.undo,x,y)) return 'undo'
    if (inside(v.level,x,y)) return 'cancel'
  } else if (s.path.length===4 || front(s.path)) {
    if (inside(v.vouchers[1],x,y)) return 'red'
    if (s.path.length===4 && inside(v.vouchers[0],x,y)) return 'mine'
  }
  return null
}
