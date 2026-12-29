import {test} from 'node:test'
import assert from 'node:assert/strict'
import {makeShot, choices, stepShot, resting, validHistory, decide, continueFrom,
  timed, papers, presenter, stillAt, teaOnRight, finales, turnLetter} from '../game/serial.js'

const paths=[]
function walk(h,night) {
  const n=h.length
  const [sofa,,drink,cat,alarm,meeting,permit]=h
  assert.equal(timed(n),[2,4,6].includes(n))
  if(n>2) assert.equal(presenter(h),drink==='tea'?'friday':'kun')
  if(n===6) assert.deepEqual(papers(h),{
    left:meeting==='play'?'leave':'work', right:meeting==='play'?'work':'leave',
    split:meeting==='tuck'&&alarm==='hush'?-38:0
  })
  const outcomes=new Set()
  for(const second of [false,true]) {
    const saved=h.slice()
    const s=makeShot(h)
    assert.notEqual(s.history,h)
    assert.equal(choices(s).length,timed(n)?0:2)
    assert.equal(continueFrom(s,'right'),null)
    assert.equal(decide(s,timed(n)?'left':'drop'),false)
    stepShot(s,second?1670:12)
    const time=s.age, x=s.x
    assert.equal(decide(s,timed(n)?'drop':second?'right':'left'),true)
    assert.equal(decide(s,'right'),false)
    const result=s.result
    outcomes.add(result)
    switch(n) {
      case 2:
        assert.equal(teaOnRight(h),sofa==='home')
        assert.equal(result,second===(sofa==='home')?'red':'tea')
        break
      case 3:assert.equal(result,second?'paw':'file');break
      case 4:assert.equal(result,second===(cat==='paw')?'ring':'hush');break
      case 5:assert.equal(result,second?'tuck':'play');break
      case 6:
        assert.equal(result,second===(meeting==='play')?(cat==='paw'?'rescue':'work'):'leave')
        break
      case 7: {
        const quiet=cat==='paw' && alarm==='hush' && drink==='tea'
        assert.equal(result,permit==='work'?(second?'hired':'duty')
          :!second?'carpet':quiet?'lost':meeting==='tuck'?'guest':'all')
        paths.push({night,h,result})
      }
    }
    stepShot(s,stillAt(result)-1)
    assert.equal(s.x,x)
    assert.equal(s.releaseAge,time)
    assert.equal(resting(s),false)
    assert.equal(turnLetter(s,'letter'),false)
    assert.deepEqual(choices(s),[])
    assert.equal(continueFrom(s,'left'),null)
    stepShot(s,35)
    assert.equal(resting(s),true)
    assert.equal(choices(s).length,2)
    assert.equal(continueFrom(s,'drop'),null)
    const next=continueFrom(s,'right'), retry=continueFrom(s,'left')
    assert.deepEqual(h,saved)
    assert.deepEqual(s.history,saved)
    if (n===7) {
      assert.deepEqual(next,h.slice(0,6))
      assert.deepEqual(retry,[])
      assert.equal(makeShot(next).chapter,6)
      const parent=result==='duty'?(drink==='tea'?'周五':'小困'):
        ({all:'白总',guest:'白总',lost:'公文包',hired:'公文包',carpet:'周五'})[result]
      const target=result==='carpet'||result==='duty'?7:result==='hired'?6:result==='lost'?3:
        drink!=='tea'||!night?2:cat!=='paw'?3:4
      for(let pass=0;pass<2;pass++){
        assert.ok(turnLetter(s,'letter'))
        assert.equal(s.mail.who,parent)
        assert.equal(s.mail.episode,target)
        assert.deepEqual(choices(s),[])
        assert.equal(continueFrom(s,'right'),null)
        stepShot(s,314)
        assert.equal(turnLetter(s,'left'),false)
        stepShot(s,1)
        assert.equal(turnLetter(s,'letter'),false)
        assert.deepEqual(choices(s),['回片尾','重演第 '+target+' 集'])
        assert.equal(continueFrom(s,'left'),null)
        const again=continueFrom(s,'right')
        assert.ok(validHistory(again))
        assert.notEqual(again,s.history)
        assert.deepEqual(again,saved.slice(0,target))
        assert.ok(turnLetter(s,'left'))
        assert.deepEqual(choices(s),['从头追','改结局'])
        assert.equal(s.result,result)
        assert.deepEqual(s.history,saved)
      }
    } else {
      assert.deepEqual(next,[...h,result])
      if(n===2) {
        assert.deepEqual(retry,[...next,null,null])
        walk(retry,false)
      } else assert.deepEqual(retry,h)
      walk(next,night)
    }
  }
  assert.equal(outcomes.size,2)
}

test('all 480 real performances preserve the right host, evidence and alternate cuts',()=>{
  for(const seat of ['home','both','bag']) for(const bed of ['sleep','voice']) walk([seat,bed],true)
  const long=paths.filter(p=>p.night),short=paths.filter(p=>!p.night)
  assert.equal(long.length,384)
  assert.equal(short.length,96)
  assert.deepEqual(new Set(long.map(p=>p.result)),new Set(finales))
  assert.deepEqual(new Set(short.map(p=>p.result)),new Set(finales.filter(k=>k!=='lost')))
  assert.equal(short.some(p=>p.h.includes('rescue')),false)
  assert.equal(paths.filter(p=>p.result==='lost').length,24)
  assert.equal(new Set(paths.map(p=>JSON.stringify([...p.h,p.result]))).size,480)
})

test('reject partial nights, forged exonerations and completed or unknown saves',()=>{
  const valid=['bag','voice','tea','paw','ring','tuck','rescue']
  const night=valid.slice(0,3)
  for(const h of [null,{},'bag',[],['home'], [...valid,'carpet'],[...night,null],
    [...night,,null],[...night,null,'ring'],[...night,'file',null],[...night,'paw','ring','play','work'],
    [...night,null,null,'play','rescue'],[...night,'file','ring','play','rescue']]) {
    assert.equal(validHistory(h),false)
    assert.throws(()=>makeShot(h))
  }
  for(const k of valid.keys()){
    const h=valid.slice()
    h[k]='__proto__'
    assert.equal(validHistory(h),false)
  }
})

test('the moving seal touching the seam lands on the right even after widening',()=>{
  for(const alarm of ['hush','ring']) {
    const h=['home','sleep','red','file',alarm,'tuck']
    for(const d of [-.001,0,.001]) {
      const s=makeShot(h)
      s.x=(alarm==='hush'?-38:0)+d
      stepShot(s,NaN)
      decide(s,'drop')
      assert.equal(s.result,d<0?'work':'leave')
      stepShot(s,100000)
      const age=s.age
      stepShot(s,30)
      assert.equal(s.age,age)
    }
  }
})
