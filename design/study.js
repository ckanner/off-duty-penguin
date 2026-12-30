// Design-only artboards. These are fixed compositions, no game rule or SDK dependency.
const ids = ['first','home','both','bag','second','sleep','voice']
const boards = ['first','crack','home','both','bag','second','sleep','voice']
const art = {}
const cuts={
 tired:['characters',73,15,502,562], happy:['characters',642,18,576,557],
 shock:['characters',53,627,543,580], sleep:['characters',695,641,500,577],
 sofa:['props',22,164,601,370], bag:['props',720,67,437,475],
 quilt:['props',4,712,615,472], voice:['props',634,770,602,351],
 ice:['ice',16,54,1478,936], aside:['words',576,1980,296,136]
}
function board(el,key,mask=false,offset=0,origin='home',take=null){
 const c=el.getContext('2d')
 const aim=key==='first'||key==='second'||key==='crack'
 const second=key==='second',end2=key==='sleep'||key==='voice'
 const sprite=(what,x,y,w,r=0)=>{
   const [src,l,t,a,b]=cuts[what],h=w*b/a
   c.save();c.translate(x,y);c.rotate(r)
   c.drawImage(art[src],l,t,a,b,-w/2,-h/2,w,h);c.restore()
 }
 const oval=(x,y,w,h,color)=>{
  c.beginPath();c.ellipse(x,y,w,h,0,0,Math.PI*2);c.fillStyle=color;c.fill()
 }
 const star=(x,y,s,color='#ffe598')=>{
  c.beginPath()
  for(let j=0;j<8;j++){
    const z=j*Math.PI/4,l=j%2?s*.23:s
    c.lineTo(x+Math.cos(z)*l*.86,y+Math.sin(z)*l)
  }
  c.closePath();c.fillStyle=color;c.fill()
 }
 const bubble=(x,y,w)=>{
  sprite('voice',x,y,w)
  c.drawImage(art.words,436,1872,436,108,x-.16*w,y-w*.17,w*.67,w*.17)
  ;[.07,.15,.225,.12,.18,.08].forEach((h,i)=>{
    c.fillStyle='#0c6049';c.fillRect(x+(-.34+.042*i)*w,y-w*.076-h*w/2,w*.024,w*h)
  })
 }
 const fill=(x,y,w,h,r,color)=>{
  c.beginPath();c.roundRect(x,y,w,h,r);c.fillStyle=color;c.fill()
 }
 const couch=(x,y,w)=>{
   oval(x,y+w*.277,w*.51,w*.076,'#200f0a44');oval(x,y+w*.28,w*.419,w*.045,'#27100655')
   sprite('sofa',x,y,w)
 }
 function button(x,y,w,k){
   fill(x-w/2,y-41,w,88,44,k?'#a9481d':'#081d24')
   fill(x-w/2,y-46,w,86,43,k?'#ffe2ac':'#97b8bc')
   fill(x-w/2,y-42,w,82,41,k?'#ffbc68':'#174452')
   c.drawImage(art.words,k%2*436,1764+(k>1?108:0),436,108,x-109,y-27,218,54)
 }
 c.save()
 if(take)c.translate(-144,-507)
 else c.scale(el.width/720,el.height/1560)
 if(aim)c.drawImage(art.room,0,0,720,1560)
 else c.drawImage(art.room,-177,-758,1074,2320)
 const shade=c.createLinearGradient(0,850,0,1480)
 shade.addColorStop(0,'#061e2600');shade.addColorStop(1,'#04131cc7')
 c.fillStyle=shade;c.fillRect(0,850,720,710)
 const title=ids.indexOf(key==='crack'?'first':key)
 c.drawImage(art.words,0,252*title,872,252,144,aim?262:303,432,125)
 if(aim){
   const sx=360+(second?44:-40)+offset
   couch(sx,1001,219)
   if(second){
    sprite('tired',sx,950,141)
    // Keep the left caption with the source of the message, away from the cue.
    if(origin==='home'){
      for(const x of [179,191]) {
        c.beginPath();c.moveTo(x,525);c.lineTo(x+8,542);c.strokeStyle='#ffcf8e';c.lineWidth=5;c.stroke()
      }
    } else sprite('bag',origin==='both'?269:215,636,74,origin==='both'?-.03:-.68)
    bubble(269,579,170);
    const row=['home','both','bag'].indexOf(origin)
    c.drawImage(art.words,0,1980+row*96,576,96,151,695,236,39)
    sprite('quilt',458,577,176,-.08)
    star(392,470,15);star(524,655,10)
   }else{
    const split=key==='crack'?1:0
    if(!split){
      fill(171,460,379,239,51,'#6fceff42')
      for(let b=0;b<32;b++)oval(205+(b*33)%316,495+(b*23)%170,b%4+1,b%4+1,'#bcedfc44')
    }
    sprite(split?'shock':'tired',304,575+split*136,190,split?-.09:0)
    sprite('bag',459,620+split*136,111,split?.13:0)
    if(!split){
     const tint=c.createLinearGradient(270,462,500,677)
     for(const [stop,tone] of [[0,'#ade9ff30'],[.26,'#ffffff06'],[.27,'#bcf9ff30'],[.39,'#ffffff0d'],[.68,'#defeff00'],[1,'#b2eafe44']])tint.addColorStop(stop,tone)
     fill(170,454,380,243,56,tint)
     sprite('ice',360,578,424)
    }else for(let j=0;j<35;j++){
     const u=j*2.4
     c.save();c.translate(360+Math.sin(u)*(90+j%7*22),573+Math.cos(u)*(55+j%9*17));c.rotate(j)
     c.beginPath();c.moveTo(0,-10);c.lineTo(7,-3);c.lineTo(-3,14+j%7);c.lineTo(-6,1)
     c.closePath();c.fillStyle=j%2?'#95dffcaa':'#d9fbffcf';c.fill();c.restore()
    }
    star(181,509,17,'#d6f9ff');star(541,623,14,'#fff9d7')
   }
   if(key!=='crack'){
    const guide=second?458:304
    if(!second)sprite('aside',360,773.5,333)
    const base=second?803:885
    for(let j=0;j<(second?3:2);j++)oval(guide,base-15-j*(second?22:17),3,3,'#fff1caa0')
    c.beginPath();c.moveTo(guide-12,base);c.lineTo(guide,base+11);c.lineTo(guide+12,base);c.strokeStyle='#ffce75';c.lineWidth=6;c.lineJoin='round';c.stroke()
   }
 }else{
   // Three close-ups in a locked camera, independent of the runtime timeline.
   const land=take==='land',turn=take==='turn',hold=!land&&!turn
   const x=key==='bag'?440:360
   couch(x,824,key==='bag'?259:372)
   if(key==='bag'){
    sprite('bag',433,land?773:turn?745:756,157,land ? .13 : turn ? -.14 : -.025)
    if(turn)star(449,746,22,'#fff5bd')
    oval(264,938,113,19,'#3c15155e')
    sprite(hold?'tired':'shock',land?294:264,land?832:turn?854:868,195,land?-.42:turn?-1.02:-1.22)
   }else if(key==='both'){
    sprite(land?'happy':'tired',turn?278:288,land?762:751,215,turn?-.24:-.13)
    sprite('bag',turn?433:454,turn?772:791,139,turn?-.14:.1)
    if(turn)star(446,768,17)
   }else if(key==='home'){
    sprite(land?'shock':turn?'tired':'happy',360,land?735:707,land?251:turn?240:299,turn ? .09 : 0)
    if(land)sprite('bag',528,641,93,1.12)
    if(hold){star(200,612,23);star(530,651,15);star(480,556,11)}
   }else if(key==='sleep'){
    sprite(land?'tired':'sleep',360,turn?735:726,264,turn ? .115 : .04)
    sprite('quilt',360,turn?803:land?859:841,289,turn?-.06:0)
    if(hold){star(222,574,21);star(493,521,13);star(466,546,8)}
   }else{
    sprite(land?'sleep':'shock',360,turn?698:730,263,turn?-.11:-.04)
    bubble(366,turn?829:849,292)
    if(turn){star(496,618,19);star(519,653,10)}
   }
   if(end2)button(360,1092,288,2)
   else{button(242,1092,176,0);button(466,1092,210,1)}
 }
 if(mask){
  c.fillStyle='#000a13a1'
  for(const p of [[0,0,720,234],[0,1170,720,390],[0,234,144,936],[576,234,144,936]])c.fillRect(...p)
  c.strokeStyle='#ffe999';c.lineWidth=2;c.setLineDash([12,8]);c.strokeRect(144,234,432,936)
 }
 c.restore()
}
const stage=document.querySelector('#stage')
let screen='first', origin='home'
const info={
 first:'第一幕　·　沙发滑到左侧，才会只接到企鹅。点画面演示开冰，或直接选其他结局。',
 crack:'松手后　·　锁住刚才看见的落点。这里只展示拆开的中间帧，点击再往下看。',
 home:'惊一下，往门口看一眼。确定包飞出去了，才敢举起两只翅膀。',
 both:'笑早了。包往里挪了一下，挤掉半个笑容。企鹅收起翅膀，盯着它。',
 bag:'包比我先下班。企鹅摔懵了，听到咔哒一声，瞟一眼包，再看镜头。',
 second:'第二幕　·　换边接被子。点画面演示入睡，点「接语音」看另一种结局。',
 sleep:'把被角拉到下巴，呼出一口气。星光暗示这次终于睡着了。',
 voice:'还闭着眼睛就把语音当被子抱了。波形跳动，企鹅惊醒，手里还抱得紧紧的。'
}
function show(key){
 screen=key
 if(['home','both','bag'].includes(key))origin=key
 if(key==='first')origin='home'
 document.querySelector('#origins').hidden=key!=='second'
 document.querySelector('input[value="'+origin+'"]').checked=true
 board(stage,key,document.querySelector('#mask').checked,0,origin)
 const acts=document.querySelector('.acts')
 acts.hidden=!['home','both','bag','sleep','voice'].includes(key)
 if(!acts.hidden)acts.querySelectorAll('canvas').forEach((el,i)=>board(el,key,false,0,origin,['land','turn','hold'][i]))
 document.querySelector('#note').textContent=info[key]+(key==='second'?' 前情回应「'+penguinReplies[origin]+'」。':'')
 document.querySelectorAll('[data-key]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.key===key)))
 document.querySelector('#num').textContent='0'+(boards.indexOf(key)+1)+' / 08'
 document.querySelector('#walk').hidden=!(key==='first'||key==='second'||key==='crack')
 document.querySelector('#repeat').hidden=!['home','both','bag'].includes(key)
 document.querySelector('#bonus').hidden=document.querySelector('#repeat').hidden
 document.querySelector('#finish').hidden=!['sleep','voice'].includes(key)
}
window.ready=Promise.all(['characters','props','room','ice'].map(async k=>{
 const image=new Image()
 image.src='raw/'+k+'.png'
 await image.decode()
 art[k]=image
})).then(async()=>{
 await loadType()
 const update=()=>{
   const alt=document.querySelector('#alt').checked
   art.words=typeset(alt)
   document.querySelector('#bonus').setAttribute('aria-label',alt?'躲开语音':'接被子')
 }
 update()
 document.querySelector('#large').onchange=()=>stage.scrollIntoView({block:'start'})
 document.querySelector('#alt').onchange=()=>{update();show(screen)}
 document.querySelectorAll('[name=origin]').forEach(input=>input.onchange=()=>{origin=input.value;show('second')})
 document.querySelectorAll('[data-key]').forEach(b=>b.onclick=()=>show(b.dataset.key))
 document.querySelector('#mask').oninput=()=>show(screen)
 document.querySelector('#walk').onclick=()=>show(screen==='first'?'crack':screen==='second'?'sleep':'home')
 document.querySelector('#repeat').onclick=document.querySelector('#finish').onclick=()=>show('first')
 document.querySelector('#bonus').onclick=()=>show('second')
 show(boards.includes(location.hash.slice(1))?location.hash.slice(1):'first')
 return true
})
