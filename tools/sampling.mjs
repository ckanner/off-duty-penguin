import assert from 'node:assert/strict'

// Alternate AB and BA. Both programs run on the same machine, never at once.
export function schedule(variants,count){
  assert.ok([1,2].includes(variants),'Supply one file or two to compare')
  assert.ok(Number.isInteger(count)&&count>0&&count<=100)
  const plan=[]
  for(let round=1;round<=count;round++){
    const order=variants===1?[0]:round%2?[0,1]:[1,0]
    for(const index of order)plan.push({round,index})
  }
  return plan
}

export function summarize(values){
  assert.ok(values.length>0 && values.every(v=>Number.isFinite(v)&&v>=0))
  const a=values.slice().sort((x,y)=>x-y)
  const n=a.length,m=n>>1
  return {n,min:a[0],median:n%2?a[m]:(a[m-1]+a[m])/2,p95:a[Math.ceil(n*.95)-1],max:a[n-1]}
}

export function describe(rows){
  const groups={}
  for(const {index,mode,times} of rows){
    const group=groups[index+'-'+mode]??={}
    for(const [k,v] of Object.entries(times))(group[k]??=[]).push(v)
  }
  for(const group of Object.values(groups))for(const key in group)group[key]=summarize(group[key])
  return groups
}
export function startup({ok,selftest:t,report:r,warnings=[],selftest_blocked},hash){
  assert.equal(ok,true)
  assert.ok(!selftest_blocked && !t.error)
  assert.match(hash,/^[0-9a-f]{64}$/)
  assert.equal(r.build.source_hash,hash)
  for(const issues of [warnings??[],r.warnings,r.errors,r.unsupported_api,r.runtime_performance.incidents])assert.deepEqual(issues,[])
  assert.equal(r.runtime_performance.omitted_incidents,0)
  assert.equal(r.started,true)
  assert.equal(r.screen_painted,true)
  assert.equal(r.scene_7001_mode,'explicit')
  assert.equal(r.scene_7001_count,1)
  assert.equal(t.environment.kind,'headless-browser-simulator')
  assert.equal(t.device_pixel_ratio,1)
  assert.equal(t.startup,'passed')
  assert.equal(t.stability,'passed')
  const card=t.visuals.find(v=>v.scene==='feed')
  assert.ok(card && card.non_black_ratio>.05 && card.luma_std>4.5 && card.effective_pixel_ratio===1)
  const perf=r.runtime_performance
  assert.equal(perf.omitted_events,0)
  function elapsed(event){
    // Startup in the simulator can log multiple runtime boots. Extract
    // the unique draw and Ready, never align them to an arbitrary boot.
    const rows=perf.events.filter(row=>row.event===event)
    assert.equal(rows.length,1,'Expected a single '+event)
    assert.equal(rows[0].start,'runtime_boot')
    return rows[0].elapsed_ms
  }
  const times={ready:r.first_playable_frame_ms,card:r.preview_feed_card_presented_ms,
    notice:r.scene_7001_ms,frame:r.first_frame_ms,
    runtimeDraw:elapsed('first_draw_call'),runtimeReady:elapsed('ready_callback')}
  for(const t of Object.values(times))assert.ok(Number.isFinite(t)&&t>=0)
  assert.ok(times.runtimeReady>=times.runtimeDraw,'Ready preceding first draw')
  const {kind,browser,policy_sha256}=t.environment
  assert.ok(browser && policy_sha256 && t.cli_version)
  return {env:{kind,browser,policy_sha256,cli:t.cli_version,dpr:t.device_pixel_ratio},times}
}

// CLI 1.3.1 supplies durations for local ZIP read, inflate and preview
// compilation. Its other report clocks start at iframe load. The first
// timestamp does not include spawning the tool, login or scanning a code.
export function localStages(log,{ready,card,runtimeReady}){
  const items=log.trim().split(/\r?\n/).map(line=>JSON.parse(line))
  let previous=-1
  function point(pattern){
    const records=items.filter(row=>pattern.test(row.text))
    assert.equal(records.length,1,'Expected one simulator event for '+pattern)
    const row=records[0]
    const i=items.indexOf(row)
    assert.ok(i>previous,'Out-of-order simulator events')
    previous=i
    const at=Date.parse(row.at)
    const duration=Number(row.text.match(pattern)[1]??0)
    assert.ok(Number.isFinite(at)&&Number.isSafeInteger(duration))
    return {at,duration}
  }
  const read=point(/^下载完成，耗时 (\d+) ms$/)
  const inflate=point(/^解压完成，耗时 (\d+) ms$/)
  const build=point(/^编译完成，耗时 (\d+) ms$/)
  const frame=point(/^iframe 开始加载$/)
  const available=point(/^\[dy\] 首个可交互帧 (\d+) ms$/)
  assert.ok(read.at<=inflate.at && inflate.at<=build.at && build.at<=frame.at && frame.at<=available.at)
  assert.ok(Number.isFinite(ready)&&ready>=0&&Number.isFinite(card)&&card>=ready)
  // A different preview, truncated log or clock jump must not be spliced in.
  // The same line carries two clocks: wall time relative to iframe
  // load, and a duration from runtime_boot printed inside the message.
  assert.equal(available.duration,runtimeReady,'Inconsistent runtime Ready duration')
  assert.ok(Math.abs(available.at-frame.at-ready)<=10,'Inconsistent ready timestamps')
  const toFrame=frame.at-read.at+read.duration
  return {
    localRead:read.duration,inflate:inflate.duration,compile:build.duration,
    buildToFrame:frame.at-build.at,toFrame,
    localToReady:toFrame+ready,localToCard:toFrame+card
  }
}
