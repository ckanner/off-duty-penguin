import { paper } from './paper.js'

export const tau = 2*Math.PI
export const u = (n,a,b) => Math.max(0,Math.min(1,(n-a)/(b-a)))
export const out = n => 1-(1-n)**3
export const ease = n => n*n*(3-2*n)
export const blend = (x,y,n) => x+(y-x)*n
export const arc = n => 4*n*(1-n)

// A sheet's density is independent of both CSS layout and the canvas backing.
export function painter(c,images,cuts) {
  const flat=paper(c,box,oval,ray)
  const gradients=new Map()
  function group(x,y,r,paint) {
    c.save()
    c.translate(x,y)
    if (r) c.rotate(r)
    paint()
    c.restore()
  }
  function fade(value,paint) {
    if (value<=0) return
    c.save()
    c.globalAlpha*=Math.min(value,1)
    paint()
    c.restore()
  }
  function part(id,x,y,w,r=0) {
    const [sheet,l,t,sw,sh]=cuts[id], h=w*sh/sw
    if (!images[sheet]) return group(x,y,r,()=>flat.object(id,w,h))
    if (!r) c.drawImage(images[sheet],l,t,sw,sh,x-w/2,y-h/2,w,h)
    else group(x,y,r,()=>c.drawImage(images[sheet],l,t,sw,sh,-w/2,-h/2,w,h))
  }
  function word(id,x,y,size,max,r=0) {
    const cut=cuts[id]
    if (!images[cut[0]]) return group(x,y,r,()=>flat.text(id,size,max))
    part(id,x,y,Math.min(max,size*cut[3]/cut[5]),r)
  }
  function stand(id,x,y,w,r=0) {
    const cut=cuts[id]
    part(id,x,y-w*cut[4]/cut[3]/2,w,r)
  }
  function oval(x,y,rx,ry,ink) {
    c.save(); c.translate(x,y); c.scale(rx,ry)
    c.beginPath(); c.arc(0,0,1,0,tau)
    c.fillStyle=ink; c.fill()
    c.restore()
  }
  function glow(x,y,r,ink) {
    if (images.cast) fade(parseInt(ink.slice(-2),16)/255,()=>part('halo',x,y,2*r))
  }
  function gradient(y,h,a,b) {
    const key=[y,h,a,b].join('/')
    if (gradients.has(key)) return gradients.get(key)
    const g=c.createLinearGradient(0,y-h/2,0,y+h/2)
    g.addColorStop(0,a); g.addColorStop(1,b)
    gradients.set(key,g)
    return g
  }
  function box(x,y,w,h,r,ink) {
    r=Math.min(w/2,h/2,r)
    const l=x-w/2, t=y-h/2, a=x+w/2, b=y+h/2
    c.beginPath(); c.moveTo(l+r,t); c.lineTo(a-r,t)
    c.quadraticCurveTo(a,t,a,t+r); c.lineTo(a,b-r)
    c.quadraticCurveTo(a,b,a-r,b); c.lineTo(l+r,b)
    c.quadraticCurveTo(l,b,l,b-r); c.lineTo(l,t+r)
    c.quadraticCurveTo(l,t,l+r,t)
    c.fillStyle=ink; c.fill()
  }
  function ray(x,y,X,Y,width,ink) {
    c.beginPath(); c.lineCap='round'; c.moveTo(x,y); c.lineTo(X,Y)
    c.strokeStyle=ink; c.lineWidth=width; c.stroke()
  }
  function glint(x,y,r) {
    if (r<.5) return
    glow(x,y,r*1.7,'#ffb333ad')
    c.fillStyle='#fff8d2'; c.beginPath(); c.moveTo(x,y-r)
    for (const [dx,dy] of [[r*.78,0],[0,r],[-r*.78,0],[0,-r]]) {
      c.quadraticCurveTo(x,y,x+dx,y+dy)
    }
    c.fill()
  }
  function shadow(x,y,r,amount=1) {
    fade(amount,()=>{
      oval(x,y,r,15,'#34161150')
      oval(x,y,r*.72,9,'#250e08a6')
    })
  }
  function tag(label,x,y,w,rad=0,color='#ffdea4') {
    group(x,y,rad,()=>{
      box(0,5,w,57,13,'#1e1511a6')
      box(0,0,w,55,11,'#ffedc7')
      box(0,0,w-3,52,10,color)
      word(label,0,0,34,w-14)
    })
  }
  function badge(label,x,y,w,r=0,corner=false) {
    group(x,y,r,()=>{
      part('pass',0,0,w)
      word(label,0,.079*w,w*.236,w*.77)
      if (corner) {
        const a=w*.36,b=w*.30
        c.beginPath(); c.moveTo(a,b-w*.16); c.lineTo(a,b); c.lineTo(a-w*.16,b)
        c.fillStyle='#b8813b'; c.fill()
        c.beginPath(); c.moveTo(a,b-w*.16); c.lineTo(a-w*.16,b-w*.16); c.lineTo(a-w*.16,b)
        c.fillStyle='#ffeea2'; c.fill()
      }
    })
  }
  function ticket(x,y,w,r,label='餐券') {
    group(x,y,r,()=>{
      part('ticket',0,0,w)
      word(label,-w*.02,0,w*.218,w*.665)
    })
  }
  function knot(x,y,k) {
    group(x,y,-.29,()=>{
      c.scale(k,k)
      for (const [weight,ink] of [[10,'#95200c'],[6,'#f15033']]) {
        c.strokeStyle=ink; c.lineWidth=weight; c.lineCap='round'
        c.beginPath()
        c.moveTo(-13,30); c.quadraticCurveTo(-10,10,0,0)
        c.bezierCurveTo(44,-56,45,20,0,0)
        c.bezierCurveTo(-36,-35,-43,17,0,0)
        c.quadraticCurveTo(4,16,24,24); c.stroke()
      }
      oval(0,0,10,9,'#ce3619'); oval(-1,-3,6,3,'#ff9970')
    })
  }
  return {c,images,cuts,flat,group,fade,part,stand,word,oval,glow,gradient,box,ray,glint,shadow,tag,badge,ticket,knot}
}
