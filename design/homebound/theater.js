// The controls around the stage belong to the offline screening room only.
const $ = id => document.getElementById(id)
const frame=$('frame'), stage=$('stage')
const actors={}, clips={}
const query = new URLSearchParams(location.search)
const simple = matchMedia('(prefers-reduced-motion: reduce)')
let n=[2,3,4,5,6].includes(+query.get('watch')) ? +query.get('watch') : 2
let alone=query.has('watch'), path='', mode='play'
let variant=query.get('line')==='b'?'b':'a', sound=false, still=simple.matches
let stillLunch=still,hint=false
let age=0,previous=0,paused=false,ready=false,pending=0
let meal=mealPose(0),press=null
const contacts=new Set()
const titles={2:'发工牌',3:'接晚餐',4:'挤相框',5:'对车票',6:'开金扣'}
const artNotes={
  2:'让企鹅的脚悬在半空。一个「员工」和一个「随身物品」标出谁拎谁，家属那面留给试演。',
  3:'鱼饼和纸摞放到同样大，底下只给一个饭盒。前者是食物，后者居然也能吃。',
  4:'三人挤在金框里，公文包在框外找位置。看不见横过来的答案，才能让人想亲手试。',
  5:'窗外的雪往后退，包第一次当枕头。两张票都露座号，留住背面的年份。',
  6:'钥匙、两只翅膀和空公文包组成三角。把地上的工作挡在题字以外。'
}
const compressed = typeof assetsInFile!=='undefined'?assetsInFile:{}
const urlFor=ref=>compressed[ref]||ref
const show=(id,yes)=>$(id).hidden=!yes
const toggle=(id,yes)=>$(id).setAttribute('aria-pressed',String(yes))
const take=()=>stories[n].states[path]
const textOf=s=>s.replaceAll('|','')
const makeButton=(label,run)=>{
  const b=document.createElement('button')
  b.type='button';b.textContent=label
  b.addEventListener('click',run)
  return b
}
function stopSound(){
  for(const clip of Object.values(clips)){clip.pause();clip.currentTime=0}
}
function cue(name) {
  if(!ready||!sound||paused||mode!=='play'||!name)return
  stopSound()
  const clip=clips[name]||=new Audio(urlFor('../../foley/'+name+'.mp3'))
  clip.play().catch(err=>{
    if(err.name==='AbortError')return
    sound=false;toggle('sound',false)
    $('sound').querySelector('span').textContent='拟音不可用'
    $('live').textContent='这个浏览器未能播放拟音，仍可以看完整分镜。'
  })
}
// Hit areas are storyboard coordinates. Never place review controls over the story.
function targets(){
  const left=[111,998,242,108],right=[367,998,242,108]
  if(path.length===2)return [['restart',left,n===2?'重发工牌':'从头来'],['undo',right,'换个做法']]
  const pair=(a,b)=>[['a',a],['b',b]]
  if(!path){
    switch(n){
      case 2:return [...pair([88,639,264,467],[368,639,261,467]),
        ['hint',[245,474,230,162],'工牌怎么发']]
      case 3:return still?pair([94,478,260,628],[366,478,260,628]):
        [['m',[90,480,540,626],'接进饭盒']]
      case 4:return [
        ['a',[225,597,194,193],'挤白总'],['b',[444,508,137,461],'点金框转横'],
        ['b',[109,504,111,465],'点金框转横'],['b',[222,488,219,106],'点金框转横'],
        ['b',[222,827,219,143],'点金框转横'], ...pair(left,right)]
      case 5:return [['a',[87,470,544,636],'对齐票根']]
      case 6:return [['a',[354,654,250,330],'点金扣'],['a',[184,995,352,111]]]
    }
  }
  if(n===2)return [...pair(left,right),['b',[246,492,228,147],'看背面'],['b',[path==='a'?144:419,802,172,179],'翻工牌']]
  if(n===3)return pair([72,700,275,406],[373,700,275,406])
  if(n===5)return pair([96,835,255,271],[369,835,255,271])
  if(n===6)return [
    ['a',[98,721,239,385]],['b',[371,712,234,144]],
    ['c',[439,857,171,134],'摘下工牌'],['b',right]]
  return pair(left,right)
}
function resetPress(){press=null;contacts.clear()}
function setTargets(){
  resetPress()
  const layer=$('targets')
  layer.replaceChildren()
  if(mode!=='play')return
  const keys=new Set()
  for(const [k,[x,y,width,height],custom] of targets()){
    const b=document.createElement('button')
    b.type='button';b.dataset.key=k
    const labels=n===3&&!path&&still?['拿鱼饼','拿单子']:take().actions
    b.setAttribute('aria-label',custom||labels[k==='a'?0:1])
    if(keys.has(k))b.tabIndex=-1
    keys.add(k)
    Object.assign(b.style,{left:x/7.2+'%',top:y/14.4+'%',width:width/7.2+'%',height:height/14.4+'%'})
    // Keyboard activation produces a click without a pointer. Touch commits on release.
    b.addEventListener('click',e=>{
      if(e.detail===0&&b.isConnected&&contacts.size===0){
        choose(k)
        layer.querySelector('button')?.focus({preventScroll:true})
      }
    })
    layer.append(b)
  }
}
function draw(){
  if(!ready)return
  paint(frame,actors,n,path,{age,clock:age,still,mode,held:press?.key,variant,meal,hint})
}
function tick(now){
  pending=0
  if(!ready||paused||mode!=='play')return
  const delta=previous?Math.max(0,now-previous):0
  if(!previous||delta>=1000/30-2){
    age+=Math.min(delta,80);previous=now
    if(n===3&&!path&&!still)meal=mealPose(age,meal.pick)
    draw()
    stage.dataset.pick=n===3&&!path&&!still?meal.pick:''
    stage.dataset.settled=String(still||age>=(n===6&&path==='ac'?650:425))
  }
  if(!still&&(age<810||n===5||!path||n===6&&path==='a'||n===2&&path==='ba'))pending=requestAnimationFrame(tick)
}
function renderClock(){
  cancelAnimationFrame(pending)
  previous=0;draw()
  if(mode==='play'&&!paused)pending=requestAnimationFrame(tick)
}
function choose(k){
  if(!ready||mode!=='play'||paused)return
  if(k==='hint'){
    hint=true
    draw()
    updateNotes()
    return
  }
  if(k==='restart')return setFrame('')
  if(k==='undo')return setFrame(path.slice(0,1))
  const next=path+(k==='m'?meal.pick:k)
  if(!stories[n].states[next])return
  setFrame(next)
  cue(take().sound)
}
function onDown(event){
  if(!ready||mode!=='play'||paused||event.button!==0)return
  contacts.add(event.pointerId)
  if(contacts.size!==1||!event.isPrimary){press=null;draw();return}
  const target=event.target.closest('[data-key]')
  if(!target||!stage.contains(target))return
  press={id:event.pointerId,x:event.clientX,y:event.clientY,t:event.timeStamp,key:target.dataset.key,target}
  draw()
}
function onMotion(event){
  if(!press||event.pointerId!==press.id)return
  const d=(event.clientX-press.x)**2+(event.clientY-press.y)**2
  if(d>=100||event.timeStamp-press.t>=550){press=null;draw()}
}
function onEnd(event){
  contacts.delete(event.pointerId)
  if(!press||event.pointerId!==press.id)return
  onMotion(event)
  if(!press)return
  const {key,target}=press
  press=null;draw()
  if(event.type==='pointerup'&&!contacts.size&&event.isPrimary&&
    document.elementFromPoint(event.clientX,event.clientY)===target)choose(key)
}
function nav(){
  for(const id of [2,3,4,5,6]){
    const b=makeButton('',()=>{select(id)})
    const icon=document.createElement('canvas')
    icon.width=icon.height=142;icon.setAttribute('aria-hidden','true')
    paint(icon,actors,id,'',{mode:'icon',still:true})
    b.dataset.episode=id
    b.setAttribute('aria-label','第 '+id+' 话 '+stories[id].title)
    b.append(icon)
    const stack=document.createElement('span')
    stack.innerHTML='<small>0'+id+' · '+stories[id].place+'</small><b>'+stories[id].title+'</b>'
    b.append(stack);$('episodes').append(b)
  }
}
function updateNotes(){
  const book=stories[n]
  const shot=take()
  for(const b of $('episodes').children){
    b.setAttribute('aria-current',String(+b.dataset.episode===n))
    const id=+b.dataset.episode
    b.querySelector('small').textContent='0'+id+(matchMedia('(max-width:370px)').matches?'':' · '+stories[id].place)
    b.querySelector('b').textContent=matchMedia('(max-width:677px)').matches?titles[id]:stories[id].title
  }
  $('number').textContent='第 0'+n+' 话'
  $('when').textContent=book.stamp+' · '+book.place
  $('title').textContent=book.title
  $('summary').textContent=book.logline
  $('artnote').textContent=artNotes[n]
  $('strip').replaceChildren()
  const steps=[book.first,book.second,shot.result||'落幕']
  for(const [i,s] of steps.entries()){
    const li=document.createElement('li')
    li.dataset.i='0'+(i+1);li.textContent=s
    li.className=i===path.length?'now':i<path.length?'past':''
    $('strip').append(li)
  }
  $('directionText').textContent=n===3&&!path&&still?'饭盒停在当中。直接点鱼饼或加班单，两条路各有两种收尾。':shot.note
  show('clue',path.length===2)
  $('clue').textContent=traces[n]
  const endings=Object.entries(book.states).filter(([p])=>p.length===2)
  $('choicesTitle').textContent='对照 '+endings.length+' 个收尾'
  $('results').replaceChildren()
  for(const [p,s] of endings){
    const b=makeButton(s.result,()=>{
      setFrame(p);cue(s.sound)
      if(matchMedia('(max-width:677px)').matches)stage.scrollIntoView({block:'center'})
    })
    b.dataset.ending=p;b.setAttribute('aria-pressed',String(p===path))
    const label=document.createElement('small')
    const first=n===3?['鱼饼','单子']:book.states[''].actions
    const a=first[p[0]==='a'?0:1],c=book.states[p[0]].actions[p[1]==='a'?0:1]
    label.textContent=p==='ac'?'摘下工牌':(first.length===2?a+' · ':'')+c
    b.append(label);$('results').append(b)
  }
  $('undo').disabled=!path
  show('ab',n===2)
  toggle('aLine',variant==='a');toggle('bLine',variant==='b')
  show('still',n===3);toggle('still',still)
  $('still').textContent=still?'饭盒改为自动移动':'饭盒改为定格点选'
  show('next',path.length===2)
  $('next').textContent=n<6?'试下一话 · '+stories[n+1].title:'回到电梯口'
  const subtitle=hint?badgePrompt:n===3&&!path&&still?mealPrompt:shot.sub
  const spoken=mode==='play'?textOf(n===2&&!path&&variant==='b'?'我的包比我先转正':shot.title)+'。'+subtitle:book.title+'。'+book.cover[1]
  frame.setAttribute('aria-label',spoken)
  $('live').textContent=spoken
}
function setFrame(value) {
  path=value;age=0;hint=false;meal=mealPose(0)
  stage.dataset.path=path;stage.dataset.scene=String(n)
  stage.dataset.pick=n===3&&!path&&!still?meal.pick:''
  stage.dataset.settled=String(still)
  stopSound();updateNotes();setTargets();renderClock()
}
function select(id){
  n=id
  still=n===3?stillLunch:simple.matches
  $('takes').open=false
  setFrame('')
  if(mode!=='play')paint($('proof'),actors,n,'',{mode:'crop',still:true})
}
function setMode(value){
  if(!ready)return
  mode=value
  const play=mode==='play'
  document.body.classList.toggle('cover',!play)
  document.body.classList.toggle('cropped',mode==='crop')
  show('direction',play);show('printnotes',!play)
  show('playtools',play);show('ratio',!play)
  toggle('playview',play);toggle('covers',!play)
  toggle('full',mode==='full');toggle('crop',mode==='crop')
  $('sound').disabled=!play
  frame.width=play?900:1080;frame.height=play?1800:mode==='crop'?1440:1920
  if(!play)paint($('proof'),actors,n,'',{mode:'crop',still:true})
  stopSound();setTargets();updateNotes();renderClock()
}
function focusView(on){
  alone=on;document.body.classList.toggle('alone',on);show('back',on)
  resetPress();window.scrollTo(0,0)
}
function handleVisibility(){
  paused=document.hidden
  resetPress();if(paused)stopSound()
  renderClock()
}
function start(){
  ready=true;show('loading',false)
  nav();select(n);focusView(alone)
  document.addEventListener('pointerdown',onDown,{passive:true})
  document.addEventListener('pointermove',onMotion,{passive:true})
  document.addEventListener('pointercancel',onEnd,{passive:true})
  document.addEventListener('pointerup',onEnd,{passive:true})
  window.addEventListener('blur',()=>{resetPress();stopSound();draw()})
  window.addEventListener('pagehide',()=>{paused=true;resetPress();stopSound();cancelAnimationFrame(pending)})
  window.addEventListener('pageshow',handleVisibility)
  document.addEventListener('visibilitychange',handleVisibility)
  window.addEventListener('resize',()=>{resetPress();updateNotes();draw()})
  document.addEventListener('keydown',event=>{
    if(event.key==='Escape'&&alone)focusView(false)
  })
  $('undo').onclick=()=>setFrame(path.slice(0,-1))
  $('rewind').onclick=()=>setFrame('')
  $('aLine').onclick=()=>{variant='a';setFrame('')}
  $('bLine').onclick=()=>{variant='b';setFrame('')}
  $('still').onclick=()=>{stillLunch=!stillLunch;still=stillLunch;setFrame('')}
  $('quiet').onclick=()=>focusView(true)
  $('back').onclick=()=>focusView(false)
  $('next').onclick=()=>{select(n<6?n+1:2);window.scrollTo(0,0)}
  $('playview').onclick=()=>setMode('play')
  $('covers').onclick=()=>setMode('full')
  $('crop').onclick=()=>setMode('crop')
  $('full').onclick=()=>setMode('full')
  $('sound').onclick=()=>{
    sound=!sound;toggle('sound',sound)
    $('sound').querySelector('span').textContent=sound?'拟音开':'拟音关'
    if(sound)cue('click');else stopSound()
  }
  document.body.dataset.ready='true'
}
async function openBoard(){
  try{
    await Promise.all([
      document.fonts.load('800 28px Cast','小困'),document.fonts.load('400 65px Ticket','下班'),
      ...Object.entries(artFiles).map(async([id,url])=>{
        const image=new Image()
        image.src=urlFor(url)
        await image.decode()
        actors[id]=image
      })
    ])
    start()
  }catch(error){
    $('loading').replaceChildren(document.createTextNode('分镜素材没有读全。请完整解压后再打开。'),makeButton('重新载入',()=>location.reload()))
    show('loading',true);console.error(error)
  }
}
openBoard()
