import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile, readdir } from 'node:fs/promises'
import { posix } from 'node:path'
import { sources, provided } from '../tools/sources.mjs'
import { sounds, audioAssets, asset } from '../game/art.js'

const read = path => readFile(path,'utf8')
test('shipping sources are closed over local imports, outside materials stay outside', async () => {
  const html = await read('game/index.html')
  assert.equal([...html.matchAll(/<canvas\b/g)].length,1)
  assert.deepEqual([...html.matchAll(/<script[^>]*?src="([^"]+)"/g)].map(m=>m[1]),
    ['douyin-interact-bridge-sdk.js','main.js'])
  const allowed = new Set([...sources,...provided])
  const config = JSON.parse(await read('game/openplay.json'))
  assert.equal(config.feedOrientation,'portrait')
  assert.equal(config.orientation,'portrait')
  assert.equal(config.customDetailEntryButton,true)
  assert.equal(config.detailEntry,'scenes/detail.js')
  assert.ok(allowed.has(config.detailEntry))
  for (const file of sources) {
    const source = await read('game/'+file)
    assert.doesNotMatch(source,/https?:|\bfetch\(|\.enterDetail\(|\.setBtnVisibility\(|\.preventDefault\(|\.createOscillator\(|\b(?:localStorage|sessionStorage|WebSocket)\b/)
    for (const [,dep] of source.matchAll(/(?:from |import\()['"]([^'"]+)['"]/g)) {
      assert.ok(dep.startsWith('./'),dep)
      assert.ok(allowed.has(posix.join(posix.dirname(file),dep)),file+' -> '+dep)
    }
  }
  const all = (await readdir('game',{recursive:true})).filter(f=>/\.(js|json|html)$/.test(f))
  assert.deepEqual(all.sort(),[...sources,'pointer-coordinates.js'].sort())
  assert.deepEqual(sounds.map(asset).sort(),['bounce','clasp','click','crack','duvet','gasp','glide','pop','sigh','swish','thud',
    'breeze','flip','muffle','paw','pearls','rings','snore','stamp'].sort()
    .map(id=>'./assets/'+id+'.mp3'))
  const episode = await read('game/episode.js')
  const clips = [...episode.matchAll(/(\w+): \(\) => new Audio\('([^']+)'\)/g)]
  assert.deepEqual(audioAssets, [...sounds,'clockwork'])
  assert.deepEqual(clips.map(m=>m[1]).sort(),[...audioAssets].sort())
  for (const [,id,path] of clips) assert.equal(path,asset(id))
  const entry = await read('game/main.js')
  assert.doesNotMatch(entry,/\bconnect\(dy\b/)
})

test('the local release command cannot upload, publish or auto-confirm', async () => {
  const source = await read('tools/official.mjs')
  assert.doesNotMatch(source,/['"](?:publish|upload|login|--new|--task|--yes)['"]/)
  assert.match(source,/access_granted !== true/)
  const sampler = await read('tools/sample.mjs')
  assert.doesNotMatch(sampler,/['"](?:publish|upload|login|--new|--task|--yes|pack)['"]/)
  assert.match(sampler,/state!==3/)
  const workflow = await read('.github/workflows/ci.yml')
  assert.doesNotMatch(workflow,/\bsecrets\.|npm run candidate|out\/official|\.dy\//)
  assert.match(workflow,/out\/play\.html/)
})

test('the official input plan is a separate Feed-only sequence of individual taps', async () => {
  const plan = JSON.parse(await read('qa/feed.json'))
  assert.equal(plan.feed_only,true)
  assert.deepEqual(plan.steps.map(s=>s.id),['drop','again','retry-drop','bonus','cover','replay'])
  const cues = ['bonus','first','bonus','second','chase','first']
  const buttons = [null,'retry',null,'bonus',null,'retry']
  for (const [index,step] of plan.steps.entries()) {
    assert.equal(step.scene,'feed')
    assert.equal(step.gesture.type,'tap')
    assert.ok(step.name)
    assert.equal(step.expect.appear,'markers/'+cues[index]+'.png')
    if (buttons[index]) assert.equal(step.target,'markers/'+buttons[index]+'.png')
    for (const file of [step.target,step.expect.appear].filter(Boolean)) {
      const png = await readFile('qa/'+file)
      assert.equal(png.toString('ascii',1,4),'PNG')
      for (const offset of [16,20]) {
        const size = png.readUInt32BE(offset)
        assert.ok(size>=8 && size<=500)
      }
    }
    const r = step.expect.region_change
    assert.ok(r.min_fraction>0 && r.min_fraction<=1)
    assert.ok(r.x>=0 && r.y>=0 && r.x+r.width<=1 && r.y+r.height<=1)
    const {x,y} = step.canvas_point
    assert.ok(x>.2 && x<.8 && y>.15 && y<.75)
  }
})
