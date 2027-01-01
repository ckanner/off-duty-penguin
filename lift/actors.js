import { u, out, ease, arc, blend } from './paint.js'

// Local axes in the original 300 x 630 hanging pose. Each foot swings
// independently about its ankle. The flippers keep their grip on the case.
export function hanging(p,x,y,width,lean,kick) {
  const {c,cuts,images,oval,group}=p
  const [sheet,l,t,w,h]=cuts.lifted
  group(x,y,lean,()=>{
    c.scale(width/w,width/w)
    if (images[sheet]) c.translate(-w/2,-h/2)
    function draw() { c.drawImage(images[sheet],l,t,w,h,0,0,w,h) }
    if (!images[sheet]) return p.flat.object('lifted',w,h)
    if (!kick) return draw()
    const left = [[0,531],[24,535],[35,528],[50,525],[65,530],[82,545],[94,574],[94,630],[0,630]]
    const right = [[172,630],[174,592],[189,572],[211,557],[226,553],[243,556],[254,563],[300,568],[300,630]]
    function path(points) {
      c.moveTo(...points[0])
      for(const point of points.slice(1)) c.lineTo(...point)
      c.closePath()
    }
    oval(81,554,21,22,'#cfb594'); oval(199,566,29,18,'#cfb594')
    c.save()
    c.beginPath()
    path([[0,0],[300,0],[300,568],...right.slice(1,-1).reverse(),[172,630],[94,630],...left.slice(0,7).reverse()])
    c.clip(); draw()
    c.restore()
    function swing(points,dx,dy,a) {
      group(dx,dy,a,()=>{
        c.translate(-dx,-dy)
        c.beginPath(); path(points); c.clip(); draw()
      })
    }
    swing(left,72,554,.3*kick)
    swing(right,205,571,-.35*kick)
  })
}

export function actors(p,v,s,pressed) {
  const {c,group,glow,glint,shadow,tag,badge,stand,part,ray,box,oval,fade,word}=p
  const {clock,age,path,hint}=s
  const bag=path[0]==='b', answer=path[1], by=v.badgeY
  const wave=Math.sin(clock*.0034), bob=Math.sin(clock*.0053)
  const second=path.length===2
  const time=second?age:0
  function caseAt(x,y,r,latch) {
    stand('bag',x,y,219,r)
    if (latch>0) {
      group(x,y-121,r,()=>{
        box(2,29,36,19,4,'#702508')
        box(2,22-9*latch,36,20,4,'#efaa33')
        box(2,16-9*latch,30,3,1,'#ffeabc')
        glint(18,11-9*latch,20*latch)
      })
    }
  }
  function platform(x,y,weight) {
    box(x,y+5,208,28,10,'#401c10')
    box(x,y,208,26,10,'#99602d')
    box(x,y-6,208,20,10,'#dfaa5d')
    box(x,y-10,198,7,3,'#ffdfa7')
    box(x,y+1,69,22,7,'#163c39')
    ray(x,y+6,x-19+weight*38,y-5,4,'#fff7d5')
  }
  function choices() {
    const active=!!path.length
    const t=second?1680:age
    const fly=active?out(u(t,0,185)):0
    const hit=active?arc(u(t,160,360)):0
    const reacting=active && t>=875
    const tiptoe=bag ? ease(u(t,370,890)) : 0
    const push=answer==='a'?ease(u(time,0,260)):0
    const hop=answer==='b'?arc(u(time,270,680)):0
    const close=answer==='b'?ease(u(time,293,685)):0
    const meet=close*12
    const giveBag=tiptoe*(1-close)
    // Give the satchel vertical clearance before it travels over the face.
    // The other take cuts on a footstep. Its two actors never have to cross.
    const lift=bag && answer==='a' ? ease(u(time,0,143)) : 0
    const join=bag && answer==='a' ? ease(u(time,120,260)) : 0
    const x1=-134+meet+join*106+(bag?0:12*push)
    const x2=134-meet-join*131-(bag?0:46*push)
    const y1=8-(31+6*bob)*giveBag-(bag?-29:-7)*push-hop*(bag?20:5)
      +(pressed==='kun'?10:0)+(!bag?hit*7:0)
    const y2=5-(34+5*bob)*giveBag-219*lift-(bag?0:12*push)-hop*(bag?12:90)
      +(pressed==='bag'?10:0)+(bag?hit*9:0)
    if (hint) {
      for (const x of [-134,134]) {
        glow(x,-134,162,'#edb05383')
        const y=-318+8*wave
        ray(x-21,y-12,x,y+5,10,'#ffcf78')
        ray(x,y+5,x+21,y-12,10,'#ffcf78')
      }
    }
    shadow(x1,1,106,1-.36*giveBag)
    shadow(x2,1,110,1-.6*hop-.67*push)
    if (path[0]==='a') fade((1-close)*(1-push)*u(t,210,405),()=>platform(x2,0,1-hop))
    const pose=close>.55?(bag?'tired':'happy'):reacting?(bag?'shock':'inspect'):'tired'
    const lean=close>.55?-.03:reacting?(bag?-.047:.045):.013*wave
    stand(pose,x1,y1,pose==='happy'?259:250,lean-push*.08+hit*.03)
    caseAt(x2,y2-(!bag && active ? (1-close)*11 : 0),
      (active&&!bag?-.095+.06*bob:.028*wave)*(1-close)+.12*close-.24*hop,
      active ? hit : arc(u(clock%3800,920,1240)))
    if (!active) {
      const y=by+8*wave+(pressed==='hint'?9:0)
      glow(0,y,155,'#ffbe494d')
      badge('员工',0,y,198,-.067+.037*bob)
      glint(68,y-43,21*arc(u(clock%3400,610,1050)))
      return
    }
    const back=answer==='b'?u(time,0,340):0
    const wornAngle=bag?.052:-.045
    const ownerX=bag?x2:x1
    const ownerY=bag?y2-75:y1-76
    const badgeX=blend(0,ownerX,fly)+(bag?-1:1)*108*arc(fly)
    const badgeY=blend(by,ownerY,fly)-77*arc(fly)
    const reveal=arc(back)
    const labelOpacity=answer==='a'?1-u(time,24,123):1
    fade(labelOpacity,()=>group(badgeX*(1-reveal),blend(badgeY,by,reveal),wornAngle+.23*arc(fly),()=>{
      c.scale(Math.max(.04,Math.abs(Math.cos(back*Math.PI))),1)
      badge('员工',0,0,blend(198,140,fly)+54*reveal,0,t>=930 && !second)
    }))
    const otherX=bag?x1:x2, otherY=bag?y1-66:y2-64
    const arrival=out(u(t,194,480))
    if (arrival>0 && back<.7) {
      fade(labelOpacity,()=>group(otherX,otherY-19*(1-arrival),-.06+.12*arc(arrival),()=>{
        c.scale(arrival,1)
        tag('随身物品',0,0,198)
      }))
    }
    if (back>=.7) {
      const land=out(u(time,246,456))
      const straighten=ease(u(time,672,900))
      const width=140*(.48+.52*land+.08*arc(land))
      badge('家属',otherX,otherY-14*(1-land),width,(bag?-.28:.13)*(1-straighten)+.025)
      if (bag) glint(otherX+52,otherY-24,23*arc(straighten))
    }
    if (!answer) {
      const a=u(t,780,948)
      fade(a,()=>{
        tag('背面还有字',0,by+8*(1-a)+(pressed==='turn'?6:0),241,-.024,'#174346')
        glint(ownerX+51,ownerY+35,19*arc(u(t%3400,1160,1620)))
      })
      if (t>438 && t<910) {
        const f=arc(u(t,438,910))
        for (const sign of [-1,1]) {
          ray(sign*20,by+7,sign*(20+18*f),by-22,7,'#ffcf72')
        }
      }
    } else if (answer==='b') {
      fade(u(time,253,365),()=>tag('可带一名家属',0,by,284,.009,'#154649'))
    }
  }

  function lifted() {
    const rise=out(u(age,260,592)), rebound=arc(u(age,548,964))
    const kick=Math.sin(Math.PI*4*u(age,448,1040))
    const height=47*rise+18*rebound
    const foot=-height+4*wave
    shadow(0,-2,92,1-.52*rise)
    hanging(p,0,foot-213,205,-.09+.12*(1-rise)+.032*bob,kick)
    if (age<1040) {
      for (const sign of [-1,1]) {
        const x=sign*121
        ray(x,foot-19,x+sign*(11+10*Math.abs(kick)),foot-35,6,'#ffe8b3')
        ray(x,foot-7,x+sign*16,foot-9,5,'#ffd373')
      }
    }
    fade(u(age,417,658),()=>{
      tag('员工',165,foot-353,105,.075,'#b2e1bb')
      tag('随身物品',-168,foot-130,181,-.094)
    })
  }
  function march() {
    const jump=arc(u(age,260,626))
    shadow(-3,1,157,1-jump*.46)
    stand('march',-8+15*jump,4-42*jump,418,-.049+.105*jump)
    const on=age>=594
    const x=-196,y=-345
    if (on) glow(x,y,113,'#ffba47ad')
    group(x,y,on?-.085:0,()=>{
      box(0,4,111,67,16,'#361d10')
      box(0,0,111,65,16,'#ffe2aa')
      box(0,0,108,62,16,on?'#ffb84d':'#b0e4c1')
      word(on?'18':'1',-12,0,36,63)
      const d=on?-1:1
      ray(29,-d*12,29,d*12,5,'#4a2314')
      ray(20,d*4,29,d*12,5,'#4a2314')
      ray(38,d*4,29,d*12,5,'#4a2314')
    })
    glint(x+37,y-33,26*arc(u(age,590,1030)))
  }
  group(v.actors.x,v.ground,0,()=>{
    c.scale(v.scale,v.scale)
    if (answer==='a' && time>=260) {
      if (bag) lifted()
      else march()
    } else choices()
  })
}
