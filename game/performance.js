import { unit, mix, beat, approach } from './acting.js'
import { teaOnRight, presenter, papers } from './serial.js'

function bounce(t,start,length) {
  return Math.sin(Math.PI*unit((t-start)/length))
}
function fall(t,start,length) {
  return unit((t-start)/length)**2
}
function bob(time,period=2027) {
  return Math.sin(6.283*(time%period)/period)
}
function page(p,x,y,w,angle,mark) {
  const {c,paper,rounded,pad,sign}=p
  if (w<1) return
  c.save();c.translate(x,y);c.rotate(angle);c.scale(w/160,w/160)
  paper(0,0,160,96,10,'#fff0c7')
  rounded(-64,-33,80,5,2,'#dfbb87')
  rounded(-64,27,90,5,2,'#dfbb87')
  sign('休假',-22,0,85,54)
  if(mark)pad(46,1,51*mark)
  c.restore()
}
function file(p,x,y,w,angle=0,revision=false) {
  if (w<4) return
  p.c.save();p.c.translate(x,y);p.c.rotate(angle)
  p.sprite('file',0,0,w)
  p.sign(revision?'终稿 19':'终稿 18',0,w*.082,w*.69,w*.238)
  p.c.restore()
}

// The red dot and the drink come down together. Keep the actual release
// position through contact, then separate the pair to reveal the new host.
function drink(p,s,u) {
  const {sprite,couch,red,sparks,pass,badge,track,star}=p
  const {t,age,press,idle}=u
  const side=teaOnRight(s.history)?1:-1
  const catWon=s.result==='red', cupX=360+105*side, msgX=360-105*side
  const down=fall(t,0,482),catchUp=approach(t,471,436), shift=approach(t,306,176)
  const settle=beat(t,465,197), reach=beat(t,699,305)
  const winX=mix(360+s.x,264,catchUp),otherX=mix(msgX,456,catchUp)
  const mid=mix(360+s.x,360,catchUp)
  const wag=idle*4
  if(t<80){
    badge(s.history[1]==='voice'?'语音后续':'群消息',msgX,597,142,43)
    badge('明早七点',cupX,597,145,43,0,'#c4ede1')
  }

  couch(mid,896+7*press,mix(200,383,catchUp),.12*settle+.04*press)
  const jump=beat(t,785,312),panic=beat(t,1070,330)
  sprite(catWon&&t>765?'shock':t>642?'happy':'tired',winX,801-16*catchUp+wag+17*settle+8*press-24*panic,
    mix(132,190,catchUp),-.046*jump,.99-.05*press+.02*idle,-side*.86)
  const catFly=approach(t,461,399)
  if (catFly>0) sprite(t>787?'smug':'cat',otherX,mix(967,789,catFly)-146*bounce(t,461,399)-18*jump,
    catFly*175,.22*(1-catFly)-.055*reach,1+.04*reach)
  if(t<470) {
    track(cupX,752,120,s.x*side>0)
    track(msgX,747,120,s.x*side<=0,'#ff9687')
  }
  const x=mix(mix(cupX,catWon?msgX:360+s.x,catWon?0:shift),catWon?477:237,catchUp)
  const sip=beat(t,1140,460)
  sprite('cup',x,mix(684+2*idle,821,down)+39*catchUp-25*sip-12*settle,
    mix(85,103,catchUp),-.046+.18*sip,1-.085*settle)
  const rx=mix(mix(msgX,catWon?360+s.x:msgX,shift),catWon?266:444,catchUp)
  const ry=mix(696+3*idle,814,down)-44*reach-13*settle
  const badgeOn=approach(t,842,189)
  red(rx,ry,(44+2*bob(age,887))*(1-badgeOn)*(1-.48*reach))
  if (t>780) {
    const up=approach(t,782,193)
    badge('收到',catWon?260:460,716-96*up,116*up,54*up,.055,'#b7f3ca')
    sparks(rx,ry,t,797,87)
    pass(catWon?265:453,848-24*bounce(t,1040,227),'主持',badgeOn,-.18*(1-badgeOn)+.06)
    if(!catWon)star(211,766,13*beat(t,1252,340))
  }
}

// The paper is under the folder until the hug. The paw seal is a physical
// prop and returns at the same angle at the signing desk.
function draft(p,s,u) {
  const {t,idle,left,right}=u
  const {sprite,couch,badge,sparks}=p
  const cat=s.result==='paw'
  const tug=approach(t,178,451),hop=bounce(t,151,555)
  const action=beat(t,679,259),hug=beat(t,975,552)
  const fx=mix(390,cat?493:289,tug)
  const fy=865-38*hop+73*(cat?tug:0)+7*left
  const a=mix(-.085,cat?.28:-.03,tug)
  couch(360,855,384,.056*action+.04*left)
  if(t<162)badge('橘猫周五',462,609,158,44,.046,'#ffda91')
  const x=mix(263,cat?318:278,tug)
  sprite(cat&&t>632?'happy':!cat&&t>319?'shock':'tired',x,743+5*idle+16*action+(cat?17:0)*tug,
    191+19*tug,cat?.074*tug:-.075*action,1-.045*action,.93)
  if (!cat && t>=190) {
    for(let i=0;i<3;i++) {
      const at=210+157*i, fly=approach(t,at,723)
      if (t>at && fly<1)page(p,fx+24+95*fly,fy-62-211*bounce(t,at,745)+39*fly,
        109*(1-fly**3),.23+.54*fly)
    }
  }
  const cx=mix(465,cat?407:467,tug)
  const cy=744+(cat?48:17)*tug-(cat?99:140)*hop+4*idle-9*hug+7*right
  if(cat)file(p,fx,fy,213-116*tug,a)
  sprite(cat&&t>520?'smug':t>177&&!cat?'jump':'cat',cx,cy,
    163+11*tug+7*hug,cat?-.15*tug:.17*tug+.05*idle,1-.08*right)
  if(!cat)file(p,fx,fy,212+19*tug,a,t>761)
  if (cat && t>389) {
    const inHand=approach(t,389,268)
    page(p,399-43*inHand,873+17*inHand+4*action,210*inHand,-.035,approach(t,651,68)+.29*action)
    sparks(418,892,t,695)
  }
  if(!cat) {
    sparks(318,875,t,726)
    if(t>557)badge('已接活',452,648,119*approach(t,557,219),47,-.052,'#ffdc9c')
  }
}

function alarm(p,s,u) {
  const {t,age,idle,press}=u
  const {sprite,couch,sparks,star,track,oval}=p
  const saved=s.history[3]==='paw', quiet=s.result==='hush'
  const drop=fall(t,0,465),hit=beat(t,425,230)
  const jump=quiet?0:beat(t,473,341)+beat(t,887,354)*.84
  const snug=quiet?beat(t,476,555):0
  const wriggle=jump*bob(t,96),jumpY=jump*68
  couch(360,875,399,.084*hit)
  if(!saved) file(p,457,901,137,.04,true)
  const x=mix(360+s.x,quiet?256:466,approach(t,263,202))
  const y=634+4*idle+drop*181+6*press-44*jump
  if(t<411) {
    track(252,726,147,s.x<0)
    track(466,726,133,s.x>=0)
  }
  if(!quiet || t<593){
    const sunk=approach(t,444,209)
    sprite('clock',x,y-76*sunk+6*wriggle,113+7*sunk,
      .062*bob(age,811)-.17*press+.28*wriggle,1-.09*hit)
    if (jump) {
      star(x-76,y-105,17*jump)
      star(x+76,y-94,20*jump)
    }
  }
  if(saved || jump>0 || t>475) {
    const wake=s.result==='ring' && t>504
    const f=saved?1:approach(t,464,244)
    sprite(wake?'jump':'nap',239,790-jumpY*.94-8*snug,(wake?155:146)*f,.045-.19*wriggle)
  }
  if(t>412) {
    const slide=approach(t,418,275)
    sprite(quiet?'sleep':'shock',338,856-70*slide-109*jump,146*slide,-.07-.06*jump)
  }
  sprite('quilt',255,863+7*hit-12*snug,202+14*snug,-.046,1+.17*snug-.09*hit)
  sprite('bag',465,838-jumpY+7*hit,160,.02+.176*wriggle,1-.14*hit,
    t<450?.69:.7*jump+beat(t,1128,199))
  if(quiet){
    sparks(237,805,t,493,77)
    const f=approach(t,656,308)
    for(let i=0;i<3;i++)oval(213+13*i,707-21*i,5*f,5*f,'#ffe5a9')
  }
}

// A tiny breath moves the spectacles down before the seal springs awake.
function table(p,w=414,y=873) {
  const {rounded,oval}=p
  oval(360,y+48,w*.49,37,'rgba(33,16,13,.25)')
  rounded(360-w/2,y-12,w,62,20,'#713b2a')
  rounded(360-w/2,y-22,w,57,19,'#ae5f2c')
  rounded(360-w/2,y-22,w,40,17,'#e0974c')
  rounded(377-w/2,y-16,w*.65,5,2,'#ffd486')
  rounded(377-w/2,y+26,w*.45,3,1,'#bd703e')
}

function meeting(p,s,u) {
  const {t,age,idle,left,right}=u
  const {sprite,pass,sparks,star,badge,oval}=p
  const h=s.history,cat=presenter(h)==='friday', play=s.result==='play'
  const awake=h[4]==='ring', quiet=h[4]==='hush'
  const gesture=approach(t,170,540), budge=beat(t,929,455)
  const heard=play?approach(t,884,198):0
  const breath=play?beat(t,109,381)+beat(t,502,396):beat(t,467,579)
  const doze=awake && t<0 && (age%3170)<965
  const head=heard>.25?'gasp':doze?'boss':'snore'
  const lean=idle*(quiet?1.4:1)
  const reach=play?0:gesture
  // The presenter is yesterday's responder, even on the overnight cut.
  const startled=play&&t>952&&t<1357
  const cx=262+19*reach, bx=461+3*lean
  const cy=757+4*idle+6*left-(play?18:0)*budge-11*bounce(t,155,342)
  sprite(cat?(startled?'jump':t>601?'smug':'cat'):(startled?'shock':t>732?'happy':'tired'),
    cx,cy,179,.028-.1*reach,1-left*.055,1)
  const by=741-12*breath+5*lean-37*budge*(play?1:0)+6*right
  sprite(head,bx,by,203,.025+.065*lean-.095*heard,1+.05*breath-.04*right)
  table(p)
  if(h[3]==='paw') page(p,274,897,116,-.109,1)
  else if(h[3]==='file') file(p,268,892,122,-.091,true)
  else sprite('cup',252,894,74,-.08)
  pass(cx,813+cy-757,'主持',1,.034)
  if(!play && t>185) {
    sprite('quilt',mix(287,455,gesture),835-102*bounce(t,185,495)+15*gesture+6*breath,
      223*gesture,-.11+.18*(1-gesture),1+.07*breath)
    const slide=approach(t,704,388)
    sprite('bag',333+24*slide,927-94*slide-48*bounce(t,744,410),115*slide,
      -.063+.122*budge,1-.09*budge,beat(t,1147,207))
    sprite('seal',353,735-20*budge,67*approach(t,1052,301),.22)
    star(411,707,13*beat(t,1193,376))
  }
  if(play || t<170) {
    const hovering=idle*4
    const x=361+24*gesture, y=609+hovering-5*left
    if(heard<1) {
      sprite('voice',x,y,155+22*breath-left*11,.03*idle-.06*left,1,.7*breath)
      if (breath) {
        for(let i=0;i<3;i++)oval(436-i*13,706-i*19,5*breath,5*breath,'#fffcdf')
      }
    }
    if(heard)badge('散会',x,y-8,185*heard,71*heard,-.03,'#acf4cc')
    if(t>1209) {
      sprite('seal',456,864-25*beat(t,1220,333),104*approach(t,1197,235),.041)
      sparks(479,835,t,1242,82)
    }
  }
}

function form(p,key,x,w,raised,stamped,depth) {
  const {paper,rounded,sign,pad}=p
  const fill=key==='leave'?'#b6f1d6':'#ffe4c1'
  const y=889-15*raised+depth
  paper(x,y,w,120,13,fill)
  rounded(x-w/2+13,y-46,w*.37,6,3,'rgba(64,73,46,.29)')
  rounded(x-w/2+13,y+39,w*.54,5,2,'rgba(64,73,46,.29)')
  sign(key==='leave'?'休假':'加班',x-4,y-8,w-19,75)
  if(stamped) pad(x+w*.32,y+28,40*stamped,.13)
}

function signing(p,s,u) {
  const {t,age,idle,press}=u
  const {sprite,pass,rounded,sign,badge,sparks,oval}=p
  const h=s.history,host=presenter(h)==='friday', clerk=h[5]==='tuck'
  const {left,right,split}=papers(h)
  const k=s.result,stampX=360+s.x, back=s.x<split
  const hit=beat(t,265,178),wrong=k==='work', rescue=k==='rescue'
  const firstHalf=rescue?1-approach(t,934,266):1
  const lift=approach(t,311,277)
  const hero=approach(t,599,391)
  const flip=rescue?approach(t,750,583):0
  const calm=beat(t,1111,484)
  const front=back?left:right
  const leftX=257+split/2,rightX=463+split/2
  const x=back?leftX:rightX
  const showCat=rescue?true:host
  const inFrame=hero*(rescue?flip:1)
  // Lead actor slides sideways to make room for either the recipient or
  // the returning cat. The active form rises before the rubber makes contact.
  const clerkX=360+99*hero
  const clerkY=710+4*idle+18*hit
  sprite(clerk?'bag':t>=374?(wrong?'boss':'wave'):'boss',clerkX,clerkY,clerk?168:205,
    -.025+.025*bob(age,1900)-.092*hit,1-.08*hit,beat(t,604,246))
  if(inFrame>0) {
    sprite(showCat?(wrong?'jump':rescue?'smug':'cat'):(wrong?'shock':'happy'),244,722-10*calm,161*inFrame,-.094*calm)
    if(wrong) pass(250,776-14*calm,'值班',inFrame,-.084)
  }
  table(p,418,811)
  form(p,left,leftX,194+split,back?1:0,0,back?8*hit:0)
  form(p,right,rightX,194-split,back?0:1,0,back?0:8*hit)
  const stampY=834+5*hit
  // The seal stays exactly over the locked paper. Lift the stamp first,
  // revealing the red ring, then turn the application over under the paw.
  const y=737+fall(t,0,282)*47-62*lift+6*press
  if (t>=282 && firstHalf>0) {
    const targetX=mix(stampX,x+(back?38:44),lift)
    const yy=mix(stampY,916,lift)
    oval(targetX,yy,39,27,'#cd4436')
    oval(targetX,yy,34,22,front==='leave'?'#ccf4dd':'#ffedcf')
    sign(front==='leave'?'批准':'值班',targetX,yy,57,34)
    sparks(stampX,822,t,275,87)
  }
  if(t<288) {
    oval(stampX,818,23+10*press,6,'rgba(111,49,28,.47)')
    rounded(stampX-3,805,6,18,3,'#ffc451')
  }
  const retreat=approach(t,459,331)
  sprite('seal',mix(stampX,383,retreat),y-9*bounce(t,344,278)+62*retreat,111-43*retreat,
    -.043*idle+.097*retreat,1-.11*hit-.06*press)
  if(rescue && flip>0) {
    const slap=beat(t,1170,255)
    page(p,mix(229,x,flip),mix(718,877,flip)-64*bounce(t,756,552)+12*slap,
      183*flip,-.52*(1-flip)-.05,approach(t,1157,76)+.18*slap)
    if(t>1207)badge('昨晚的爪印',361,592,208*approach(t,1207,246),50,-.03,'#ffdf96')
    sparks(x+53,877,t,1175,101)
  }
}

function rooftop(p,s,u) {
  const {t,age,idle,left,right}=u
  const {sprite,couch,pass,red,star,sparks,oval,badge}=p
  const h=s.history, cat=presenter(h)==='friday', work=h[6]==='work'
  const k=s.result, carpet=k==='carpet', guest=k==='guest', lost=k==='lost'
  const hired=k==='hired', duty=k==='duty', all=k==='all'
  const hop=bounce(t,202,646),sit=approach(t,249,608),bump=beat(t,774,227)
  const cover=approach(t,778,692)
  const end=approach(t,1291,542)
  const slip=beat(t,1261,380)
  const give=carpet?sit:0
  const entry=approach(age,0,372)
  const sofaX=360+62*give
  const width=396-108*give
  const px=mix(263,carpet?238:guest?237:lost?322:298,sit)
  const py=744+idle*4-76*hop+24*bump+give*128+8*left
  const pWidth=191+21*sit-48*give-(guest?43:0)*sit
  const cx=mix(455,carpet?426:guest?358:lost?409:423,sit)
  const cy=756+4*idle-44*hop+17*bump+8*right-(lost?4:0)*sit
  const sleepCat=carpet||lost||duty&&!cat
  const nap=!!(duty&&cat&&t>988)
  const groom=guest?cover:0
  const out=lost?0:all?end:guest?groom:0
  // Call back to the opening couch, this time leaving a deliberate gap.
  if(k==='all'&&t>326){
    const drift=approach(t,326,1260)
    sprite('voice',235+233*drift,646-49*drift,151*(1-drift**2),-.12-.25*drift)
    star(468,597,19*approach(t,1136,427))
    if(t>1440)badge('散会',365,610,118*end,52,-.046,'#bbebcc')
  }
  couch(sofaX,853,width,.115*bump)
  if(guest&&groom){
    sprite('wave',470,740-92*bounce(t,771,713),157*groom,.08-.16*slip)
    sparks(493,729,t,1121,81)
  }
  if (give) oval(229,948,71*give,20*give,'rgba(25,14,17,.37)')
  const penguin=nap?'sleep':duty&&!cat&&t>812?'shock':t>431?'happy':'tired'
  const orange=sleepCat&&t>721?'nap':duty&&cat&&t>668?'jump':hired&&t>756?'smug':'cat'
  sprite(penguin,px,py,pWidth,.052*idle-.087*give+.041*sit,1-.06*left,.83-.72*end)
  sprite(orange,cx,cy,171-(guest?36:lost?18:0)*sit+.8*right,.047-.098*sit,1-.04*right)
  if(guest||lost) {
    sprite('quilt',369,881-33*bounce(t,765,715)+7*slip,(guest?289:257)*cover,
      .08*(1-cover)-.024,.89+.05*slip)
    if(lost) {
      sprite('cup',260,883-31*beat(t,1000,774),91*approach(t,268,526),-.105)
      star(227,801,14*beat(t,1022,615))
    }
  }
  if (work&&duty&&sit>0) {
    const f=approach(t,473,566)
    const hx=cat?cx:px
    if(h[3]==='file')file(p,hx,864,169*f,.063,true)
    else badge('今晚值班',hx,871,164*f,64*f,.045)
  }
  const bx=hired?mix(515,363,sit):518+35*(1-entry)
  const gap=hired?beat(t,711,378)+beat(t,1158,344):0
  const by=899-65*gap+5*idle-13*(hired?sit:0)+22*(1-entry)
  const bw=(94+(hired?67*sit:0))*entry*(1-out)
  const latch=lost?beat(t,1098,316):hired?beat(t,1331,364):0
  sprite('bag',bx,by,bw,-.057+.123*gap,1-.13*bump,.23*idle+latch)
  if (work) {
    const transfer=hired?approach(t,317,658):0
    const mx=cat?cx:px, my=(cat?cy:py)+(duty?-16*sit:0)
    pass(mix(mx,bx,transfer),mix(my+58,by+36,transfer)-(hired?159*bounce(t,316,652):0),
      '值班',1,.057+.49*(hired?bounce(t,316,652):0))
    if(hired&&t>1283) {
      badge('收到',377,619,134*end,61*end,-.06,'#bdffd5')
      sparks(371,611,t,1411,90)
    }
  }
  if(lost && t>=393){
    const dot=approach(t,398,225),swallow=approach(t,815,423)
    red(mix(478,bx,swallow),mix(632,by,swallow),32*dot*(1-swallow**3))
    sparks(bx,by,t,1200,69)
    if(t>1530)star(368,609,22*approach(t,1530,455))
  }
  if (carpet) {
    star(337,655,17*end)
    star(316,686,9*end)
  }
}

const performances=[null,null,drink,draft,alarm,meeting,signing,rooftop]
export function performShot(p,s,pressed) {
  const age=s.aiming?s.age:s.releaseAge
  const t=s.aiming?-1:s.age
  performances[s.chapter](p,s,{
    t,age,idle:bob(age)*(1-approach(t,0,314)),press:pressed==='drop'?1:0,
    left:pressed==='left'?1:0,right:pressed==='right'?1:0
  })
}
