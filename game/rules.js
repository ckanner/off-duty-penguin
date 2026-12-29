// Units are stage coordinates and milliseconds. No clocks or DOM in the simulation.
export const DROP = 80
export const LAND = 500
export const POSE = 950
export const CHOICE = 1450

export function offsetAt(act, ms) {
  return act === 1
    ? 104 * Math.cos(2 * Math.PI * ((ms + 1100) % 3800) / 3800)
    : -104 * Math.cos(2 * Math.PI * ((ms + 550) % 3100) / 3100)
}

export function catchAt(act, x) {
  if (act === 1) {
    const happy = Math.abs(x + 56) <= 90
    const work = Math.abs(x - 99) <= 82
    return { happy, work, result: happy ? work ? 'both' : 'home' : 'bag' }
  }
  const happy = Math.abs(x - 98) <= 104
  const work = Math.abs(x + 91) <= 94
  return { happy, work, result: work ? 'voice' : 'sleep' }
}

// The renderer consumes the same instance each frame. A tap locks *that* x,
// even on a congested device with a gap between draw and pointerup.
export function newRound(act = 1, previous = null) {
  // Only the story beat carries over. Both targets and the release clock reset.
  return { act, previous: act === 2 ? previous : null, aiming: true, age: 0, releaseAge: 0, x: offsetAt(act, 0), caught: null }
}

export function canChoose(s) {
  return !s.aiming && s.age >= CHOICE
}

export function commit(s, action) {
  if (s.aiming && action === 'drop') {
    s.caught = catchAt(s.act, s.x)
    s.aiming = false
    s.releaseAge = s.age
    s.age = 0
    return s.act === 1 ? 'crack' : 'swish'
  }
  if (!canChoose(s)) return null
  if (action === 'again' || (action === 'bonus' && s.act === 1)) {
    Object.assign(s, action === 'bonus' ? newRound(2, s.caught.result) : newRound())
    return 'click'
  }
  return null
}

export function landingSound(outcome) {
  if (outcome === 'sleep') return 'duvet'
  if (outcome === 'voice') return 'pop'
  return outcome === 'home' ? 'bounce' : 'thud'
}

export function advance(s, elapsed) {
  if (!(elapsed > 0 && Number.isFinite(elapsed))) return null
  const previous = s.age
  s.age += elapsed
  if (s.aiming) s.x = offsetAt(s.act, s.age)
  else if (previous < LAND && s.age >= LAND) {
    return landingSound(s.caught.result)
  }
  return null
}

export function frameClock() {
  let last = null
  return {
    reset() { last = null },
    sample(now) {
      if (!Number.isFinite(now)) return 0
      const ms = last === null ? 0 : Math.min(100, Math.max(0, now - last))
      last = now
      return ms
    }
  }
}
