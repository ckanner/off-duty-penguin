'use strict'

const {movies,measures,local,prior,proof}=window.screening
const el=id=>document.getElementById(id)
const pad=n=>String(n).padStart(2,'0')
const time=t=>pad(Math.floor(t/60))+':'+pad(Math.floor(t)%60)
const player=el('filmPlayer')
const active=(button,on)=>button.setAttribute('aria-pressed',String(on))
const create=(tag,label,parent)=>{
  const e=document.createElement(tag)
  e.textContent=label
  if(parent)parent.append(e)
  return e
}
const option=(text,click,parent)=>{
  const b=create('button',text,parent)
  b.type='button'
  b.addEventListener('click',click)
  return b
}
function reveal(id,href){
  if(href){el(id).href=href;el(id).hidden=false}
}
reveal('local',local)
reveal('prior',prior)
el('watch').onclick=()=>{play();center()}
let selected=0
player.controls=false
// The rehearsal should fall silent when the visitor opens the playable file.
for(const link of document.querySelectorAll('a[target="_blank"]')){
  link.addEventListener('click',stopFilm)
}
document.addEventListener('visibilitychange',()=>{
  if(document.hidden&&!document.pictureInPictureElement)stopFilm()
})
const current=()=>movies[selected]
function position(){
  const clip=current()
  const t=player.currentTime||0
  const shot=clip.beats.findLast(([at])=>at<=t)
  const chapter=clip.part.findLastIndex(([at])=>at<=t)
  el('beat').textContent=time(t)+'　'+(shot?.[1]??clip.title)
  Array.from(el('chapters').children).forEach((b,i)=>b.setAttribute('aria-current',String(i===chapter)))
}
// Metadata isn't proof of playback. Some decoders report neither an
// error nor a first frame. Keep the original file reachable in that case.
let ticket=0,watchdog=null,retryAt=0
function stopWaiting(){
  clearTimeout(watchdog)
  watchdog=null
}
function clearNotice(){
  stopWaiting()
  el('issue').hidden=true
  el('waitingPoster').hidden=true
}
function showNotice(failed){
  stopWaiting()
  if(document.hidden)return
  el('notice').textContent=failed?'浏览器没能播放':'还没播出来？'
  el('play').hidden=true
  el('waitingPoster').hidden=false
  el('issue').hidden=false
}
function awaitFrame(){
  if(watchdog!==null||!el('issue').hidden||document.hidden)return
  if(player.readyState<2)el('waitingPoster').hidden=false
  watchdog=setTimeout(()=>showNotice(false),4000)
}
function stopFilm(reset=false){
  const unload=reset===true||player.readyState<2||!el('issue').hidden
  ++ticket
  clearNotice()
  player.pause()
  if(unload){
    if(player.hasAttribute('src')){
      player.removeAttribute('src')
      player.load()
    }
    player.controls=false
    el('play').hidden=false
  }
}
function prepare(){
  if(!player.hasAttribute('src'))player.src=el('save').href
}
function play(from){
  const id=++ticket
  clearNotice()
  retryAt=from??(player.ended?0:player.currentTime)
  function failed(error){
    if(ticket!==id||error?.name==='AbortError')return
    showNotice(true)
  }
  try{
    prepare()
    if(typeof from==='number')player.currentTime=from
    player.controls=true
    el('play').hidden=true
    awaitFrame()
    player.play().then(()=>{
      if(id===ticket&&!player.paused&&!player.seeking&&player.readyState>=3)clearNotice()
    },failed)
  }catch(e){failed(e)}
}
el('retry').onclick=()=>{
  const at=retryAt
  stopFilm(true)
  play(at)
}
el('play').onclick=()=>play(0)
player.onclick=()=>{if(!player.controls)play(0)}
player.onplay=()=>{
  if(player.paused)return
  el('play').hidden=true
  if(player.readyState<3)awaitFrame()
}
player.onwaiting=()=>{
  if(player.paused||player.ended||player.error)return
  if(watchdog===null&&el('issue').hidden)retryAt=player.currentTime
  awaitFrame()
}
player.onplaying=()=>{if(!player.paused&&!player.seeking&&player.readyState>=3)clearNotice()}
player.onpause=()=>{
  if(player.paused&&!player.error&&player.hasAttribute('src'))stopFilm()
}
player.ontimeupdate=position
player.onended=()=>{
  if(!player.ended)return
  ++ticket
  clearNotice()
  el('play').hidden=false
  player.controls=false
}
player.onerror=()=>{if(player.error&&player.hasAttribute('src'))showNotice(true)}
el('full').onclick=async()=>{
  prepare()
  const id=ticket
  try{
    if(player.requestFullscreen)await player.requestFullscreen()
    else if(player.webkitEnterFullscreen)player.webkitEnterFullscreen()
    else window.open(player.src,'_blank','noopener')
    if(ticket===id&&player.paused)play()
  }catch{if(ticket===id)window.open(player.src,'_blank','noopener')}
}
function select(i,move=false){
  const clip=movies[i]
  selected=i
  stopFilm(true)
  retryAt=0
  player.poster='images/'+clip.key+'.jpg'
  el('waitingPoster').src=player.poster
  const file=clip.key+'.mp4'
  el('save').href='../reels/'+file
  el('original').href=el('save').href
  el('original').download=file
  el('filename').textContent='out/reels/'+file
  el('save').title='打开《'+clip.title+'》原片，可在新标签页另存'
  player.setAttribute('aria-label','离线版实录 · '+clip.title)
  Array.from(el('choices').children).forEach((b,n)=>active(b,n===i))
  el('chapters').replaceChildren()
  clip.part.forEach(([at,label])=>{
    const b=option('',()=>{
      play(at)
      center()
    },el('chapters'))
    b.className='jump'
    create('small',time(at),b)
    b.append(label)
  })
  position()
  if(move)center()
}
function center(){
  const r=player.getBoundingClientRect()
  if(r.bottom>innerHeight||r.top<0)player.scrollIntoView({block:'center'})
}
movies.forEach(({key,title,tag,duration},i)=>{
  const b=option('',()=>{
    if(selected!==i)select(i,true)
    else {center();if(player.paused)play()}
  },el('choices'))
  b.className='cut'
  const img=create('img','',b)
  img.alt=''
  img.src='images/'+key+'-small.jpg'
  const wrap=create('div','',b)
  create('strong',title,wrap)
  create('small',tag+'　·　'+time(duration),wrap)
})
select(0)

const guide=[
 ['沙发只有一张','周五 19:00','小困在左边，包在右边。看沙发滑到谁的正下方，就点一下冰。落座后点「接被子」，这次被子在右边。想往下看，点「追下集」。','同一块冰里冻着小困和公文包'],
 ['奶茶算谁的','周五 21:30','等坐垫对准奶茶，再轻点画面。注意回「收到」的是谁。点「查爪印」可以看完夜里的事，「睡到早会」会直接跳到第五集。','小困面对一杯奶茶和一条群通知'],
 ['终稿又长了一版','周五 22:18','周五是猫的名字。它的爪子搭在第十八版上。两只翅膀只够抱住一样东西，点「先抢稿」或「先抱猫」，记住桌上留下了什么。','小困、周五和第十八版终稿'],
 ['闹钟也想请假','周六 06:59','这次看悬在半空的闹钟。等它摆到被子上方点一下。要是塞进包里，看看谁先起来上班。想再试一遍就点「再藏」。','摇摆的闹钟下有一床被子和一只张嘴的包'],
 ['早会只有两句话','周六 07:00','主持人胸前挂着牌子。点「播语音」看白总最后说了什么，或点「盖被子」帮他再眯会儿。接着点「去盖章」，看谁替他拿起公章。','戴着主持牌的周五在看白总打盹'],
 ['这个章算谁的','周六 07:01','先看谁拿章，再找「休假」。印章对齐单子时轻点。万一盖错了，先别急着重盖，等周五表个态。想知道后果，点「上天台」。','公文包拿着公章面对两张不同的申请单'],
 ['沙发还只有一张','周六 18:20','放假了就分座位，加班了就派人值班。看完合影点「拆信」。想换个选择可以照信里的提示重演，或「改结局」回到第六集。','小困和周五在天台望着城市日落']
]
let scene=0
function episode(i){
  const [name,date,body,alt]=guide[i]
  scene=i
  el('epname').textContent=name
  el('how').textContent=body
  el('clock').textContent=date
  el('next').textContent=(i===6?'回第一集':'下一集')+'　→'
  el('still').src='images/scene'+(i+1)+'.jpg'
  el('still').alt=alt
  Array.from(el('episodes').children).forEach((b,n)=>active(b,n===i))
}
guide.forEach(([name],i)=>{
  const b=option(String(i+1),()=>episode(i),el('episodes'))
  b.setAttribute('aria-label','第 '+(i+1)+' 集　'+name)
})
el('next').onclick=()=>episode((scene+1)%guide.length)
episode(0)

const endings=[
 ['carpet','地毯自愿的','休假后给猫坐','周五'],
 ['guest','再挤一位','睡到早会，给白总盖被子，休假后一起挤','白总'],
 ['all','全员散会','睡到早会，播语音，休假后一起挤','白总'],
 ['duty','谁回谁值班','没留下爪印，盖加班后照单值班','小困','周五'],
 ['hired','工牌归包','没留下爪印，盖加班后派包去','公文包'],
 ['lost','今日彻底失联','接奶茶、抱周五、把闹钟藏进被子，最后一起挤','公文包']
]
function letters(){
  if(el('cards').childElementCount)return
  for(const [key,name,clue,...from] of endings){
    const box=create('article','',el('cards'))
    box.className='postcard'
    const img=create('img','',box)
    create('h3',name,box)
    create('p',clue,box)
    const row=create('div','',box)
    const images=[key,'mail-'+key,'mail-catDuty']
    function flip(i){
      img.src='images/'+images[i]+'.jpg'
      img.alt=name+(i?' · '+from[i-1]+'来信':' · 合影')
      Array.from(row.children).forEach((b,n)=>active(b,n===i))
    }
    const tabs=['片尾',...from.map(v=>v+'来信')]
    tabs.forEach((t,i)=>option(t,()=>flip(i),row))
    flip(0)
  }
}
el('postbox').addEventListener('toggle',()=>{if(el('postbox').open)letters()})
if(el('postbox').open)letters()

if(measures){
  const body=el('measurement')
  const table=create('table','',body)
  table.className='measure'
  const head=table.createTHead().insertRow()
  for(const label of measures.labels)create('th',label,head).scope='col'
  for(const cells of measures.rows){
    const tr=table.insertRow()
    for(const value of cells)tr.insertCell().textContent=value
  }
  for(const p of measures.lines)create('p',p,body)
}else create('p','当前版本与这次采样不一致，暂不展示旧数据。',el('measurement'))

// Two independently recorded sessions may land on different sides.
if(proof){
  el('inspection').hidden=false
  el('auditSize').textContent=proof.list.length+' 组双密度记录，'+proof.count+' 次轻点。内含剧透。'
  el('proofID').textContent='ZIP SHA-256 '+proof.sha256
  el('detailShot').href=proof.detail
  const path=el('testPath'),seek=el('scrub')
  proof.list.forEach((group,i)=>create('option',group.label,path).value=String(i))
  function jump(offset=0){
    const frames=proof.list[Number(path.value)].frames
    seek.max=String(frames.length-1)
    const i=Math.min(frames.length-1,Math.max(0,Number(seek.value)+offset))
    seek.value=String(i)
    el('backFrame').disabled=i===0
    el('aheadFrame').disabled=i===frames.length-1
    const {label,images}=frames[i]
    el('showStep').textContent=(i===0?'开场':pad(i)+' / '+pad(frames.length-1))+'　'+label
    images.forEach(([photo,ref],n)=>{
      el('open'+(n+1)).href=photo
      el('shot'+(n+1)).src=photo
      el('see'+(n+1)).href=ref
    })
  }
  path.onchange=()=>{seek.value='0';jump()}
  el('backFrame').onclick=()=>jump(-1)
  el('aheadFrame').onclick=()=>jump(1)
  seek.oninput=()=>jump()
  el('inspection').ontoggle=()=>{if(el('inspection').open)jump()}
  function detailLink(){
    if(location.hash==='#inspection')el('inspection').open=true
  }
  window.addEventListener('hashchange',detailLink)
  detailLink()
  if(el('inspection').open)jump()
}
