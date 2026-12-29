// Export just numeric instrument readings, version identifiers and digests.
// The CLI's raw logs, paths and simulator URLs stay in the private directory.
import { strict as assert } from 'node:assert'
import { readFile, writeFile, mkdir } from 'node:fs/promises'
import { schedule } from './sampling.mjs'

const load=async f=>JSON.parse(await readFile(f,'utf8'))
const files=process.argv.slice(2)
if(files.length!==13)throw Error('Expected five pairs of HTML/ZIP reports, then three chase reports')
const reports=await Promise.all(files.map(load))
const common=['batch','version','round','mode','bytes','sha256']
const browser=['readEnd','loaded','ready','afterPaintOpportunity','release','toPlay','toPlaying','toRaf']
const bridge=['ready','card','notice','frame','runtimeDraw','runtimeReady','localRead','inflate','compile','buildToFrame','toFrame','localToReady','localToCard']
const images=['ready','firstTap','nextFrame','sevenLoads','firstOptions','secondOptions','lastLoadBeforeChase','chapterTwo']
const versions=[['pilot','firstCut'],['pilot','compact'],['firstCut','compact'],['pilot','season'],['season','pilot']]
const seen=new Map()
const path='out/samples/'
await mkdir(path,{recursive:true})
function checked(t,keys){
  const values=keys.map(k=>t[k])
  assert.ok(values.every(v=>Number.isFinite(v)&&v>=0))
  return values.map(v=>Number(v.toFixed(4)))
}
function verify(rows,modes){
  const expected=schedule(2,rows.length/(2*modes.length))
  assert.deepEqual(rows.map(({index,round,mode})=>({index,round,mode})),
    expected.flatMap(r=>modes.map(mode=>({...r,mode:typeof mode==='string'?mode:mode(r.index)}))))
}
async function write(name,table){
  console.log(name,table.length-1)
  await writeFile(path+'season-'+name+'.csv',table.map(r=>r.join(',')).join('\n')+'\n')
}
for(const [i,keys] of [browser,bridge].entries()){
  const sheet=[[...common,...keys]]
  for(const [batch,names] of versions.entries()){
    const q=reports[2*batch+i]
    assert.equal(q.unit,'ms')
    if(i===0){
      assert.equal(q.engine,reports[0].engine)
      assert.ok(q.isolated && q.hold===0)
    }else assert.deepEqual(q.environment,reports[1].environment)
    verify(q.rows,i?['feed']:['newPage','reload'])
    assert.equal(q.ids.length,2)
    assert.notEqual(q.ids[0].sha256,q.ids[1].sha256)
    for(const {index,round,mode,times} of q.rows){
      const {bytes,sha256}=q.ids[index]
      const key=names[index]+'-'+i
      assert.match(sha256,/^[0-9a-f]{64}$/)
      assert.ok(Number.isSafeInteger(bytes)&&bytes>0)
      if(seen.has(key))assert.deepEqual(q.ids[index],seen.get(key))
      seen.set(key,q.ids[index])
      if(i===1){
        assert.equal(times.toFrame+times.ready,times.localToReady)
        assert.equal(times.toFrame+times.card,times.localToCard)
        assert.ok(times.ready<=times.card)
      }
      sheet.push([batch+1,names[index],round,mode,bytes,sha256,...checked(times,keys)])
    }
  }
  await write(i?'simulator':'player',sheet)
}
for(const [j,[sheet,version]] of [['observer','compact'],['calibrated','compact'],['chase','season']].entries()){
  const chase=reports[2*versions.length+j]
  assert.equal(chase.engine,reports[0].engine)
  assert.equal(chase.unit,'ms')
  const target=seen.get(version+'-0')
  assert.equal(chase.sha256,target.sha256)
  verify(chase.rows,[i=>'dpr'+(1+i)])
  const actions=[[...common,...images]]
  for(const {round,mode,times,images:callbacks} of chase.rows){
    assert.equal(callbacks.length,12)
    assert.ok(callbacks.every(Number.isFinite))
    assert.ok(callbacks.slice(0,5).every(ms=>ms<=0)&&callbacks.slice(5).every(ms=>ms>=0))
    assert.equal(callbacks.at(-1),times.sevenLoads)
    actions.push([1,version,round,mode,target.bytes,chase.sha256,...checked(times,images)])
  }
  await write(sheet,actions)
}
