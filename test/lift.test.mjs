import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile, stat } from 'node:fs/promises'
import { actors } from '../lift/actors.js'
import { layout, hit, dimensions } from '../lift/layout.js'
import { start, accept, advance, caption, frames, rows, readyToChoose, openAt, shot, options, finale, moving, beats } from '../lift/story.js'
import { clips, lines, orchestra } from '../lift/sound.js'
import { singleTap } from '../game/tap.js'
import { detailArea } from '../game/scenes/detail.js'

const creative={safeArea:{left:12,top:116,right:378,bottom:668},
  avoidAreas:[{left:329,top:356,right:390,bottom:658}]}
const sdk=layout(390,761,creative)
const next=(s,dt)=>advance(s,dt,()=>{})

test('the badge prompts, but never picks a character for a viewer',()=>{
  const s=start()
  assert.equal(hit(sdk,s,sdk.pin),'hint')
  assert.ok(accept(s,'hint'))
  next(s,60000)
  assert.ok(s.hint)
  assert.equal(s.path,'')
  assert.equal(hit(sdk,s,sdk.left),'kun')
  assert.equal(hit(sdk,s,sdk.right),'bag')
  assert.equal(hit(sdk,s,{x:sdk.cx,y:sdk.row.y}),null)
  assert.equal(hit(sdk,s,{x:353/sdk.unit,y:552/sdk.unit}),null)
  assert.ok(!accept(s,'turn'))
  assert.equal(s.path,'')
})

test('only new releases advance a shot; undo restores the employee without taking the elevator',()=>{
  const found=new Set()
  for(const actor of rows[0]) for(const action of rows[1]) {
    const s=start()
    accept(s,'hint')
    assert.ok(accept(s,actor))
    assert.ok(!s.hint)
    const parent=s.path
    next(s,openAt(parent)-1)
    assert.equal(hit(sdk,s,sdk.buttons[0]),null)
    assert.ok(!accept(s,action))
    next(s,1)
    assert.ok(readyToChoose(s))
    assert.equal(hit(sdk,s,sdk.pin),'turn')
    assert.ok(accept(s,action))
    assert.equal(caption(s),frames[parent])
    next(s,871)
    assert.equal(caption(s),frames[parent])
    next(s,1)
    assert.equal(caption(s),frames[s.path])
    found.add(caption(s).title)
    assert.equal(hit(sdk,s,sdk.buttons[1]),null)
    assert.equal(accept(s,'undo'),false)
    next(s,openAt(s.path)-872)
    const ending=s.path
    assert.ok(accept(s,'undo'))
    assert.equal(s.path,parent)
    assert.ok(readyToChoose(s))
    assert.ok(accept(s,action==='carry'?'turn':'carry'))
    assert.notEqual(s.path,ending)
    next(s,openAt(s.path))
    assert.equal(accept(s,'reset'),false)
    assert.equal(hit(sdk,s,sdk.undo),'undo')
    assert.equal(hit(sdk,s,sdk.level),'cancel')
    assert.ok(readyToChoose(s))
  }
  assert.deepEqual([...found],['它按的|加班','家属|不用称重','被包|拎下班','我有|家属证了'])
})

test('phone input observes eligibility on down and up, with no carry over during a cut',()=>{
  const tap=singleTap(), s=start()
  const event=(kind,time,r,id=1)=>tap.event(kind,{time,id,primary:true,
    x:r.x*sdk.unit,y:r.y*sdk.unit,target:hit(sdk,s,r)})
  const right=sdk.buttons[1]
  event('down',10,right)
  assert.ok(accept(s,event('up',40,right)))
  next(s,900)
  event('down',940,right)
  next(s,100)
  assert.equal(event('up',1040,right),null)
  event('down',1100,right); event('down',1150,right,2)
  event('up',1155,right,2)
  assert.equal(event('up',1200,right),null)
  event('down',1210,right); event('move',1230,{x:right.x,y:right.y-22})
  assert.equal(event('up',1250,right),null)
  event('down',1260,right)
  assert.equal(event('up',1810,right),null)
  event('down',1910,right); tap.reset()
  assert.equal(event('up',1920,right),null)
  assert.equal(s.path,'b')
})

test('640 portrait combinations protect both characters, controls, text, and the host rail',()=>{
  let cases=0
  for (const [w,h] of [[320,568],[360,640],[375,667],[390,844],[393,852],[430,932],[412,915],[414,760]])
    for (const top of [28,65,90,110]) for (const right of [44,56,72,84])
      for (const bottom of [98,140,160,190,210]) {
        const v=layout(w,h,{safeArea:{top,left:14,bottom:h-bottom,right:w-8},
          avoidAreas:[{left:w-right,top:h*.29,right:w,bottom:h-98}]})
        assert.equal(v.collided,false)
        for(const r of [v.head,v.actors,v.tail,v.pin,v.fold,...v.badges,v.left,v.right,v.level,v.undo,v.single,...v.vouchers,...v.buttons]) {
          assert.ok(r.left>=v.safe.left-.001 && r.right<=v.safe.right+.001)
          assert.ok(r.top>=v.safe.top-.001 && r.bottom<=v.safe.bottom+.001)
          for (const b of v.blocks) assert.ok(r.right<b.left || r.bottom<b.top || r.top>b.bottom)
        }
        for(const r of [v.head,v.row,v.actors,v.tail]) assert.equal(r.x,v.cx)
        for (const b of [v.left,v.right,v.pin,v.fold,...v.badges,v.level,v.undo,v.single,...v.vouchers,...v.buttons]) {
          assert.ok(b.w>=88 && b.h>=88,'a supplementary target shrank below 88 design units')
        }
        assert.ok(v.pin.bottom<v.left.top)
        for(const [i,path] of ['a','b'].entries()) {
          const s={age:2000,path}
          assert.equal(hit(v,s,v.fold),'turn')
          assert.equal(hit(v,s,v.badges[i]),'turn')
          assert.equal(hit(v,s,v.badges[1-i]),null)
        }
        assert.ok(v.left.right<v.right.left && v.right.bottom<v.row.top)
        for (const path of ['','a','b','aa','ab','ba','bb','baa','bab','baaa','babb','baaaa','baaab','baaaab']){
          const s={path,age:4500}
          const actions=options(path)
          if (actions.length===1) {
            assert.equal(hit(v,s,v.single),'red')
            assert.equal(hit(v,s,v.vouchers[0]),null)
            assert.equal(hit(v,s,v.vouchers[1]),'red')
          } else {
            for(const [i,button] of v.buttons.entries()) assert.equal(hit(v,s,button),actions[i])
          }
          if(path.length===2) {
            assert.equal(hit(v,s,v.level),'cancel')
            assert.equal(hit(v,s,v.undo),'undo')
          }
          if(path.length===4) {
            assert.equal(hit(v,s,v.vouchers[0]),'mine')
            assert.equal(hit(v,s,v.vouchers[1]),'red')
            assert.equal(hit(v,s,{x:v.actors.x,y:v.vouchers[0].y}),null)
          }
        }
        cases++
      }
  assert.equal(cases,640)
  const hidden=layout(390,761,{avoidAreas:[{left:0,top:0,right:390,bottom:761}]})
  assert.ok(hidden.collided)
  assert.equal(hit(hidden,start(),hidden.buttons[0]),null)
  assert.equal(layout(390,761,detailArea(390,761,null)).collided,false)
  assert.notEqual(dimensions(390,761,2,creative),dimensions(390,761,2,{safeArea:creative.safeArea}))
})

test('the bell and the ticket catch stay on the simulation clock across skipped frames',()=>{
  const s=start(),heard=[]
  accept(s,'bag')
  const tick=ms=>advance(s,ms,id=>heard.push(id))
  tick(183); assert.deepEqual(heard,[])
  tick(1); tick(315); assert.deepEqual(heard,['clasp'])
  tick(1); tick(600)
  accept(s,'carry')
  tick(500); tick(940); tick(500)
  assert.deepEqual(heard,['clasp','bell','swish','gasp','click'])
  tick(1000);assert.ok(accept(s,'undo'))
  tick(2000);assert.equal(heard.length,5)
  assert.ok(accept(s,'carry'));tick(5500)
  assert.ok(accept(s,'trust'));tick(5500)
  assert.ok(accept(s,'shut'));heard.length=0
  tick(2489);assert.deepEqual(heard,['bounce','duvet'])
  tick(370);tick(2);tick(4500)
  assert.deepEqual(heard,['bounce','duvet','glide','pop','clasp'])
  assert.ok(accept(s,'red'));tick(2689)
  assert.equal(heard.at(-1),'swish')
  tick(1);assert.equal(heard.at(-1),'clasp')
})

test('the satchel travels above the eyes, and the family pass opens at the chest',()=>{
  // Sample the pre-cut choreography in its own coordinate system.
  function pose(path,age) {
    const marks=[],noop=()=>{}
    const pen={c:{scale:noop},group:(x,y,r,f)=>f(),fade:(a,f)=>{if(a>.1)f()},
      shadow:noop,glow:noop,glint:noop,ray:noop,box:noop,tag:noop,
      stand:(id,x,y,w)=>marks.push({id,x,y,w}),
      badge:(id,x,y,w)=>marks.push({id,x,y,w})}
    actors(pen,sdk,{path,age,clock:2000+age},null)
    return id=>marks.find(m=>m.id===id)
  }
  for (let t=0;t<260;t+=4) {
    const at=pose('ba',t)
    const bird=at('shock'),bag=at('bag')
    if (bag.x-bird.x<166) assert.ok(bag.y<bird.y-210,'crossed the eyes at '+t)
    const step=pose('aa',t)
    assert.ok(step('bag').x-step('inspect').x>=200,'bodies overlap at '+t)
  }
  for (let t=240;t<=438;t+=3) {
    const at=pose('bb',t)
    const card=at('家属')
    assert.ok(card && card.y-card.w*.32>at('shock').y-139,'badge over eyes at '+t)
  }
})

test('the score ducks for cues, pauses on interruptions, never stacks on return and respects teardown',()=>{
  const bank={},made={}
  const m=orchestra(id=>{
    made[id]=(made[id]||0)+1
    return bank[id]={n:0,volume:1,paused:true,play(){this.n++;this.paused=false},pause(){this.paused=true}}
  })
  m.play('bell'); assert.ok(!bank.bell)
  m.show(true);m.show(true);m.play('bell')
  assert.equal(bank.lobby.n,1)
  assert.ok(bank.lobby.loop && bank.lobby.volume<1)
  m.step(455); assert.equal(bank.lobby.volume,1)
  m.interrupt(true)
  assert.ok(bank.lobby.paused && bank.bell.paused)
  m.play('clasp');assert.ok(!bank.clasp)
  m.show(false);m.interrupt(false)
  assert.equal(bank.lobby.n,1)
  m.show(true);m.play('bell');m.destroy();m.show(true);m.play('bell')
  assert.ok(bank.lobby.paused && bank.bell.paused)
  assert.equal(bank.bell.currentTime,0)
  assert.equal(bank.lobby.n,2)
  assert.equal(bank.bell.n,2)
  assert.deepEqual(made,{lobby:1,bell:1})
})

test('production script uses packaged cues, has no user input or posting surface',async()=>{
  const own=new Set(['lobby','bell',...Object.values(lines)])
  for(const name of Object.keys(clips)) {
    const file=(own.has(name)?'lift/sounds/':'foley/')+name+'.mp3'
    assert.ok((await stat(file)).size>64)
  }
  const code=(await Promise.all(['index.html','main.js','episode.js','actors.js','story.js','doors.js','paint.js','paper.js','layout.js','stage.js','sound.js','speech.js']
    .map(p=>readFile('lift/'+p,'utf8')))).join('\n')
  assert.doesNotMatch(code,/\.clip\s*\(/,'no path clipping in the mobile canvas contract')
  assert.doesNotMatch(code,/<input|textarea|contenteditable|MediaRecorder|getUserMedia|FileReader|localStorage|\.loadArchive|\.saveArchive|fetch\(|https?:|\.enterDetail|\.postMessage/i)
})

test('32 walks retain both halves of the story, optional voucher and two replay scopes',()=>{
  const walks=new Set()
  for(const [first,status] of Object.entries({aa:'员工餐|一份',ab:'家属|也有份',ba:'行李|也管饭',bb:'家属餐|一份'}))
    for(const [last,answer] of Object.entries({aa:'原单|退回',ab:'飞回|签字人',ba:'给领导|盖好',bb:'白总|醒了'}))
      for (const extra of [false,true]) {
        const s=start()
        const path=first+last
        const act=action=>{
          assert.ok(accept(s,action),action)
          assert.equal(s.age,0)
          assert.ok(!readyToChoose(s))
          assert.ok(!accept(s,action))
          const delay=openAt(s.path)
          next(s,delay-1)
          for (const r of [...sdk.buttons,sdk.level,sdk.undo,...sdk.vouchers]) assert.equal(hit(sdk,s,r),null)
          next(s,1)
          assert.ok(readyToChoose(s))
          next(s,120000)
          assert.ok(beats[shot(s.path)]?.length)
        }
        act(first[0]==='a'?'kun':'bag')
        act(first[1]==='a'?'carry':'turn')
        assert.equal(s.path,first)
        act(last[0]==='a'?'cancel':'trust')
        assert.equal(caption(s).title,last[0]==='a'?'一楼|到了':'十八楼|到了')
        act(last[1]==='a'?'shut':'open')
        assert.equal(caption(s).title,answer)
        assert.equal(s.path,path)
        assert.deepEqual(options(s.path),['mine','red'])
        if (extra) {
          act('mine')
          assert.equal(caption(s).title,status)
          assert.ok(!accept(s,'mine'))
          assert.deepEqual(options(s.path),['red'])
        }
        assert.ok(!finale(s.path))
        act('red')
        walks.add(s.path)
        assert.equal(s.path,path+(extra?'ab':'b'))
        assert.ok(finale(s.path))
        assert.ok(!moving(s))
        assert.equal(caption(s).title,'第二张|给谁的？')
        assert.deepEqual(options(s.path),['reset','again'])
        const other={...s}
        assert.ok(accept(s,'again'))
        assert.equal(s.path,first)
        assert.ok(readyToChoose(s))
        assert.ok(!accept(s,'red'))
        act(last[0]==='a'?'trust':'cancel')
        assert.notEqual(s.path[2],last[0])
        assert.ok(accept(other,'reset'))
        assert.equal(other.path,'')
        assert.equal(other.age,0)
        assert.equal(other.hint,false)
      }
  assert.equal(walks.size,32)
})
