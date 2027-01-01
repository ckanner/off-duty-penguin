import { u, out, ease, arc, blend } from './paint.js'
import { front, finale, props, identity } from './story.js'

// Two places behind the same elevator doors. Reveal a slice of a fixed
// picture, without squeezing the street into the gap or using Canvas clip().
export function landing(p,v,s) {
  const {c,images,box,ray,gradient}=p
  const at=s.path.length, upstairs=s.path[2]==='b'
  const gap=at===3?ease(u(s.age,996,1670)):at===4?1-ease(u(s.age,2390,2930)):0
  if (gap<=0) return
  const mid=v.actors.x,k=v.scale
  const top=v.head.top-3, bottom=v.ground-35*k
  const far=v.ground-228*k
  const width=Math.min(v.w*.56,432*k)
  const l=mid-gap*width/2, w=width*gap
  if (images.floors) {
    const sw=360*gap, left=(upstairs?549:183)-sw/2
    c.drawImage(images.floors,left,2,sw,364,l,top,w,far-top+1)
    c.drawImage(images.floors,left,366,sw,362,l,far,w,bottom-far)
  } else {
    box(mid,(top+bottom)/2,w,bottom-top,0,upstairs?'#563322':'#12394d')
    box(mid,(far+bottom)/2,w,bottom-far,0,upstairs?'#ac5a23':'#563833')
    if (gap>.74) {
      for (const d of [-1,1]) {
        const x=mid+d*width*.27
        ray(x,top+14,x,far,8*k,'#462313')
        if (upstairs) {
          for (let i=0;i<5;i++) box(x,far-(9+19*i)*k,69*k,15*k,3,'#f8d799')
        } else {
          ray(x,far-137*k,x,far,4*k,'#080f15')
          box(x,far-146*k,22*k,30*k,9,'#ffd160')
        }
      }
    }
  }
  for (const side of [l,l+w]) {
    ray(side,top,side,bottom,13*k,'#502612')
    ray(side,top,side,bottom,6*k,'#b87735')
    ray(side+2*k,top,side+2*k,bottom,2*k,'#ffe6a2')
  }
  // The illuminated window sits under the lettering only while open.
  c.fillStyle=gradient(v.head.y,v.head.h*1.5,'#091a20d9','#091a2000')
  c.fillRect(l-6*k,top,w+12*k,v.head.h*1.35)
  ray(l,bottom,l+w,bottom,7*k,'#f3ab57')
}

export function indicator(p,v,s,pressed) {
  const {word,group,box,glow,ray,glint,fade}=p
  const {x,y}=v.level, time=s.age
  const choosing=s.path.length===2
  const pulse=choosing?u(time,1460,1810):1-u(time,790,1070)
  const down=!choosing && s.path[2]==='a'
  const n=choosing?arc(u(time,1550,1990)):arc(u(time,0,500))
  const bump=pressed==='cancel'?6:0
  const blink=.5+.5*Math.sin(s.clock*.005)
  fade(pulse,()=>group(x,y+v.scale*(bump-11*n),-.06+.07*n,()=>{
    const scale=v.scale*(1+.1*n)
    p.c.scale(scale,scale)
    glow(0,0,101+20*blink,down?'#ffcc5570':'#ffaa44a6')
    box(0,4,123,85,25,'#471e09')
    box(0,0,123,83,25,'#bc7534')
    box(0,-3,112,70,21,'#ffebbf')
    box(0,-4,103,62,19,down?'#b0e4c1':'#ffb64a')
    word(down?'1':'18',-12,-4,39,63)
    const d=down?1:-1
    ray(30,-4-d*13,30,-4+d*13,5,'#482619')
    ray(22,-4+d*4,30,-4+d*13,5,'#482619')
    ray(38,-4+d*4,30,-4+d*13,5,'#482619')
    glint(46,-36,17*n)
  }))
}

// Everything here is in actor coordinates. The far floor is shared by the
// scenery and Bai; the case's brass latch is the near contact point.
function memo(p,x,y,w,r) {
  p.group(x,y,r,()=>{
    p.part('papers',0,0,w)
    p.box(0,1,w*.84,w*.32,5,'#b33e21')
    p.box(0,-1,w*.82,w*.3,4,'#ffefcf')
    p.word('加班单',0,0,w*.221,w*.76)
  })
}
function desk(p,s) {
  const {stand,shadow,fade,glint,part,ray}=p
  const awake=s.path[2]==='a'
  const arrived=s.path.length===3
  const t=arrived?0:s.age
  const flight=s.path[3]==='b'
  const toward=arrived?out(u(s.age,1270,1780)):1
  const closing=arrived?1:1-ease(u(t,2180,2660))
  const recoil=arc(u(t,flight?1165:866,flight?1630:1200))
  const result=flight?t>=1230:t>=936
  const y=-211-21*(1-toward)-25*recoil
  const role=!result ? awake?'boss':'doze' : !awake&&!flight?'blanket':'gasp'
  const sleepy=role==='doze'||role==='blanket'
  const inhale=sleepy?Math.sin(s.clock*.004)*3:0
  fade(toward*closing,()=>{
    shadow(0,y,96)
    stand(role,0,y+inhale,(role==='blanket'?171:183)*(1+inhale*.002-.20*(1-toward)),.11*recoil)
    if (sleepy) {
      const breath=(s.clock%1680)/1680
      fade(arc(breath),()=>{
        for (let i=0;i<2;i++) {
          const bx=95+breath*16+17*i,by=y-100-breath*30-23*i
          const r=8+4*i
          const a='#ffdf9d'
          ray(bx-r,by-r,bx+r,by-r,4,a)
          ray(bx+r,by-r,bx-r,by+r,4,a)
          ray(bx-r,by+r,bx+r,by+r,4,a)
        }
      })
    }
    if (result && flight) {
      part('plane',65,-273-12*recoil,110,.38-.27*recoil)
      glint(27,-283,23*recoil)
    }
    if (result && !flight && awake) {
      memo(p,0,-420-14*recoil,119,-.125-.14*recoil)
      glint(77,-455,22*recoil)
    }
  })
}

function returnSlip(p,s) {
  const {part,glint,ray,fade}=p
  const arrived=s.path.length===3
  const t=arrived?0:s.age
  const opened=s.path[3]==='b', up=s.path[2]==='b'
  const accepts=opened && t>=130 && t<1070
  const hit=arc(u(t,245,593))
  const settle=arc(u(t,1100,1430))
  const shake=opened?5*Math.sin(t*.052)*arc(u(t,483,876)):0
  const x=150+shake, y=4+9*hit-9*settle
  const tilt=.032-.09*hit
  const w=170
  p.stand(accepts?'openBag':'bag',x,y,w,accepts?0:tilt)
  const hand=arrived?out(u(s.age,1530,1920)):1
  if (hand<1e-4) return
  const slip=out(u(t,0,368))
  const startX=blend(0,12,hand), startY=blend(-264,-182,hand)
  if (arrived || t<368) {
    const endY=opened?-66:-146
    fade(hand,()=>memo(p,blend(startX,x,slip),blend(startY,endY,slip)-46*arc(slip),
      blend(152,opened?102:127,slip),-.094+.122*slip))
  } else if (!opened && t<936) {
    const f=u(t,368,936)
    const target=up?-244:-424
    fade(up?1-u(f,.73,1):1,()=>memo(p,blend(x,0,ease(f))+(up?0:58*arc(f)),blend(-146,target,f)-(up?28:100)*arc(f),
      blend(127,119,f),.04-.17*f-.3*arc(f)))
  } else if (opened && t>=785 && t<1230) {
    const f=u(t,785,1230)
    const px=blend(x,65,ease(f)), py=blend(-114,-277,f)-47*arc(f)
    part('plane',px,py,110,.81-.43*f)
    for (const d of [-1,1]) {
      const tx=px+50+d*8
      ray(tx,py+25,tx+18*arc(f),py+25+17*arc(f),3,'#fce0a6')
    }
  }
  if (accepts && p.images.arrival) {
    const lip=p.cuts.lip
    part('lip',x,y-w*lip[4]/lip[3]/2,w)
  }
  glint(x+4,y-73,26*hit)
}

export function castAtDoor(p,v,s) {
  const arrived=s.path.length===3
  const t=s.age
  const settle=arrived?out(u(t,135,608)):1
  const end=arrived?0:ease(u(t,2300,2820))
  const shock=arrived && s.path[2]==='a' && t>1430
  const pose=shock?'shock':
    !arrived && t>1110 ? (s.path[3]==='a'?'happy':'tired') : 'inspect'
  const startle=shock?arc(u(t,1430,1890)):0
  p.group(v.actors.x,v.ground,0,()=>{
    p.c.scale(v.scale,v.scale)
    desk(p,s)
    p.fade(settle*(1-end),()=>{
      p.shadow(-151,0,78)
      p.shadow(149,0,82)
      p.stand(pose,-151-12*(1-settle),4-23*startle-12*arc(settle),198,-.042-.11*startle)
      returnSlip(p,s)
    })
  })
}

// Two vouchers are genuine controls. The optional left-hand flip pays off
// the passenger status. The right-hand loop is what the case keeps.
export function supper(p,v,s,pressed) {
  const {c,part,stand,glow,fade,knot,shadow,glint,ticket,group}=p
  const arriving=s.path.length===4
  const done=finale(s.path)
  const t=s.age
  if (arriving && t<2300) return
  const peek=front(s.path)
  const pose=arriving?ease(u(t,2300,2820)):1
  const first=arriving?out(u(t,2540,3120)):1
  const second=arriving?out(u(t,2770,3420)):1
  const turned=peek?ease(u(t,0,810)):s.path.length===6?1:0
  const retract=done?ease(u(t,430,1070)):0
  const take=done?ease(u(t,2020,2690)):0
  const snap=done?arc(u(t,2660,2960)):0
  const bob=Math.sin(s.clock*.005)
  const check=done?ease(u(t,1100,1460)):0
  const open=done && t>=1900 && t<2680
  group(v.actors.x,v.ground,0,()=>{
    c.scale(v.scale,v.scale)
    const bx=133+12*retract+14*arc(retract)-4*snap
    const by=3+8*snap-13*arc(retract)
    const x=blend(15,-122,first)-24*arc(first)
    const y=blend(-239,v.badgeY,first)-32*arc(first)+(pressed==='mine'?7:0)
    const rx=blend(76,122,second)+35*arc(second)+23*retract+18*arc(retract)
    const ry=blend(-209,v.badgeY,second)-16*arc(second)+35*retract+
      (pressed==='red'?8:0)+3*bob*(1-take)
    const tx=blend(rx,bx,take),ty=blend(ry,-70,take)
    const angle=.075+.12*arc(retract)-.35*arc(take)
    const width=204-87*take
    fade(pose,()=>{
      shadow(-132,0,106)
      shadow(bx,0,95)
      const id=done?(t<820?'shock':'ask'):peek?(turned>.55?'happy':'inspect'):'invite'
      const size=id==='ask'?243:240
      stand(id,-130+6*check,5-11*arc(turned)-8*arc(check),size,-.062+.088*check+.022*bob)
      stand(open?'openBag':'bag',bx,by,206,open?0:-.043+.092*arc(retract)+.038*snap)
    })
    if (first>0) {
      const pocket=done?ease(u(t,0,575)):0
      const destY=blend(y,-62,pocket)
      // Turn edge-on and arc around the beak, then flatten against the tie.
      const pass=arc(pocket)
      fade(first,()=>group(x+127*pass,destY,-.092-.34*arc(first)+.98*pass,()=>{
        c.scale(Math.max(.03,Math.abs(Math.cos(Math.PI*turned))),1)
        ticket(0,0,204-35*pocket-91*pass,0,turned>.5?props[identity[s.path.slice(0,2)]]:'餐券')
      }))
      glint(x-66,destY-35,17*arc(turned))
    }
    if (second<=0) return
    // A single loop catches the handle, tugs the ticket and stays on the
    // outside after the clasp closes. Keep it clear of the text on the slip.
    const loop=arriving?u(t,2950,3380):1
    const endX=blend(tx+width*.43,bx+60,take)
    const endY=blend(ty-width*.22,by-128,take)
    fade(loop,()=>{
      c.lineCap='round'
      for (const [weight,ink] of [[7,'#831b0e'],[4,'#f55d33']]) {
        c.lineWidth=weight
        c.strokeStyle=ink
        c.beginPath(); c.moveTo(bx+24,by-199)
        c.bezierCurveTo(bx+18,by-247,bx-90,by-229,bx-42,by-191)
        c.bezierCurveTo(bx-6,by-162,221+16*bob,by-202,endX,endY)
        c.stroke()
      }
    })
    fade(second*(1-u(take,.78,1)),()=>{
      glow(tx,ty,161,'#ffce4652')
      ticket(tx,ty,width,angle)
      if (open && p.images.arrival) {
        const lip=p.cuts.lip
        part('lip',bx,by-103*lip[4]/lip[3],206)
      }
    })
    fade(second,()=>knot(endX,endY,1-.16*take))
    const flare=arriving?arc(u(t,3340,3920)):snap
    glint(done?bx+9:endX,done?by-84:endY-16,28*flare)
  })
}
