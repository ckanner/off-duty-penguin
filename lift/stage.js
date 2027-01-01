import { frames, caption, help, rows, controls, stamp, trace, openAt } from './story.js'
import { u, ease, out, arc, blend } from './paint.js'
import { actors } from './actors.js'

// Split the doors at the lintel and the threshold. On short devices it is
// the plain middle panel that shrinks. Never squeeze characters or lettering.
export function lobby(p,v) {
  const {c,images,gradient}=p
  const {w,h,head,ground}=v
  const lintel=Math.min(head.top-5,ground*.39)
  const floor=ground-36*v.scale
  if (!images.lobby) return p.flat.doors(w,h,lintel,floor)
  const width=Math.max(w,720)
  const crown=width*218/506
  const tail=width*312/506
  const x=(w-width)/2
  c.fillStyle='#09191c'; c.fillRect(0,0,w,h)
  c.drawImage(images.lobby,0,0,506,218,x,lintel-crown,width,crown+1)
  c.drawImage(images.lobby,0,218,506,494,x,lintel,width,floor-lintel+1)
  c.drawImage(images.lobby,0,712,506,312,x,floor,width,tail)
  const night=floor+Math.min(tail,h-floor)
  c.fillStyle=gradient(lintel*.4,lintel*.8,'#061a1e90','#061a1e00')
  c.fillRect(0,0,w,lintel*.8)
  c.fillStyle='#09191c'
  c.fillStyle=gradient(floor+(night-floor)*.5,night-floor,'#0a181b00','#09191c')
  c.fillRect(0,floor,w,night-floor)
  c.fillStyle='#09191c'
  c.fillStyle=gradient(lintel-9,294,'#0c1c1d00','#03141664')
  c.fillRect(0,lintel-156,w,294)
  c.fillStyle='#09191c'
  c.fillStyle=gradient(lintel+226,176,'#03141664','#0c1c1d00')
  c.fillRect(0,lintel+138,w,176)
}

function heading(p,v,s) {
  const {word,fade,glow,ray}=p
  const {x,y,h,w,top}=v.head
  word(stamp,x,top+h*.082,Math.min(25,h*.136),w)
  const r=Math.min(h*.49,w*.163)
  if (w>2*r+66) {
    ray(x-r-26,top+h*.085,x-r,top+h*.085,2,'#ffc86b95')
    ray(x+r,top+h*.085,x+r+26,top+h*.085,2,'#ffc86b95')
  }
  const ending=s.path.length===2
  // The old line leaves before the punch line is spoken.
  const opaque=ending ? 1-u(s.age,446,531)+u(s.age,872,1017) : 1
  const {title,line}=caption(s)
  const land=ending?9*(1-out(u(s.age,872,1064))):0
  fade(opaque,()=>{
    word(title,x,y-h*.015+land,Math.min(79,h*.40),w-6,-.028)
    word(s.hint?help:line,x,y+h*.363+land,Math.min(39,h*.194),w-14)
  })
  if (ending && s.age>531 && s.age<872) glow(x,y,130,'#f99a2821')
}

function buttons(p,v,s,pressed) {
  const {group,box,gradient,word,fade}=p
  const count=s.path.length
  const end=openAt(s.path)
  const roll=count?u(s.age,end-15,end+90):1
  fade(roll,()=>{
    for (const [i,{x,y,w,h}] of v.buttons.entries()) {
      const id=rows[count][i]
      const down=pressed===id
      const other=id==='reset'
      group(x,y,0,()=>{
        const hh=h-9
        const shift=down?4:-4
        box(0,3,w,hh,hh*.5,'#371908')
        box(0,1,w,hh,hh*.5,other?'#082329':'#a85620')
        box(0,shift,w,hh,hh*.5,other?'#9ec8ae':'#ffe29e')
        box(0,shift+1,w-4,hh-5,hh*.5,gradient(0,hh,
          other?'#246666':down?'#efab58':'#ffe8ac',other?'#15383f':down?'#f4c169':'#ffb34f'))
        word(controls[id],0,shift+1,Math.min(h*.382,40),w-22)
      })
    }
  })
}

function vouchers(p,v,s) {
  const {c,ticket,knot,word,fade,group,glow}=p
  const {x,y,h,w}=v.tail
  const a=s.age
  const k=Math.min(1,h/123)
  const fy=y-h*.192
  const progress=out(u(a,1190,1550)), catchUp=ease(u(a,1400,1700))
  const startY=v.ground-(s.path==='aa'?214:317)*v.scale
  const hook=({aa:-155,ab:111,ba:0,bb:107})[s.path]
  const handleX=v.actors.x+hook*v.scale
  const handleY=v.ground-(s.path==='ba'?450:s.path==='aa'?192:235)*v.scale
  const leftX=blend(v.actors.x,x-49*k,progress)-93*arc(progress)
  const leftY=blend(startY,fy,progress)-38*arc(progress)
  const catchAt=out(u(a,1245,1435))
  const touchX=blend(v.actors.x,handleX,catchAt)+28*arc(catchAt)
  const touchY=blend(startY,handleY,catchAt)-(s.path==='aa'?21:68)*arc(catchAt)
  const rightX=blend(touchX,x+49*k,catchUp)+90*arc(catchUp)
  const rightY=blend(touchY,fy,catchUp)
  // The case has no face. Its handle catches a second voucher by the red loop.
  const string=a<1440?u(a,1270,1430):1-u(a,1440,1644)
  fade(string,()=>{
    c.strokeStyle='#ff6440'; c.lineWidth=4; c.lineCap='round'
    c.beginPath(); c.moveTo(handleX-16,handleY+9)
    c.bezierCurveTo(handleX-40,handleY-21,handleX+39,handleY-38,handleX+21,handleY+10)
    c.quadraticCurveTo(rightX+61*k,rightY-58*k,rightX+48*k,rightY-22*k)
    c.stroke()
  })
  fade(u(a,1170,1250),()=>{
    ticket(leftX,leftY,114*k,-.158-.5*arc(progress))
  })
  fade(u(a,1230,1340),()=>{
    ticket(rightX,rightY,114*k,.099+.39*arc(catchUp))
    knot(rightX+48*k,rightY-22*k,k*.69)
  })
  fade(u(a,1530,1750),()=>{
    group(x,y+h*.307,0,()=>{
      glow(0,0,66,'#fdb65b12')
      word(trace,0,0,Math.min(30,h*.283),w-4)
    })
  })
}

export function paint(p,v,s,pressed) {
  lobby(p,v)
  heading(p,v,s)
  actors(p,v,s,pressed)
  if (s.path.length===2) vouchers(p,v,s)
  buttons(p,v,s,pressed)
}

export function cover(p) {
  const {word,tag,shadow}=p
  lobby(p,{w:720,h:1280,head:{top:192},ground:1035,scale:1})
  word(stamp,360,196,26,520)
  word(frames.b.title,360,311,101,657,-.045)
  word('只有一个名额',360,423,43,544)
  shadow(358,1058,120)
  p.part('lifted',355,748,276,-.07)
  tag('员工',546,573,115,.106,'#abe4c5')
  tag('随身物品',143,842,194,-.1)
}
