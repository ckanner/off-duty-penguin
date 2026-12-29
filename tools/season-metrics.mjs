// Derive the local screening table from the audited, public samples.
// If the player changes, do not present timings from another file.
import { readFile } from 'node:fs/promises'
import assert from 'node:assert/strict'
import { summarize } from './sampling.mjs'

export async function measurements(name) {
  assert.ok(['player','simulator','chase','observer','calibrated'].includes(name))
  const rows=(await readFile('docs/season-'+name+'.csv','utf8')).trim().split(/\r?\n/)
  const header=rows.shift().split(',')
  return rows.map(row=>{
    const items=row.split(',')
    assert.equal(items.length,header.length)
    return Object.fromEntries(header.map((h,index)=>{
      const value=items[index]
      if(h==='sha256')assert.match(value,/^[0-9a-f]{64}$/)
      if(['mode','sha256','version'].includes(h))return [h,value]
      assert.ok(value!==''&&Number.isFinite(+value)&&+value>=0)
      return [h,+value]
    }))
  })
}

export async function screeningTimes(sha,archive) {
  const [browser,bridge,roll]=await Promise.all(['player','simulator','chase'].map(measurements))
  const current=r=>r.batch===4||r.batch===5
  const local=browser.filter(current),official=bridge.filter(current)
  const candidate=official.filter(r=>r.version==='season')
  if(!candidate.length || (archive&&candidate.some(r=>r.sha256!==archive)))return null
  if(!local.some(r=>r.version==='season'))return null
  if(local.some(r=>r.version==='season'&&r.sha256!==sha))return null
  if(!roll.length||roll.some(r=>r.version!=='season'||r.sha256!==sha))return null
  const rows=[]
  const fmt=n=>Math.round(n)+' ms'
  function row(title,set,mode,key){
    const select=version=>summarize(set.filter(r=>r.mode===mode&&r.version===version).map(r=>r[key]))
    const prior=select('pilot'),current=select('season')
    assert.equal(current.n,prior.n)
    rows.push([title,fmt(prior.median),fmt(current.median),fmt(current.p95)])
  }
  row('离线首次可点',local,'newPage','ready')
  row('离线刷新可点',local,'reload','ready')
  row('松手到播放事件',local,'newPage','toPlaying')
  row('模拟器解压',official,'feed','inflate')
  row('模拟器可点',official,'feed','localToReady')
  row('模拟器亮出卡片',official,'feed','localToCard')
  const count=local.filter(r=>r.version==='season'&&r.mode==='newPage').length
  assert.equal(candidate.length,count)
  const last=Math.floor(Math.min(...roll.map(r=>r.lastLoadBeforeChase))/100)/10
  return {
    player:sha,
    labels:['本机测量','旧首集','第一季','第一季 P95'],
    rows,
    lines:[
      '旧首集和第一季各交替测试 '+count+' 次。中间两列是中位数，最后一列是整季版第 95 百分位。ms 表示毫秒。模拟器从读取本地 ZIP 算起，各行计时有重叠。',
      '另有 '+roll.length+' 次快速进入下一集的操作。七张后续图片的最后一个加载回调，最迟也比「追下集」按钮被检测到早约 '+last.toFixed(1)+' 秒。播放事件只说明浏览器开始播放，实际出声要看音频设备。另有一批因旧首集首次播放超时而中断，保留在验收记录里。'
    ]
  }
}
