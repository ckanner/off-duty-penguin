// Illustrated keyframes only. This board has no host navigation or game imports.
// Each source rectangle belongs to one original sheet, at its native resolution.
const artFiles = {
  sets:'art/sets.png', doors:'art/doors.png', prop:'art/props.png', pair:'art/duos.png', act:'art/acting.png', ret:'art/return.png',
  kun:'../raw/characters.png', home:'../exports/props.png', friday:'../season/plates/friday.png',
  white:'../season/plates/bai.png'
}
const cuts = {
  lift:['sets',3,0,506,1024], diner:['sets',515,0,506,1024], train:['sets',1027,0,506,1024],
  curtain:['doors',1,0,623,1254], door:['doors',630,0,623,1254],
  ajar:['ret',1,0,623,1254], apartment:['ret',630,0,623,1254],
  pass:['prop',13,42,392,329], fish:['prop',427,59,399,303], tin:['prop',842,91,406,285],
  sheets:['prop',12,460,390,333], frame:['prop',425,473,406,274], ticket:['prop',836,502,409,230],
  key:['prop',465,840,317,395],
  inspect:['act',43,15,561,590], invite:['act',718,15,532,589],
  tail:['act',50,650,547,587], glasses:['act',663,749,564,395],
  lifted:['pair',167,6,300,630], march:['pair',667,36,545,574],
  pillow:['pair',40,677,564,527], hug:['pair',704,635,506,578],
  tired:['kun',73,15,502,562], happy:['kun',642,18,576,557],
  shock:['kun',53,627,543,580], sleep:['kun',695,641,500,577],
  sofa:['home',13,112,421,266], bag:['home',503,40,307,339], quilt:['home',4,495,430,330],
  cat:['friday',9,31,288,287], smug:['friday',344,41,290,290], jump:['friday',13,350,320,312], nap:['friday',358,409,294,231],
  boss:['white',29,40,272,269], gasp:['white',31,342,274,273], wave:['white',336,342,272,273]
}
const sets = {2:'lift',3:'diner',4:'curtain',5:'train',6:'door'}
const medal = {2:'lifted',3:'fish',4:'gasp',5:'pillow',6:'hug'}
const ink='#163433', cream='#fff4d7', honey='#ffbf61'
const clamp = (v,a,b)=>Math.max(a,Math.min(b,v))
const tau = Math.PI*2
function mealPose(ms,previous='a') {
  const u=ms%3600/3600
  const cos=Math.cos(tau*u)
  return {x:360-143*cos, pick:Math.abs(cos)<1e-7?previous:cos>0?'a':'b'}
}
function paint(canvas,art,n,path,options={}) {
  const {age=2000,clock=0,still=false,held='',mode='play',variant='a',meal=mealPose(0),hint=false}=options
  const ctx=canvas.getContext('2d')
  const w=720,H=mode==='play'?1440:1280
  const book=stories[n], shot=book.states[path], first=path[0], last=path[1]
  const gold=book.colors[1]
  const rest=still?1:clamp(age/420,0,1)
  const jump=still?0:Math.sin(Math.PI*rest)*(1-rest*.42)
  const hover=still?0:Math.sin(clock/440)*5
  const pushed=i=>held===i?9:0
  function group(x,y,rad,draw) {
    if(![x,y,rad].every(Number.isFinite))throw Error('A storyboard pose needs numeric coordinates')
    ctx.save();ctx.translate(x,y);ctx.rotate(rad);draw();ctx.restore()
  }
  function part(name,x,y,width,height,angle=0) {
    const [img,sx,sy,sw,sh]=cuts[name]
    const h=height||width*sh/sw
    group(x,y,angle,()=>ctx.drawImage(art[img],sx,sy,sw,sh,-width/2,-h/2,width,h))
  }
  function box(x,y,width,height,r,fill,stroke,b=2){
    ctx.beginPath();ctx.roundRect(x-width/2,y-height/2,width,height,r)
    if(fill){ctx.fillStyle=fill;ctx.fill()}
    if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=b;ctx.stroke()}
  }
  function shade(x,top,bottom,colors) {
    const g=ctx.createLinearGradient(0,top,0,bottom)
    colors.forEach((color,i)=>g.addColorStop(i/(colors.length-1),color))
    ctx.fillStyle=g;ctx.fillRect(0,top,x,bottom-top)
  }
  function oval(x,y,rx,ry,color){
    ctx.fillStyle=color;ctx.beginPath();ctx.ellipse(x,y,rx,ry,0,0,tau);ctx.fill()
  }
  function glow(x,y,r,color){
    const g=ctx.createRadialGradient(x,y,0,x,y,r)
    g.addColorStop(0,color);g.addColorStop(1,'#ffba5300')
    oval(x,y,r,r,g)
  }
  function floor(x,y,width) {
    ctx.save();ctx.translate(x,y);ctx.scale(1,.135)
    const g=ctx.createRadialGradient(0,0,0,0,0,width/1.4)
    g.addColorStop(0,'#210c0bf0');g.addColorStop(.58,'#28120d7a');g.addColorStop(1,'#15090900')
    oval(0,0,width*.78,width*.78,g);ctx.restore()
  }
  function stand(name,x,y,width,r=0,up=0){
    floor(x,y-3,width*.82)
    const [, , ,sw,sh]=cuts[name]
    part(name,x,y-.5*width*sh/sw-up,width,null,r)
  }
  function text(t,x,y,size,color=cream,max=600,kind='Cast',shadow=0) {
    ctx.save();ctx.font=(kind==='Ticket'?'400 ':'800 ')+size+'px '+kind+', "PingFang SC", sans-serif'
    ctx.textAlign='center';ctx.textBaseline='middle'
    const scale=Math.min(1,max/Math.max(1,ctx.measureText(t).width))
    ctx.translate(x,y);ctx.scale(scale,scale)
    if(shadow){ctx.shadowColor='#090d12d9';ctx.shadowBlur=shadow;ctx.shadowOffsetY=4}
    ctx.fillStyle=color;ctx.fillText(t,0,0);ctx.restore()
  }
  function heading(line,y,size=76,max=608) {
    const [a,b='']=line.split('|')
    ctx.save();ctx.font='400 '+size+'px Ticket, "PingFang SC", sans-serif'
    ctx.textAlign='left';ctx.textBaseline='middle';ctx.lineJoin='round'
    const aw=ctx.measureText(a).width,bw=ctx.measureText(b).width
    const width=aw+bw+(b?5:0),scale=Math.min(1,max/width)
    ctx.translate(360,y);ctx.rotate(-.028);ctx.scale(scale,scale)
    let x=-width*.5
    for(const [t,col] of [[a,cream],[b,gold]]){
      ctx.lineWidth=10;ctx.strokeStyle='#23180fcc';ctx.strokeText(t,x,6)
      ctx.lineWidth=6;ctx.strokeStyle='#191816c4';ctx.strokeText(t,x,0)
      ctx.fillStyle=col;ctx.fillText(t,x,0)
      x+=ctx.measureText(t).width+5
    }
    ctx.restore()
  }
  function label(t,x,y,W=155,size=32,bg='#ffdb91',c='#442919',rot=0){
    group(x,y,rot,()=>{
      box(0,3,W,54,12,'#412117a0');box(0,0,W,52,11,bg,'#ffeabd91')
      text(t,0,0,size,c,W-16)
    })
  }
  function nameTag(t,x,y,width=122,r=0){
    group(x,y,r,()=>{
      part('pass',0,0,width)
      text(t,0,width*.078,width*.235,ink,width*.77)
    })
  }
  function knot(x,y,w=1) {
    group(x,y,-.22,()=>{
      ctx.scale(w,w)
      ctx.strokeStyle='#90190e';ctx.lineWidth=11;ctx.lineCap='round'
      for(const color of ['#871c0c','#ee4930']){
        ctx.strokeStyle=color
        ctx.beginPath()
        ctx.moveTo(-15,32);ctx.quadraticCurveTo(-12,14,0,0)
        ctx.bezierCurveTo(42,-47,49,21,0,0)
        ctx.bezierCurveTo(-36,-37,-47,14,0,0)
        ctx.quadraticCurveTo(6,26,25,28);ctx.stroke()
        ctx.lineWidth=6
      }
      oval(0,0,10,9,'#c72b13');oval(-2,-3,5,3,'#ff8966')
    })
  }
  function ticket(x,y,width,word,line='',rad=0,punched=false){
    group(x,y,rad,()=>{
      part('ticket',0,0,width)
      text(word,-width*.026,line?-width*.066:0,width*.154,'#692817',width*.65)
      if(line)text(line,-width*.026,width*.083,width*.09,'#1e403f',width*.65)
      // Fill the decorative eyelet on the printed stock. Only a checked ticket gets a dark punch.
      oval(width*.389,width*.009,width*.044,width*.042,'#b73d1c')
      if(punched) {
        oval(width*.385,0,width*.054,width*.054,'#ffdaa0')
        oval(width*.385,0,width*.044,width*.044,'#102424')
      }
    })
  }
  function badgeCard(t,x,y,rot=0) {nameTag(t,x,y,142,rot)}
  function setting(){
    if(mode==='icon'){
      ctx.fillStyle=book.colors[0];ctx.fillRect(0,0,720,720);glow(350,390,570,'#ff9b4760')
      part(medal[n],360,n===2?400:410,n===2?332:n===3?630:648,null,n===3?-.16:0)
      return
    }
    const inside=last==='c'&&(still||age>=650)
    const stage=mode==='play'&&n===6&&last?(inside?'apartment':'ajar'):sets[n]
    const [, , ,sw,sh]=cuts[stage],h=720*sh/sw
    const dy=mode==='play'?(n===3?0:n===6?(inside?-69:-145):n===4?-115:-92):n===6?-157:-113
    ctx.fillStyle='#0a191d';ctx.fillRect(0,0,w,H)
    part(stage,360,h*.5+dy,720,h)
    if(h+dy<H)shade(w,h+dy-220,h+dy,['#0a191d00','#0a191d3a','#0a191d'])
    if(n===5&&!still){
      for(let i=0;i<27;i++){
        let x=94+(i*81.5+clock*.022)%524,y=283+(i*52+clock*.026)%385
        oval(x,y,i%3+1,i%3+1,'#f8f7ed88')
      }
    }
    shade(720,0,540,['#07161738','#07161721','#071518a0','#07151800'])
    shade(720,H-.35*H,H,['#21140b00','#130f0c61','#10161ac4','#08171bf5'])
  }
  function caption(){
    const y=mode==='play'?282:304
    text('小困剧场   /   0'+n,360,y-34,24,'#ffe2ad',405,'Cast',6)
    const line=n===2&&!path&&variant==='b'?'我的包比我|先转正':shot.title
    heading(line,y+54)
    const subtitle=hint?badgePrompt:n===3&&!path&&still?mealPrompt:shot.sub
    text(subtitle,360,y+142,37,cream,590,'Cast',9)
  }
  function elevator(){
    const choseBag=first==='b'
    if(!last){
      const up=choseBag?26+jump*44:0
      if(hint){
        glow(222,846,226,'#ffbb46bb')
        glow(503,846,226,'#ffbb46bb')
      }
      stand(choseBag?'shock':path?'inspect':'tired',226,985,251,choseBag?-.06:.012,up-pushed('a'))
      stand('bag',507,985,206,path==='a'?-.09:0,hover*1.3+(choseBag?42:0)-pushed('b'))
      if(!path){
        glow(360,563,148,'#ffb45a4d')
        nameTag('员工',360,560+hover+pushed('hint'),195,-.08+hover*.004)
        if(hint){
          for(const x of [220,508]){
            group(x,655+hover,0,()=>{
              ctx.lineCap='round';ctx.lineJoin='round'
              ctx.lineWidth=12;ctx.strokeStyle='#ffd381'
              ctx.beginPath();ctx.moveTo(-19,-11);ctx.lineTo(0,6);ctx.lineTo(19,-11);ctx.stroke()
            })
          }
        }
      }else{
        const x=choseBag?503:226
        const arrive=1-(1-clamp(age/270,0,1))**3
        const travel=still?1:arrive
        badgeCard('员工',360+(x-360)*travel,552+(356-(choseBag?42:0))*travel,.03+.13*jump)
        label('随身物品',choseBag?217:514,920-up,176,34,'#ffe3a9','#36200f',-.06)
        label('背面还有字',360,566,208,29,'#154146',cream,-.035)
      }
      return
    }
    if(path==='ba'){
      stand('lifted',360,983,224,-.09+.002*hover,20+jump*22+hover)
      label('员工',527,613,108,31,'#a6e1c3',ink,.07)
      label('随身物品',147,851,164,31,'#ffe8bb',ink,-.08)
    }else if(path==='aa'){
      stand('march',352,974,428,-.045,jump*20)
      glow(116,611,88,'#ffbe4799')
      label('18 ↑',117,610,104,32,'#ffbd5e',ink,-.12)
    }else{
      stand('happy',237,977,260,-.03,jump*22)
      stand('bag',501,974,208,.048,jump*45)
      badgeCard(choseBag?'家属':'员工',228,917,-.045)
      badgeCard(choseBag?'员工':'家属',496,917,.09)
      label('可带一名家属',360,548,270,32,'#17474a',cream,.015)
    }
  }
  function mealScene(){
    if(!path){
      const x=still?360:meal.x
      for(const [i,k,spot,t] of [['a','fish',217,'鱼饼'],['b','sheets',503,'加班单']]){
        const active=still||i===meal.pick
        if(active)glow(spot,630,167,'#ffb83688')
        part(k,spot,612+(active?hover:6),active?191:163,null,i==='a'?-.11:.075)
        label(t,spot,740,146,32,active?'#ffcf74':'#254343',active?ink:cream)
      }
      if(!still){
        box(360,837,362,10,5,'#140f0e88','#ffd59970')
        oval(x,837,15,15,'#ffd27d')
      }
      stand('tin',x,975,193,0,-pushed('m'))
      return
    }
    const fish=first==='a', food=fish?'fish':'sheets'
    if(!last){
      stand('smug',198,959,230,.03,-pushed('a'))
      stand('bag',528,955,209,-.05,-pushed('b'))
      part('tin',360,672,185)
      part(food,360+(fish?-143:143)*(1-rest),599-122*(1-rest)+hover,142,null,fish?-.11:.04)
    }else if(last==='a'){
      stand('tin',353,984,333)
      part(food,399,808,231,null,-.06)
      part(fish?'tail':'nap',336,fish?657-jump*26:692-jump*48,fish?326:376,null,fish?.035:-.055)
      if(!fish)label('全勤',489,863,121,32,'#ac2e1e',cream,.1)
    }else{
      stand('bag',357,969,323,-.055,jump*20)
      if(fish)part('fish',459,779-jump*72,167,null,.28)
      else label('已消化',360,532-jump*42,166,33,'#d6efd1',ink,.08)
    }
  }
  function album(p,frontOnly=false){
    const wide=p[0]==='b', old=p[1]==='b'
    const w=wide?557:307,h=wide?356:450
    group(wide?360:p?360:322,737,frontOnly?-.045:jump*.035,()=>{
      box(0,0,w*.84,h*.77,11,old?'#9c7551':'#244444')
      ctx.save()
      ctx.beginPath();ctx.rect(-w*.397,-h*.32,w*.794,h*.645);ctx.clip()
      ctx.translate(-w*.397,0)
      shade(w*.794,-h*.31,h*.31,['#16313655','#ffffff00'])
      ctx.translate(w*.397,0)
      if(old)ctx.globalAlpha=.88
      if(wide){
        part('wave',-132,-3,158)
        part(p==='ba'?'nap':'smug',0,p==='ba'?47:5,p==='ba'?189:131)
        if(old){
          part('sheets',136,66,126)
          nameTag('小困',139,-20,137,-.03)
        }else part('happy',145,0,142)
        part('bag',-55,53,106,null,-.12)
      }else if(p){
        if(!last)part('gasp',0,-63,161,null,-.08)
        else{
          part('glasses',0,-74,164,null,.025+hover/157)
          if(!old){
            glow(31,-95,23+21*jump,'#fffbddeb')
            oval(30,-96,5,5,'#fffbea')
          }
        }
        part('cat',-36,63,139)
        if(old)nameTag('小困',52,44,122,-.04)
        else part('tired',47,59,134)
        part('bag',21,110,95,null,.03)
      }else{
        part('boss',3,-48,185)
        part('cat',-43,77,119)
        part('tired',48,78,123)
      }
      ctx.restore()
      if(wide)part('frame',0,0,w,h,!last?(1-rest)*.5*Math.PI:0)
      else part('frame',0,0,h,w,Math.PI/2)
      if(p.length===2){
        if(!old)nameTag('小困',w*.49,h*.28,82,.21)
        label(old?'去年':'今年',0,h*.45,130,30,old?'#ffe2ac':'#cbebcf',ink,-.045)
        if(old)knot(-w*.346,-h*.32,.7)
      }
    })
    if(!p)stand('bag',548,977,137,.07,hover)
  }
  function rail(){
    if(!first){
      ticket(270,623+hover,341,'12A','靠窗',-.157)
      ticket(448,764-hover,341,'12A','靠窗',.107)
      stand('shock',241,996,170,-.04,-pushed('a'))
      stand('bag',484,991,145,.04,hover)
    }else if(!last){
      ticket(270+90*rest,623-46*rest,341,'12A','去年 · 未检',-.157+.131*rest)
      ticket(448-88*rest,765+22*rest,341,'12A','今年 · 已检',.107-.087*rest,true)
      knot(189,691,.84)
      part('tired',209,902,134)
      part('bag',505,902,124)
    }else{
      stand('sofa',360,987,476)
      if(last==='a')stand('pillow',360,855,366,-.027,jump*17)
      else{
        stand('happy',293,851,251,-.04,jump*21)
        stand('bag',456,850,160,.07,jump*27)
      }
    }
  }
  function threshold(){
    if(!path){
      stand('tired',202,987,235,-.04)
      stand('bag',494,988,246,.025+hover*.009,-pushed('a'))
      glow(500,900,58,'#ffdf8c9d')
      return
    }
    if(!last){
      ticket(225,596,293,'12A','去年 · 未检',-.092)
      part('sheets',478,594,176,null,.09)
      label('去年·加班',485,601,163,29,'#f8dcb0','#6a2c18',.09)
      glow(213,856,160,'#ffcb6355')
      stand('key',209+270*(1-rest),972,191,.6*(1-rest)-.17,jump*97-pushed('a'))
      stand('bag',506,976,223,.018,-pushed('b')+jump*27)
      nameTag('工牌',524,924+pushed('c')+hover,144,-.083+hover*.008)
      return
    }
    if(path==='aa'){
      stand('invite',252,976,295,-.02,jump*15)
      stand('bag',512-42*rest,981,170,.05,jump*11)
      stand('sheets',562,987,107)
      part('key',172,902,99,null,-.24)
    }else if(path==='ab'){
      stand('hug',363,955,381,.01,jump*24)
      stand('cat',144,985,138)
      stand('sheets',533,985,110)
    }else if(!still&&age<650){
      // Show the work getting left outside before cutting to the sofa.
      stand('invite',226,972,283,-.04,jump*16)
      stand('bag',500-56*rest,938,188,.019,22*jump)
      part('sheets',547,925,147,null,.16)
      nameTag('工牌',505+42*rest,845+77*rest-80*jump,127,.06+.12*jump)
    }else{
      stand('sofa',360,958,427)
      stand('happy',285,823,226,-.1)
      stand('bag',455,826,139,.012)
      label('家属',456,795,100,31,'#ffe6a1',ink,.08)
    }
    if(last!=='c'){
      const x=path==='aa'?464:360
      nameTag('工牌',x,931,95,.08+.05*hover)
    }
  }
  function trace(){
    const y=1148
    if(n===2){
      ticket(326,y,123,'餐券','',-.126)
      ticket(394,y+4,123,'餐券','',.098)
      knot(455,y-12,.48)
    }else if(n===3){
      part('tin',360,y,122)
      part('fish',360,y-19,78)
      knot(399,y,.51)
    }else if(n===4){
      ticket(329,y,122,'12A','',-.14)
      ticket(399,y,122,'12A','',.14)
      knot(350,y+8,.43)
    }else if(n===5)part('key',362,y,76,null,-.42)
    else knot(360,y,.94)
    text(traces[n],360,1238,29,cream,590,'Cast',4)
  }
  function control(x,y,labelText,key,fat,wide=230){
    const h=91,dy=pushed(key)
    const face=ctx.createLinearGradient(0,y-h*.5,0,y+h*.5)
    face.addColorStop(0,fat?'#ffde98':'#24585b');face.addColorStop(1,fat?'#ffb854':'#123537')
    box(x,y+10,wide,h,49,'#2c120eb8')
    box(x,y+6,wide,h,49,fat?'#b86520':'#071f22')
    box(x,y+dy,wide,h,49,face,fat?'#ffe4a2':'#86aca1',2)
    text(labelText,x,y+dy-1,39,fat?'#442412':cream,wide-30)
  }
  function actions(){
    const actions=last?[n===2?'重发工牌':'从头来','换个做法']:
      n===3&&!path&&still?['拿鱼饼','拿单子']:shot.actions
    if(actions.length===1)control(360,1049,actions[0],n===3?'m':'a',true,334)
    else{
      control(232,1049,actions[0],last?'restart':'a',last?false:true)
      control(488,1049,actions[1],last?'undo':'b',true)
    }
  }
  function poster(){
    text('小困剧场   /   0'+n,360,256,31,cream,480,'Cast',7)
    const line=book.cover[0]
    heading(line,353,99,625)
    if(n===2){
      stand('lifted',361,966,267,-.065)
      label('员工',545,562,127,37,'#b5e9c5',ink,.052)
      label('随身物品',153,825,191,37,'#ffe4a5',ink,-.105)
    }
    if(n===3){
      stand('smug',251,881,298,.087)
      stand('tired',467,881,279,-.037)
      part('fish',271,534,233,null,-.18)
      part('sheets',469,530,197,null,.14)
      stand('tin',359,968,260)
    }
    if(n===4)album('',true)
    if(n===5){
      ticket(256,565,289,'12A','靠窗',-.17)
      ticket(467,566,286,'12A','靠窗',.119)
      stand('pillow',360,974,413,-.018)
    }
    if(n===6){
      stand('hug',369,947,420,.035)
      stand('key',184,960,144,-.26)
    }
    text(book.cover[1],360,1034,38,cream,530,'Cast',9)
  }
  ctx.save()
  const unit=canvas.width/w
  ctx.setTransform(unit,0,0,unit,0,mode==='crop'?-160*unit:0)
  ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high'
  setting()
  if(mode==='play'){
    caption()
    if(n===2)elevator()
    if(n===3)mealScene()
    if(n===4)album(path)
    if(n===5)rail()
    if(n===6)threshold()
    actions()
    if(last)trace()
  }else if(mode!=='icon')poster()
  ctx.restore()
}
