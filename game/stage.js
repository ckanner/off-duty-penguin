import { rolling, switchBox } from './pace.js'
import { target } from './layout.js'
import { beat, approach } from './acting.js'
import { choices, resting, timed, presenter, finales } from './serial.js'
import { performShot } from './performance.js'

const clocks=['21:30','22:18','06:59','07:00','07:01','18:20']
const releases={tea:904,red:913,paw:846,file:868,hush:860,ring:886,play:1215,tuck:904,
  work:840,leave:803,rescue:1388,carpet:1060,all:1180,guest:1174,lost:1470,duty:1110,hired:1280}

export function title(s) {
  const cat=presenter(s.history)==='friday'
  switch (s.chapter) {
    case 2: return 'teaAim'
    case 3: return 'fileAim'
    case 4: return 'clockAim'
    case 5: return cat?'catHost':'kunHost'
    case 6: return s.history[5]==='tuck'?'signBag':'signBoss'
    case 7: return s.history[6]==='work'?(cat?'workCat':'workKun'):'sitAim'
  }
}

export function seriesHit(view,s,point) {
  const active=target(view,{aiming:true},false,point)
  if (!active) return null
  if (s.chapter<7) {
    const r=switchBox(view)
    if (point.x>=r.left && point.x<=r.right && point.y>=r.top && point.y<=r.bottom) return 'pace'
  }
  if (s.aiming && timed(s.chapter)) return active
  if (!s.aiming && !resting(s)) return null
  const hit=target(view,{act:1},true,point)
  return hit==='again'?'left':hit==='bonus'?'right':null
}

export function makeStage(c,pen) {
  const {rounded,sign,oval,star}=pen

  function paper(x,y,w,h,r,fill) {
    rounded(x-w/2,y-h/2+5,w,h,r,'rgba(20,21,28,.33)')
    rounded(x-w/2,y-h/2,w,h,r,fill)
  }

  // Hand-drawn paw, docket, red unread counter and warmth of the little lamps.
  function pad(x,y,size,angle=-.18,ink='#c54d3f') {
    if (size<1) return
    c.save()
    c.translate(x,y);c.rotate(angle);c.scale(size,size)
    oval(0,.13,.32,.23,ink)
    oval(-.13,.18,.21,.21,ink)
    oval(.13,.18,.21,.21,ink)
    for(const k of [-1.5,-.5,.5,1.5]) oval(k*.237,Math.abs(k)*.16-.43,.112,.139,ink)
    c.restore()
  }
  function red(x,y,r) {
    if (r<.5) return
    oval(x,y+4,r+2,r+2,'#852d26')
    oval(x,y,r+2,r+2,'#ffb984')
    oval(x,y,r,r,'#f14231')
    oval(x-r*.3,y-r*.61,r*.25,r*.126,'#ff9170')
    c.save();c.translate(x,y);c.scale(r/46,r/46)
    rounded(-3,-21,9,46,4,'#fff9e1')
    c.rotate(-.6);rounded(-5,-19,21,8,4,'#fff9e1')
    c.restore()
  }
  function badge(key,x,y,w=101,h=46,angle=0,fill='#fff0c4') {
    if (w<3 || h<3) return
    c.save()
    c.translate(x,y);if(angle)c.rotate(angle)
    paper(0,0,w,h,Math.min(13,h*.3,w*.24),fill)
    sign(key,0,0,w*.9,h*.97)
    c.restore()
  }
  function pass(x,y,k='主持',f=1,angle=0) {
    if (f<.04) return
    c.save();c.translate(x,y);c.rotate(angle);c.scale(f,f)
    c.strokeStyle='#195456';c.lineWidth=7
    c.beginPath();c.moveTo(-35,-51);c.lineTo(0,-19);c.lineTo(35,-51);c.stroke()
    paper(0,0,96,54,12,'#c67625')
    rounded(-46,-25,92,49,10,'#ffedb6')
    rounded(-12,-32,24,12,4,'#f0ab40')
    sign(k,0,0,83,50)
    c.restore()
  }
  function sparks(x,y,t,at,extent=105) {
    const f=beat(t,at,440)
    if (!f) return
    const d=extent*(.28+.72*(t-at)/440)
    for(let i=0;i<7;i++) {
      const a=.28+i*6.28/7
      star(x+d*Math.cos(a),y+.66*d*Math.sin(a),(12+5*(i%2))*f,i%2?'#fff9d7':'#ffc353')
    }
  }
  function track(x,y,w,active,accent='#ffdc86') {
    oval(x,y,w/2,12,'rgba(17,24,40,.34)')
    for(const i of [-1,1]) rounded(x+i*(w/2-14)-11,y-3,22,6,3,active?accent:'#fcf2dd')
    if(active)oval(x,y,7,7,accent)
  }
  function ribbon(s) {
    const n=s.chapter,k=s.result,t=s.age
    const end=finales.includes(k) && t>=releases[k]
    const key=end?(k==='lost'?'隐藏结局':'第一季完'):'0'+n+' / 07   ·   '+clocks[n-2]
    const mid=n===7?360:273
    const w=end?166:n===7?266:228
    rounded(mid-w/2,505,w,46,23,end?'#7b3a26':'rgba(7,36,47,.89)')
    sign(key,mid,528,w-18,51)
    if(end)for(const d of [-1,1])star(360+d*(w/2+19),532,10+9*beat(t,releases[k],490))
  }
  const props={c,...pen,paper,pad,red,badge,pass,sparks,track}
  function paceSwitch(view,active,down) {
    const r=switchBox(view),w=r.right-r.left
    const y=(r.top+r.bottom)/2+(down?3:0)
    const x=(r.left+r.right)/2
    c.save();c.translate(x,y);c.scale(w/144,w/144)
    rounded(-72,-28,144,56,28,active?'#77bfa3':'#56757c')
    rounded(-70,-26,140,52,26,active?'#195948':'#123846')
    sign('连播',-26,0,68,52)
    rounded(10,-14,47,28,14,active?'#ffaf50':'#66868d')
    oval(active?43:24,0,10,10,'#fff7df')
    c.restore()
  }
  return function draw(view,s,pressed,speed) {
    const {scale,origin}=view.pose
    const n=s.chapter,t=s.aiming?-1:s.age
    const scene=n===7?'roof':n>=5?'office':'room'
    const zoom=(n<5 ? .52 : .03)+.09*approach(t,33,942)
    pen.room(view,zoom,origin,scale,scene)
    c.save()
    c.translate(view.stage.x-360*scale,origin)
    c.scale(scale,scale)
    performShot(props,s,pressed)
    ribbon(s)
    c.restore()

    if(n<7)paceSwitch(view,speed.enabled(),pressed==='pace')
    const at=releases[s.result] || 0
    const cut=t>=at
    const a=s.aiming ? 1 : cut ? approach(t,at,195) : 1-approach(t,50,245)
    const b=view.heading
    if(a>0) {
      c.save();c.globalAlpha=a
      sign(cut?s.result:title(s),b.x,b.y+(1-a)*(cut?11:-7),b.width,126)
      c.restore()
    }

    const labels=choices(s)
    if (labels.length) {
      pen.button(view.first[0],pressed==='left',labels[0])
      pen.button(view.first[1],pressed==='right',labels[1])
      if (rolling(s,speed.enabled())) pen.meter(view.first[1],speed.remaining(),pressed==='right')
    }
  }
}
