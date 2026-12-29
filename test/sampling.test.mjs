import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { summarize, schedule, describe, startup, localStages } from '../tools/sampling.mjs'

test('paired order and distributions preserve the slow observations',()=>{
  const plan=schedule(2,4)
  assert.deepEqual(plan.map(p=>p.index),[0,1,1,0,0,1,1,0])
  assert.deepEqual(summarize([100,12,10,13]),{n:4,min:10,median:12.5,p95:100,max:100})
  const groups=describe(plan.map(({index})=>({index,mode:'feed',times:{ready:30+index}})))
  assert.equal(groups['1-feed'].ready.median,31)
  assert.equal(groups['0-feed'].ready.n,4)
  for(const x of [[],[null],[NaN],[5,-1]])assert.throws(()=>summarize(x))
  for(const x of [0,1.2,Infinity])assert.throws(()=>schedule(2,x))
})

test('a CLI startup sample needs the matching ZIP, a painted Feed and both clocks',()=>{
  const sha='b'.repeat(64)
  const payload={
    ok:true,selftest:{startup:'passed',stability:'passed',device_pixel_ratio:1,cli_version:'sample',
      environment:{browser:'sample',policy_sha256:'sample',kind:'headless-browser-simulator'},
      visuals:[{scene:'feed',effective_pixel_ratio:1,non_black_ratio:.9,luma_std:10}]},
    report:{build:{source_hash:sha},errors:[],warnings:[],unsupported_api:[],started:true,screen_painted:true,
      runtime_performance:{incidents:[],omitted_incidents:0,omitted_events:0,events:[
        {event:'first_draw_call',start:'runtime_boot',elapsed_ms:23},
        {event:'ready_callback',start:'runtime_boot',elapsed_ms:26}
      ]},first_frame_ms:96,scene_7001_mode:'explicit',scene_7001_count:1,
      first_playable_frame_ms:82,scene_7001_ms:56,preview_feed_card_presented_ms:111}
  }
  assert.deepEqual(startup(payload,sha).times,{ready:82,notice:56,card:111,frame:96,runtimeDraw:23,runtimeReady:26})
  for(const edit of [p=>p.report.build.source_hash='c'.repeat(64),p=>p.report.screen_painted=false,
    p=>p.report.scene_7001_count=2,p=>p.report.preview_feed_card_presented_ms=null,
    p=>p.selftest.visuals[0].non_black_ratio=0,p=>p.report.runtime_performance.incidents.push({}),
    p=>p.report.runtime_performance.events[0].elapsed_ms=40,
    p=>p.report.runtime_performance.events[1].elapsed_ms=null,
    p=>p.report.runtime_performance.events[0].start='another clock',
    p=>p.report.runtime_performance.events.pop(),p=>p.report.runtime_performance.omitted_events=1,
    p=>p.selftest.device_pixel_ratio=2]){
    const copy=structuredClone(payload)
    edit(copy)
    assert.throws(()=>startup(copy,sha))
  }
})

test('local preview accounts for the gaps, keeps the iframe clock independent and rejects mixed launches',()=>{
  const lines=[
    [22,'下载完成，耗时 12 ms'], [50,'解压完成，耗时 10 ms'],
    [320,'编译完成，耗时 270 ms'], [460,'iframe 开始加载'],
    [520,'[dy] 首个可交互帧 21 ms']
  ]
  const stages=(rows=lines,card=103)=>localStages(rows.map(([at,text])=>
    JSON.stringify({at:new Date(at).toISOString(),text})).join('\n'),{ready:60,card,runtimeReady:21})
  assert.deepEqual(stages(),{localRead:12,inflate:10,compile:270,buildToFrame:140,
    toFrame:450,localToReady:510,localToCard:553})
  assert.throws(()=>stages(lines.slice(1)))
  assert.throws(()=>stages([...lines,...lines]))
  assert.throws(()=>stages([lines[1],lines[0],...lines.slice(2)]))
  assert.throws(()=>stages(lines,51))
  assert.throws(()=>stages([...lines.slice(0,4),[520,'[dy] 首个可交互帧 60 ms']]))
  assert.throws(()=>stages([...lines.slice(0,4),[720,lines[4][1]]]))
  assert.throws(()=>stages([[100,lines[0][1]],...lines.slice(1)]))
})

test('published desktop timing samples have complete pairs and only numeric timing fields',async()=>{
  async function table(id,header){
    const rows=(await readFile('docs/'+id+'.csv','utf8')).trimEnd().split('\n')
    const names=header.split(' ')
    assert.equal(rows.shift(),names.join(','))
    return rows.map(line=>{
      const cells=line.split(',')
      assert.equal(cells.length,names.length)
      return Object.fromEntries(names.map((name,i)=>{
        if(name==='variant'||name==='mode')return [name,cells[i]]
        assert.match(cells[i],/^\d+(?:\.\d+)?$/)
        const value=Number(cells[i])
        assert.ok(Number.isFinite(value))
        return [name,value]
      }))
    })
  }
  const variants=['prior','episode']
  for(const suffix of ['startup','repeat','matched']){
    const rows=await table('simulator-'+suffix,
      'round variant localRead inflate compile buildToFrame toFrame runtimeDraw runtimeReady notice ready frame card localToReady localToCard')
    assert.equal(rows.length,40)
    for(const {index,round} of schedule(2,20)){
      const t=rows.shift()
      assert.equal(t.round,round)
      assert.equal(t.variant,variants[suffix==='repeat'?1-index:index])
      assert.equal(t.toFrame+t.ready,t.localToReady)
      assert.equal(t.toFrame+t.card,t.localToCard)
      assert.ok(t.runtimeDraw<=t.runtimeReady&&t.ready<=t.card)
      assert.ok(t.compile+t.buildToFrame<=t.toFrame)
    }
  }
  const local=await table('player-startup',
    'holdMs round variant mode readEnd loaded ready afterPaintOpportunity release toPlay toRaf toPlaying')
  for(const [hold,rounds] of [[0,20],[2500,12]])for(const {index,round} of schedule(2,rounds)){
    for(const mode of ['newPage','reload']){
      const t=local.shift()
      assert.deepEqual([t.holdMs,t.round,t.variant,t.mode],[hold,round,variants[index],mode])
      assert.ok(t.readEnd<=t.loaded&&t.loaded<=t.ready&&t.ready<=t.afterPaintOpportunity)
      assert.ok(t.release>=t.afterPaintOpportunity&&t.release>=t.ready+hold&&t.toPlay<=t.toPlaying)
    }
  }
  assert.equal(local.length,0)
})
