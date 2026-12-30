// Independent contact-sheet player. No runtime game state or platform SDK.
const catalog = ['沙发只有一张','奶茶算谁的','终稿又长了一版','闹钟也想请假','谁在早会打呼','这个章算谁的','沙发还只有一张']
const slates = ['19:00','19:03','21:30','22:18','06:59','07:00','07:01','18:20']
const cards = [
 ['接住我','别接活','等沙发到脚下，点一下','我都下班了，包怎么还跟着我？','接包','接企鹅','bag','home'],
 ['接被子','别接语音','门锁了，群没退。','被子像一条巨大的语音。接错后他还以为自己抱对了。','听语音','接被子','voice','sleep'],
 ['谁回了','收到','明早七点，谁回谁讲。','小困的奶茶刚送到，周五已经在盯群里的红点。杯子和红点分给两位演员。','碰红点','拿奶茶','red','tea'],
 ['救猫','还是稿','周五，爪下留稿！','夹子下面露出一张休假申请。先救下哪个，另一个就被压到桌子底下。','先抢稿','先抱猫','file','paw'],
 ['闹钟','塞哪儿','六点五十九，别叫醒它。','周五不肯从被子里出来。钟朝被角滑，公文包也开嘴来接。','塞包里','藏被里','ring','hush'],
 ['白总','睡着了','你来主持这场早会。','昨天回收到的那位，今天工牌上写着主持。白总的眼镜越滑越低，大家等着他说两句。','播语音','盖被子','play','tuck'],
 ['盖个章','就下班','盯准休假单。','桌上的两张单只差一个印。帮白总盖被子，值班的包会把加班单偷偷换到另一边。','盖加班','盖休假','work','leave'],
 ['最后','一张沙发','这一次，给谁留座？','傍晚天台。第一集被挤走的企鹅把沙发拉回来。刚才盖的章决定今天能选什么。','给猫坐','一起挤','carpet','share']
]
const ending = {
 home:['准点','下班','包，自己打车回去。','企鹅先瞟一眼门外，确认公文包走远才举起双翅。'],
 both:['工作也','跟来了','它说只占我五分钟。','先张开翅膀，再让出半个身位。最后一集，这个动作会倒过来。'],
 bag:['只有工作','躺平了','包睡沙发，我睡地毯。','小困翻过来望着你。停一拍，包扣轻响。'],
 voice:['差一秒','就睡着了','抱紧老板的 59 秒语音。','绿光跳起来，小困睁眼。听清这条语音还要等到明天。'],
 sleep:['今晚','已关机','语音 59 秒，我睡 8 小时。','被角拉到下巴。不到两个半小时，猫先醒了。'],
 tea:['猫回了','收到','明早七点，周五主讲。','奶茶收进小困怀里，猫把红点拍扁。叮，周五有了第一份工作。'],
 red:['我回了','收到','猫喝奶茶，我开早会。','小困只想戳吸管，手已经回完消息。工牌套在他自己脖子上。'],
 file:['终稿','第十九版','猫走一步，稿改一版。','猫弹开，纸页从胳膊底下冒出来。被猫踩过的第十八版又长大了一岁。'],
 paw:['审批人','周五','休假单上有个爪印。','周五从胸口露出一只爪，正好按在批准处。这一爪留到第六集再用。'],
 ring:['包比我','敬业','它从六点五十九就上班。','闹钟进了包，锁扣跟着铃铛连跳两下。猫和小困同时离地。'],
 hush:['闹钟也','睡了','被子底下，七点没响。','被子鼓起，铃声闷住了。白总还不知道现在几点。'],
 play:['他说','散会','先打了 58 秒呼噜。','气泡鼓起两次，眼镜一歪。他真的只说了两个字。'],
 tuck:['白总','睡吧','公文包说它接着讲。','递过棉被，白总睡得更沉。公文包爬上桌，把公章举了起来。'],
 leave:['批准','休假','今天比太阳下班早。','章弹起，申请单慢慢落在主持人面前。下班这件事，居然成了。'],
 rescue:['猫批的','也算','周五替你翻了案。','红印落错纸了。周五亮出第三集那张爪印，把加班单盖住。'],
 work:['今晚','值班','谁回收到，谁留下。','金扣朝着主持人一响，值班条落在第二集那块工牌上。'],
 carpet:['地毯','自愿的','这次是我把沙发让给它。','第一集同一个机位。猫在沙发上睡着，小困主动往地上一坐。'],
 all:['全员','散会','那两个字，这次听清了。','绿色语音从天边飞过，没人伸手。它在身后变成一颗小星星。'],
 guest:['再挤','一位','白总带着被子来还人情。','小困让出最暖的位置。白总把上次借走的被子盖在三个人身上。'],
 lost:['今日彻底','失联','有奶茶，有猫，有被子。','杯底剩最后一颗珍珠。包悄悄吞下最后一个红点，今晚没有人需要回话。'],
 duty:['谁回','谁值班','昨天那句收到，算数了。','主持人抱着稿子。身旁的同事在自己的值班表上打起了呼噜。'],
 hired:['工牌','归包','它终于等到了编制。','主持人解下胸牌挂到公文包上。它一个人蹦回办公室，打卡比谁都快。']
}

const $=id=>document.getElementById(id)
const canvas=document.querySelector('canvas'), c=canvas.getContext('2d'), images={}
const clips={
 aside:['words',576,1980,296,136],
 tired:['characters',73,15,502,562],happy:['characters',642,18,576,557],shock:['characters',53,627,543,580],sleep:['characters',695,641,500,577],
 sofa:['old',22,164,601,370],bag:['old',720,67,437,475],quilt:['old',4,712,615,472],voice:['old',634,770,602,351],ice:['ice',16,54,1478,936],
 cat:['friday',17,58,531,529],smug:['friday',635,76,535,535],jump:['friday',24,645,590,576],nap:['friday',660,754,542,426],
 boss:['bai',57,78,533,526],snore:['bai',673,80,534,530],gasp:['bai',62,670,535,535],wave:['bai',658,670,533,535],
 cup:['props',112,10,438,603],file:['props',655,106,550,485],clock:['props',84,630,473,606],seal:['props',667,633,529,597]
}
const input=['home','sleep','tea','paw','hush','play','leave','all']
const endings=['carpet','guest','all','lost','duty','hired']
let i=0, result=null, path=[], historyStack=[]
function text(t,x,y,size,color,max=408){
 c.font='800 '+size+'px "PingFang SC",system-ui,sans-serif'
 c.fillStyle=color;c.textAlign='center';c.textBaseline='middle';c.fillText(t,x,y,max)
}
function box(x,y,w,h,r,color){
 c.fillStyle=color;c.beginPath();c.roundRect(x-w/2,y-h/2,w,h,r);c.fill()
}
function sprite(id,x,y,w,angle=0){
 let [src,a,b,d,e]=clips[id], h=w*e/d
 c.save();c.translate(x,y);c.rotate(angle);c.drawImage(images[src],a,b,d,e,-w/2,-h/2,w,h)
 if(id==='file')text(result==='file'||path[3]==='file'?'终稿 19':'终稿 18',0,h*.11,w*.153,'#15334a',w*.74)
 if(id==='voice')text('▸  59″',0,-h*.077,w*.19,'#084f43')
 c.restore()
}
function badge(x,y,label='主持',width=90,bg='#f7dba1'){
 box(x,y+5,width,50,9,'#522915');box(x,y,width,50,9,bg);text(label,x,y,27,'#352719',width-12)
}
function dot(x,y,r){
 box(x,y,r*2,r*2,r,'#b02b1e');box(x,y-5,r*2-4,r*2-4,r-3,'#ff5c46')
 text('1',x,y-6,r*1.16,'#fffbe6')
}
function seat(p,q){
 sprite('sofa',360,853,380)
 if(p)sprite(p,274,744,183)
 if(q)sprite(q,448,745,185)
}
// Director's rehearsal. The audience receives the note after the curtain.
// A skipped pair of scenes can only be reached by taking the fork again.
let envelope=false
function post(k,p) {
 const letter={
  carpet:['cat','周五','我挠松的那半边，','是给你坐的。'],
  guest:['snore','白总','我没打呼。','是眼镜在磨牙。'],
  all:['wave','白总','散会那两个字，','是我说的梦话。'],
  lost:['bag','公文包','周末一共八条消息。','都咽了。有点撑。'],
  hired:['bag','公文包','入职表问我特长。','我写了，能装。'],
  duty:p[2]==='tea'?['jump','周五','我只拍了一下。','他们给我排了九条命。']:['shock','小困','撤回消息成功。','撤回周末失败。']
 }[k]
 const [episode,hint]=k==='carpet'?[7,'挤一挤，还能坐下谁？']:k==='hired'?[6,'换张单子盖盖看。']:
    k==='duty'?[7,'金扣也能挂工牌。']:k==='lost'?[3,'拿走稿子，猫还管吗？']:
    p[2]==='red'?[2,'让猫回话，你接奶茶。']:!p[3]?[2,'这回先查查爪印。']:
    p[3]==='file'?[3,'先抱猫，稿子跑不掉。']:[4,'被窝能让闹钟睡着。']
 return {letter,episode,hint}
}
function showMail(k,h){
 const {letter:[actor,who,a,b],hint}=post(k,h)
 box(360,690,442,500,28,'#351f23bb')
 box(360,678,442,498,28,'#f1c899')
 box(360,673,440,490,27,'#ffefd3')
 for(let j=0;j<14;j++)box(165+30*j,444,17,7,3,j%2?'#3a8584':'#de764a')
 box(203,522,94,100,8,'#b5d9c6')
 sprite(actor,203,522,83,-.065)
 text('周一来信',355,503,34,'#173b41',171)
 text(who+'  ·  08:59',368,547,28,'#7f4522',218)
 for(const y of [585,660,736])box(360,y,382,2,1,'#e5bc89')
 text(a,360,627,35,'#173b41',379)
 text(b,360,704,35,'#173b41',379)
 box(360,832,402,103,23,'#f8d69b')
 text('再演一遍',360,807,24,'#924219')
 text(hint,360,849,30,'#512605',380)
}
function mailTag(k){
 box(360,499,345,74,36,'#60291b')
 box(360,495,345,72,36,'#8e4325')
 text(k==='lost'?'隐藏结局':'第一季完',272,493,30,'#fff3d1',143)
 box(441,495,168,60,31,'#ffce7f')
 box(401,495,44,33,6,'#773b20')
 c.strokeStyle='#ffd79a';c.lineWidth=3;c.beginPath();c.moveTo(379,483);c.lineTo(401,499);c.lineTo(423,483);c.stroke()
 text('拆信',469,493,31,'#57270d',85)
}
function render(k,h){
 const host=h[2]==='tea'?'cat':'tired',friend=host==='cat'?'tired':'cat'
 c.save();c.setTransform(1.5,0,0,1.5,0,0)
 c.drawImage(images[i===7?'roof':i>=5?'office':'room'],0,0,720,1440)
 const shade=c.createLinearGradient(0,880,0,1440);shade.addColorStop(0,'#04192100');shade.addColorStop(1,'#00151ef2');c.fillStyle=shade;c.fillRect(0,880,720,560)
 const main=(a,b,w=200)=>{sprite(a,258,791,w);sprite(b,455,792,196)}
 if(!i&&!k){
   sprite('tired',296,534,168);sprite('bag',444,580,127);sprite('ice',360,538,395)
   sprite('aside',360,724,333);sprite('sofa',295,872,214)
 }else if(i===0){
   if(k==='home'){seat();sprite('happy',360,712,278)}
   if(k==='both'){seat('tired','bag')}
   if(k==='bag'){seat();sprite('bag',421,747,173);sprite('shock',260,875,180,-1.3)}
 }else if(i===1){
   seat();sprite(k?(k==='voice'?'shock':'sleep'):'tired',360,k?700:818,k?252:166)
   if(!k||k==='sleep')sprite('quilt',k?360:466,k?824:562,k?277:171)
   if(!k||k==='voice')sprite('voice',k?360:261,k?824:558,k?270:191)
 }else if(i===2){
   seat(k==='red'?'shock':'happy',k==='tea'?'smug':'cat')
   if(!k){
     const right=h[0]==='home';sprite('cup',right?454:266,531,118);dot(right?265:455,545,54)
   }else{
     sprite('cup',k==='tea'?267:449,811,90)
     badge(k==='tea'?447:276,807);dot(k==='tea'?535:197,654,29)
   }
 }else if(i===3){
   seat()
   sprite(k==='file'?'shock':'tired',k==='paw'?323:259,715,212)
   sprite(!k?'cat':k==='file'?'jump':'smug',k==='paw'?419:461,k==='file'?574:694,197)
   if(k==='paw')badge(365,820,'休假  ✿',175)
   else sprite('file',k?294:431,813,226,-.05)
 }else if(i===4){
   seat(null,'bag');sprite(k==='ring'?'jump':'nap',273,k==='ring'?566:701,184,k==='ring'?-.24:0)
   sprite('quilt',274,815,204)
   sprite('clock',k==='ring'?464:k?282:360,k==='ring'?668:k?764:515,k?101:138,k?-.15:.12)
   if(k==='hush')sprite('quilt',274,819,218)
 }
else if(i===5){
   main(host,k==='play'?'gasp':!k&&h[4]==='ring'?'boss':'snore',186)
   badge(258,856)
   if(k==='tuck'){sprite('quilt',448,830,207);sprite('bag',376,845,110,-.28)}
   else sprite('voice',364,546,k?219:152)
 }else if(i===6){
   const actor=h[5]==='play'?'boss':'bag',left=actor==='boss'
   box(360,812,424,144,18,'#2f1713');box(360,805,424,144,18,'#824127')
   sprite(actor,362,659,191)
   badge(255,833,left?'休假':'加班',172,left?'#73e6cd':'#ffe3cb')
   badge(465,833,left?'加班':'休假',172,left?'#ffe3cb':'#73e6cd')
   sprite('seal',!k?272:(k==='work')===left?465:255,764,111,.11)
   if(k==='rescue'){sprite('smug',261,691,178);badge(299,826,'准假 ✿',149)}
 }else if(i===7){
   if(!k){seat('tired','cat');sprite('bag',516,840,89);if(h[6]==='work')badge(h[2]==='tea'?448:278,810,'值班')}
   if(k==='guest'){seat();sprite('happy',238,733,152);sprite('wave',476,733,159);sprite('cat',360,743,144);sprite('quilt',359,862,209)}
   if(k==='all'){seat('happy','smug');sprite('voice',422,549,129,.3)}
   if(k==='lost'){seat('sleep','nap');sprite('quilt',358,836,281);sprite('cup',233,754,72)}
   if(k==='carpet'){seat();sprite('nap',413,767,221);sprite('happy',229,854,147)}
   if(k==='duty'){seat(host,friend==='cat'?'nap':'sleep');sprite('file',269,822,170)}
   if(k==='hired'){seat('happy','smug');sprite('bag',357,859,137);badge(358,879,'值班',73)}
 }
 const card=k?ending[k]:i===7&&h[6]==='work'?['今晚','谁值班','值班单还在，给谁挂工牌？']:i===1?['接被子','别接语音',h[0]==='bag'?'它还要开个会。':h[0]==='both'?'它说就两句。':'门锁了，群没退。']:cards[i], ep=Math.max(i,1)
 const long=(card[0]+card[1]).length,fs=Math.min(64,398/long)
 const option=i>=2&&i<7&&!still
 $('run').hidden=!option
 $('run').setAttribute('aria-pressed',String(auto))
 text('第 '+ep+' 集  /  '+slates[i]+(k&&i===7?'   ·  季终':''),option?282:360,207,23,'#8ed3d1')
 if(option){
  box(492,207,145,56,28,auto?'#226455':'#133947')
  text('连播',465,207,28,'#ffebc5')
  box(528,207,47,26,13,auto?'#ffad55':'#60848b')
  box(auto?538:518,207,20,20,10,'#fff5db')
 }
 text(card[0],353-fs*card[1].length/2,296,fs,'#fff6dc')
 text(card[1],367+fs*card[0].length/2,296,fs,'#ffb562')
 text(card[2],360,373,32,'#fff4df',438)
 const canPost=!still&&i===7&&!!k
 $('mail').hidden=!canPost||envelope
 if(still){c.restore();return}
 if(canPost){
  if(envelope)showMail(k,h)
  else mailTag(k)
 }
 const labels=actions()
 for(const [idx,n] of ['a','b'].entries()){
  const x=idx?474:246
  box(x,1014,204,92,44,idx?'#964622':'#08242b')
  box(x,1009,204,92,44,idx?'#ffbc68':'#174452')
  text(labels[idx],x,1007,34,idx?'#351602':'#fff8e6',180)
  $(n).setAttribute('aria-label',labels[idx])
 }
 if(playing()){
  box(474,1045,122,6,3,'#b47639')
  const length=122*elapsed/3000
  if(length>5)box(413+length/2,1045,length,6,3,'#fffbea')
 }
 c.restore()
}
function actions(){
 if(envelope)return ['回片尾','重演第 '+post(result,path).episode+' 集']
 if(!result) return i===7&&path[6]==='work'?['照单值班','派包去']:cards[i].slice(4,6)
 return [['重来','接被子'],['重来','追下集'],['睡到早会','查爪印'],['再选','藏闹钟'],['再藏','去早会'],['再选','去盖章'],['重盖','上天台'],['从头追','改结局']][i]
}
function store(){historyStack.push({i,result,path:path.slice(),envelope})}
let auto=false,elapsed=0,frame=0,start=null
// A and B are reused across scenes. A release belongs to its original
// button and shot, even if a separate input navigates before the click.
let shotId=0,pending=null,space=null,away=false
const contacts=new Map()
function playing(){
 return auto&&i>=3&&i<=6&&result&&!still&&!document.hidden&&!away&&!contacts.size&&!space
}
function same(press,target){
 return press&&press.shotId===shotId&&press.button===target.closest('button')
}
function over(button,e){
 const r=button.getBoundingClientRect()
 return e.clientX>=r.left&&e.clientX<r.right&&e.clientY>=r.top&&e.clientY<r.bottom
}
document.addEventListener('pointerdown',e=>{
 if(e.button!==0)return
 const button=e.target.closest('button')
 pending=null
 contacts.delete(e.pointerId)
 if(button?.hasPointerCapture && button.setPointerCapture && e.isTrusted){
  button.setPointerCapture(e.pointerId)
 }
 if(contacts.size)for(const id of contacts.keys())contacts.set(id,null)
 contacts.set(e.pointerId,button&&e.isPrimary&&!contacts.size?{button,shotId}:null)
 resetTimer()
},true)
document.addEventListener('pointermove',e=>{
 const held=contacts.get(e.pointerId)
 if(held&&!over(held.button,e))contacts.set(e.pointerId,null)
},true)
function release(e){
 if(!contacts.has(e.pointerId))return
 const held=contacts.get(e.pointerId)
 contacts.delete(e.pointerId)
 pending=e.type==='pointerup'&&same(held,e.target)&&over(held.button,e)?held:null
 resetTimer()
}
document.addEventListener('pointerup',release,true)
document.addEventListener('pointercancel',release,true)
document.addEventListener('lostpointercapture',release,true)
document.addEventListener('click',e=>{
 // Keep native keyboard and assistive activations. A pointer activation
 // also needs an uninterrupted press on this specific rendering.
 if(!e.target.closest('button')||(!e.detail&&!e.pointerType))return
 const allowed=same(pending,e.target)
 pending=null
 if(!allowed){e.preventDefault();e.stopImmediatePropagation()}
},true)
document.addEventListener('keydown',e=>{
 const button=e.target.closest('button')
 if(!button||![' ','Enter'].includes(e.key))return
 if(e.repeat){e.preventDefault();return}
 if(e.key===' '){
  space={button,shotId}
  resetTimer()
 }
},true)
document.addEventListener('keyup',e=>{
 if(e.key!==' ')return
 if(!same(space,e.target)&&e.target.closest('button'))e.preventDefault()
 space=null
 resetTimer()
},true)
function interrupt(){
 contacts.clear()
 space=pending=null
 resetTimer()
}
window.addEventListener('blur',()=>{away=true;interrupt()})
window.addEventListener('focus',()=>{away=false;resetTimer()})
document.addEventListener('visibilitychange',interrupt)
function advance(time){
 frame=0
 if(!playing())return
 elapsed+=start===null?0:Math.min(100,time-start)
 start=time
 if(elapsed>=3000)choose(true)
 else {render(result,path);frame=requestAnimationFrame(advance)}
}
function resetTimer(){
 cancelAnimationFrame(frame)
 elapsed=0
 start=null
 if(playing())frame=requestAnimationFrame(advance)
}
$('run').onclick=()=>{auto=!auto;resetTimer();render(result,path)}
function open(n,h=[],k=null,letter=false){
 shotId++
 envelope=letter
 if(n<2||n===7)auto=false
 i=n;path=h.slice(0,n);result=k
 if(still)setStill(false)
 if(k)path[n]=k
 resetTimer()
 update()
}
function choose(alt){
 store()
 if(envelope){
  if(alt)open(post(result,path).episode,path)
  else open(i,path,result)
  return
 }
 if(!result){
   let key=cards[i][alt?7:6]
   if(i===6&&!alt&&path[3]==='paw')key='rescue'
   if(i===7){
     const full=path[2]==='tea'&&path[3]==='paw'&&path[4]==='hush'
     key=path[6]==='work'?(alt?'hired':'duty'):!alt?'carpet':full?'lost':path[5]==='tuck'?'guest':'all'
   }
   open(i,path,key)
 }else if(i===7){open(alt?6:0,path)}
 else if(alt)open(i+1,path)
 else if(i===2)open(5,path)
 else open(i<2?0:i,path)
}
function makeButton(text,parent,fn){
 const button=document.createElement('button')
 button.type='button';button.textContent=text;button.onclick=fn;parent.append(button)
 return button
}
const ids=[0,2,3,4,5,6,7]
const nav=catalog.map((n,j)=>{
 const b=makeButton(n,$('chapters'),()=>{store();open(ids[j],input)})
 const mark=document.createElement('span');mark.textContent='0'+(j+1);b.prepend(mark)
 return b
})

function update(){
 const j=Math.max(i-1,0)
 for(const [p,b] of nav.entries()) b.setAttribute('aria-current',String(p===j))
 const curr=nav[j]
 if(curr.offsetLeft<curr.parentElement.scrollLeft+curr.parentElement.offsetLeft||curr.offsetLeft+curr.offsetWidth>curr.parentElement.scrollLeft+curr.parentElement.offsetLeft+curr.parentElement.clientWidth)
   curr.parentElement.scrollLeft=curr.offsetLeft-curr.parentElement.offsetLeft
 $('slate').textContent='第 '+(j+1)+' 集  /  '+slates[i]+'　'+(result?'定格':'起手')
 const card=result?ending[result]:cards[i]
 $('title').textContent=result?card[0]+card[1]:i===1?'群聊没下班':catalog[j]
 $('notes').textContent=envelope?'周一早上，信箱里多了一封信。拆信和收好都不改变剧情。重演时从信中提到的那一集开始，保留此前的选择。':card[3]
 const record=[]
 if(path[0])record.push({home:'独占沙发',bag:'包抢座',both:'挤坐'}[path[0]])
 if(path[2])record.push(path[2]==='tea'?'周五主持':'小困主持')
 if(path[3])record.push(path[3]==='paw'?'爪印在手':'手持第十九版')
 if(path[4])record.push(path[4]==='hush'?'闹钟睡着了':'包响了')
 if(i>=5&&!path[3])record.push('睡过夜班')
 if(path[5])record.push(path[5]==='tuck'?'包代签':'白总签字')
 if(path[6])record.push(path[6]==='work'?'需要值班':'获准休假')
 $('chain').textContent=record.length?'本次前情　'+record.join(' · '):'开场无片头。点画面下方两个选项预演本集，或从分集栏跳到任一段。'
 $('branchlabel').textContent=i===7?'对照六种季终，切换时带入其对应前情':'单独看这场戏的落点'
 $('branches').replaceChildren()
 let choices=i===7?endings:i===0?['bag','both','home']:i===6?['work','rescue','leave']:cards[i].slice(-2)
 for(const name of choices){
  const b=makeButton(ending[name][0]+ending[name][1],$('branches'),()=>{
    store()
    const p=path.slice()
    if(i===6&&name==='rescue'){p[3]='paw';p[4]??='hush'}
    if(i===6&&name==='work'&&p[3]==='paw')p[3]='file'
    if(i===7){
     Object.assign(p,{2:'tea',3:name==='lost'?'paw':'file',4:'hush',5:name==='guest'?'tuck':'play',6:['duty','hired'].includes(name)?'work':'leave'})
    }
    open(i,p,name)
  })
  b.setAttribute('aria-pressed',String(name===result))
  b.dataset.pose=name
 }
 $('prev').disabled=!historyStack.length
 render(result,path)
}
$('mail').onclick=()=>{store();open(i,path,result,true)}
$('a').onclick=()=>choose(false);$('b').onclick=()=>choose(true)
$('reset').onclick=()=>{historyStack=[];open(0)}
$('prev').onclick=()=>{const step=historyStack.pop();if(step)open(step.i,step.path,step.result,step.envelope)}
$('still').onclick=()=>{setStill(!still)}
let still=false
function setStill(v){
 shotId++
 still=v
 resetTimer()
 $('a').hidden=$('b').hidden=still
 $('still').setAttribute('aria-pressed',String(v))
 $('still').textContent=still?'显示选项':'隐藏选项'
 render(result,path)
}
const files=['characters','old','ice','room','friday','bai','props','office','roof','words']
Promise.all(files.map(async n=>{
 const im=images[n]=new Image()
 im.src=n==='words'?'../words.png':(files.indexOf(n)<4?'../raw/':'art/')+(n==='old'?'props':n)+'.png'
 await im.decode()
})).then(()=>{update();window.ready=true})
