import test from 'node:test'
import assert from 'node:assert/strict'
import { advance, canChoose, catchAt, commit, frameClock, newRound, offsetAt } from '../game/rules.js'
import { singleTap } from '../game/tap.js'

test('the first pass is forgiving, the next one changes sides', () => {
  assert.ok(offsetAt(1, 0) < -20 && offsetAt(1, 100) < offsetAt(1, 0))
  assert.ok(offsetAt(2, 0) < -40 && offsetAt(2, 100) > offsetAt(2, 0))
  for (const [act, period] of [[1, 3800], [2, 3100]]) {
    const counts = {}
    for (let t = 0; t < period; t++) {
      const x = offsetAt(act, t)
      assert.equal(x, offsetAt(act, t + period * 1000))
      assert.ok(Math.abs(x) <= 104)
      const hit = catchAt(act, x)
      assert.ok(hit.happy || hit.work)
      counts[hit.result] = (counts[hit.result] || 0) + 1
    }
    assert.deepEqual(Object.keys(counts).sort(),
      act === 1 ? ['bag', 'both', 'home'] : ['sleep', 'voice'])
  }
})

test('edges belong to both, inside and outside are distinguishable', () => {
  for (const [act, left, right] of [[1, 17, 34], [2, -6, 3]]) {
    for (const x of [left, (left + right) / 2, right]) {
      assert.deepEqual(catchAt(act, x), { happy: true, work: true, result: act === 1 ? 'both' : 'voice' })
    }
    assert.equal(catchAt(act, left - .001).result, act === 1 ? 'home' : 'voice')
    assert.equal(catchAt(act, right + .001).result, act === 1 ? 'bag' : 'sleep')
    assert.equal(catchAt(act, left - .001).happy, act === 1)
    assert.equal(catchAt(act, right + .001).work, act === 1)
  }
})

test('lock the last displayed position, single landing, no premature replay or bonus', () => {
  for (const [act, x, result, sound] of [
    [1, -30, 'home', 'bounce'], [1, 17, 'both', 'thud'], [1, 78, 'bag', 'thud'],
    [2, -1, 'voice', 'pop'], [2, 100, 'sleep', 'duvet']
  ]) {
    const s = newRound(act)
    s.x = x
    assert.equal(commit(s, 'again'), null)
    assert.equal(commit(s, 'drop'), act === 1 ? 'crack' : 'swish')
    assert.equal(s.caught.result, result)
    assert.equal(advance(s, 499), null)
    assert.equal(commit(s, 'drop'), null)
    assert.equal(advance(s, 1), sound)
    assert.equal(advance(s, 949), null)
    assert.equal(canChoose(s), false)
    assert.equal(commit(s, 'again'), null)
    assert.equal(commit(s, 'bonus'), null)
    assert.equal(advance(s, 1), null)
    assert.equal(canChoose(s), true)
    assert.equal(s.x, x)
    assert.equal(commit(s, 'bonus'), act === 1 ? 'click' : null)
    if (act === 1) assert.deepEqual(s, newRound(2))
    else {
      assert.equal(commit(s, 'again'), 'click')
      assert.deepEqual(s, newRound())
    }
  }
})

test('no catch-up after hidden, freeze on bad clock, clamp a stalled frame', () => {
  const clock = frameClock()
  assert.equal(clock.sample(100000), 0)
  assert.equal(clock.sample(100016), 16)
  clock.reset()
  assert.equal(clock.sample(400000), 0)
  assert.equal(clock.sample(401500), 100)
  assert.equal(clock.sample(NaN), 0)
  assert.equal(clock.sample(401501), 1)
  const s = newRound()
  for (const ms of [-1, NaN, Infinity]) advance(s, ms)
  assert.deepEqual(s, newRound())
})

const point = { id: 5, primary: true, time: 10, x: 90, y: 200, target: 'drop' }
function run(events) {
  const tap = singleTap()
  return events.map(([type, extra]) => {
    if (type === 'reset') return tap.reset()
    return tap.event(type, { ...point, ...extra })
  }).filter(Boolean)
}
test('one action per up and fresh press required after a canceled sequence', () => {
  assert.deepEqual(run([['down'], ['up', {x: 96, y: 207, time: 559}], ['up']]), ['drop'])
  assert.deepEqual(run([['down'], ['cancel'], ['down'], ['up']]), ['drop'])
  assert.deepEqual(run([['down', {target: 'again'}], ['up', {target: 'again'}]]), ['again'])
})
test('reject swipes, long holds, right click, two fingers, late or misplaced releases', () => {
  for (const events of [
    [['down'], ['up', {time: 560}]],
    [['down'], ['up', {time: 9}]],
    [['down'], ['up', {x: 96, y: 208}]],
    [['down'], ['move', {x: 100}], ['move'], ['up']],
    [['down'], ['move', {target: null}], ['up']],
    [['down'], ['up', {target: 'again'}]],
    [['down', {target: null}], ['up']],
    [['down', {primary: false}], ['up']],
    [['down'], ['down', {id: 8, primary: false}], ['up', {id: 8}], ['up']],
    [['down'], ['down', {id: 8}], ['up'], ['up', {id: 8}]],
    [['down'], ['cancel'], ['up']],
    [['down'], ['reset'], ['up']],
    [['up']], [['down'], ['up', {x: NaN}]]
  ]) assert.deepEqual(run(events), [], JSON.stringify(events))
})
