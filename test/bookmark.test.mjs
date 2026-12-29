import {test} from 'node:test'
import assert from 'node:assert/strict'
import {bookmark,decodeArchive} from '../game/bookmark.js'
import {layout,target} from '../game/layout.js'
const route=['home','sleep','tea','paw','hush','play','rescue']
const text=value=>JSON.stringify({version:1,route:value})
const archived=path=>({ok:true,code:0,exist:true,archive:text(path)})
const empty={ok:true,code:0,exist:false,archive:null}
const saved={ok:true,code:0}
const settle=()=>new Promise(resolve=>setImmediate(resolve))
function defer() {
  let release
  const result=new Promise(resolve=>{release=resolve})
  return {result,release}
}

function setup(t,loads=[],saves=[]) {
  const log=t.mock.method(console,'warn',()=>{}), times=[],book=[],offers=[],reads=[]
  let at=0,id=0
  const timers=new Map()
  const clock={now:()=>at,delay(fn,ms){timers.set(++id,{at:at+ms,fn});return id},cancel:i=>timers.delete(i)}
  async function move(ms) {
    const until=at+ms
    while(timers.size){
      const [k,entry]=[...timers].sort((a,b)=>a[1].at-b[1].at)[0]
      if(entry.at>until)break
      timers.delete(k)
      at=entry.at
      entry.fn()
      await settle()
    }
    at=until
  }
  const store=bookmark({
    async load(){reads.push(at);return loads.shift()??empty},
    async save(value){times.push(at);book.push(JSON.parse(value));return saves.shift()??saved}
  },path=>offers.push(path),clock)
  store.foreground(true)
  return {store,move,times,offers,book,reads,log,timers}
}

test('strict version, empty restart, valid shortcut and unreachable decisions',()=>{
  assert.deepEqual(decodeArchive(text([])),[])
  const shortcut=['bag','voice','red',null,null,'tuck','work']
  assert.deepEqual(decodeArchive(text(shortcut)),shortcut)
  for(const raw of [null,4,'null','',text(false),text([1,2]),'{}',text(['bag']),
    text([...route,'lost']),text(route).replace('paw','file'),text(route).replace('1','2'),
    text(route)+' '.repeat(192),JSON.stringify({version:1,route,other:'x'})]){
    assert.equal(decodeArchive(raw),null)
  }
})

test('an old bookmark cannot outrun a decision made during the read',async t=>{
  const read=defer(), {store,offers,times,book}=setup(t,[read.result])
  const chosen=route.slice(0,3)
  store.record(chosen);chosen.pop()
  assert.deepEqual(times,[])
  read.release(archived(route))
  await settle()
  assert.deepEqual(offers,[])
  assert.deepEqual(book,[{version:1,route:route.slice(0,3)}])
  store.destroy()
})

test('do not overwrite an invalid or unread archive, coalesce changes during retries',async t=>{
  const {store,move,times,book,offers,reads,log}=setup(t,[
    {ok:false,code:503,logid:'trace',message:'private'},
    {...archived(route),archive:'broken'},
    {...archived(route),exist:false},
    empty])
  const change=()=>{store.foreground(false);store.foreground(true)}
  await settle()
  store.record(route.slice(0,3))
  change()
  await move(2999)
  assert.equal(reads.length,1)
  await move(1)
  change()
  await move(3000)
  assert.equal(log.mock.callCount(),3)
  assert.deepEqual(log.mock.calls[0].arguments,['loadArchive',503,'trace'])
  assert.deepEqual(times,[])
  store.record(route)
  store.record([])
  store.record(route.slice(0,6))
  change()
  await move(3000)
  assert.deepEqual(reads,[0,3000,6000,9000])
  assert.equal(offers.length,0)
  assert.deepEqual(times,[9000])
  assert.deepEqual(book[0].route,route.slice(0,6))
  store.destroy()
})

test('serialized full writes, one retry and a foreground retry keep the newest choice',async t=>{
  const a=defer(),failure={ok:false,code:429,logid:'x'}
  const {store,book,move,times,timers}=setup(t,[],[a.result,failure,failure,failure,saved])
  await settle()
  store.record(route.slice(0,2))
  await move(4200)
  store.record(route.slice(0,3));store.record(route.slice(0,4))
  assert.equal(times.length,1)
  a.release(saved)
  await settle()
  store.record(route)
  await move(6000)
  assert.deepEqual(times,[0,4200,7200,10200])
  assert.equal(timers.size,0)
  store.foreground(false)
  await move(5000)
  store.foreground(true)
  await settle()
  assert.deepEqual(times,[0,4200,7200,10200,15200])
  assert.deepEqual(book.map(d=>d.route.length),[2,4,7,7,7])
  store.record([])
  await move(3000)
  assert.deepEqual(book.at(-1),{version:1,route:[]})
  store.destroy()
})

test('a save response cannot erase an intervening return to the old chapter',async t=>{
  const a=defer(), {store,move,offers,book}=setup(t,[archived(route)],[a.result])
  await settle()
  assert.deepEqual(offers,[route])
  store.record(route)
  assert.equal(book.length,0)
  store.record(route.slice(0,6))
  store.record(route)
  a.release({ok:false,code:500})
  await settle()
  await move(3000)
  assert.deepEqual(book.map(d=>d.route.length),[6,7])
  store.record(route.slice(0,6))
  store.foreground(false)
  await move(6500)
  assert.equal(book.length,2)
  store.foreground(true)
  assert.equal(book.length,3)
  store.destroy()
})

test('disposed sessions ignore old responses and timers',async t=>{
  const old=defer(),late=defer()
  const a=setup(t,[old.result])
  a.store.destroy()
  old.release(archived(route))
  await settle()
  assert.deepEqual(a.offers,[])
  const b=setup(t,[],[late.result])
  await settle()
  b.store.record(route)
  b.store.record([])
  b.store.destroy()
  late.release(saved)
  await settle()
  await b.move(4500)
  assert.deepEqual(b.times,[0])
  assert.equal(b.timers.size,0)
})

test('optional continue control lives between the ice and couch and respects host controls',()=>{
  for (const [w,h] of [[320,568],[360,640],[390,844],[430,932],[320,693]]){
    for(const safe of [null,{safeArea:{left:.08*w,right:.8*w,top:.1*h,bottom:.75*h},
      avoidAreas:[{left:.76*w,right:w,top:.52*h,bottom:.74*h}]}]){
      const v=layout(w,h,safe),r=v.resume
      assert.ok(!v.collided)
      assert.ok(r.right-r.left>=88 && r.bottom-r.top>=88)
      assert.ok(r.top>v.origin+706*v.scale && r.bottom<v.origin+922*v.scale)
      for(const x of [r.left,r.right])for(const y of [r.top,r.bottom]){
        assert.equal(target(v,{act:1,aiming:true},false,{x,y},true,true),'resume')
        assert.equal(target(v,{act:1,aiming:true},false,{x,y},true,false),'drop')
      }
      assert.equal(target(v,{act:1,aiming:true},false,{x:v.stage.x,y:v.origin+580*v.scale},true,true),'drop')
    }
  }
})
