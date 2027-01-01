import { caption, help, options, controls, stamp, trace, openAt, props, finale, front } from './story.js'
import { u, out } from './paint.js'
import { landing, indicator, castAtDoor, supper } from './doors.js'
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
  const reaction=s.path.length===2
  const floor=s.path.length===3
  const returning=s.path.length===4
  // The old line leaves before the punch line is spoken.
  const opaque=reaction ? 1-u(s.age,446,531)+u(s.age,872,1017) :
    returning ? 1-u(s.age,865,1000)+u(s.age,1160,1380) : 1
  const {title,line}=caption(s)
  const land=reaction?9*(1-out(u(s.age,872,1064))):0
  fade(opaque,()=>{
    word(title,x,y-h*.015+land,Math.min(79,h*.40),w-6,-.028)
    const ink=floor ? u(s.age,1620,1850) : finale(s.path) && s.age>=1460 ? u(s.age,2680,2890) : 1
    fade(ink,()=>{
      word(s.hint?help:line,x,y+h*.363+land,Math.min(39,h*.194),w-14)
    })
  })
  if (reaction && s.age>531 && s.age<872) glow(x,y,130,'#f99a2821')
}

function buttons(p,v,s,pressed) {
  const {group,box,gradient,word,fade}=p
  const count=s.path.length
  const end=openAt(s.path)
  const roll=count?u(s.age,end-5,end+65):1
  const actions=options(s.path)
  const targets=actions.length===1 ? [v.single] : v.buttons
  fade(roll,()=>{
    for (const [i,{x,y,w,h}] of targets.entries()) {
      const id=actions[i]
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
  if (count===2) {
    const {x,y,w}=v.undo
    fade(roll,()=>{
      const down=pressed==='undo'
      group(x,y+(down?3:0),0,()=>{
        box(0,0,w-18,62,31,'#85572c')
        box(0,0,w-21,59,30,down?'#316564':'#15373a')
        word(controls.undo,0,0,30,w-46)
      })
    })
  } else if (count>=4) {
    const {x,y,h,w}=v.tail
    const line=finale(s.path)?trace:front(s.path)?props.secret:props.choose
    fade(roll,()=>word(line,x,y-h*.08,Math.min(33,h*.34),w-16))
  }
}

export function paint(p,v,s,pressed) {
  const count=s.path.length
  lobby(p,v)
  if (count>=3) landing(p,v,s)
  heading(p,v,s)
  if (count<=2) actors(p,v,s,pressed)
  if (count===3 && s.age<420) {
    p.fade(1-u(s.age,64,335),()=>actors(p,v,{...s,path:s.path.slice(0,2),age:2460},null))
  }
  if (count===2 || count===3) indicator(p,v,s,pressed)
  if (count===3 || count===4) castAtDoor(p,v,s)
  if (count>=4) supper(p,v,s,pressed)
  buttons(p,v,s,pressed)
}
