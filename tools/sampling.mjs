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
  const times={ready:r.first_playable_frame_ms,card:r.preview_feed_card_presented_ms,notice:r.scene_7001_ms}
  for(const t of Object.values(times))assert.ok(Number.isFinite(t)&&t>=0)
  const {kind,browser,policy_sha256}=t.environment
  assert.ok(browser && policy_sha256 && t.cli_version)
  return {env:{kind,browser,policy_sha256,cli:t.cli_version,dpr:t.device_pixel_ratio},times}
}
