// Times are relative to contact with the seat, not to a device clock.
// Poses finish before the choice appears. A held picture needs no timer.
export const buckleAt = 310
export const wakeAt = 246
export const reliefAt = 335

export const unit = t => Math.min(1, Math.max(0, t))
export const mix = (a, b, t) => a + (b-a)*t
export const smooth = t => t*t*(3-2*t)
export const approach = (ms, start, length) => smooth(unit((ms-start)/length))
export function beat(ms, start, length) {
  const t = (ms-start)/length
  return t <= 0 || t >= 1 ? 0 : Math.sin(Math.PI*t) ** 2
}

export function titleOpacity(result, ms) {
  const delay = result === 'bag' ? 594 : result === 'both' ? 476 : 405
  return approach(ms, delay, 165)
}

export function firstPose(result, ms) {
  if (result === 'home') {
    // Check that the briefcase really is gone before celebrating.
    let face = 'shock'
    if (ms >= 76) face = ms < reliefAt ? 'tired' : 'happy'
    const check = beat(ms, 58, 286)
    return { face, eyes: check, lean: .105*check, hop: beat(ms, 301, 349),
      cheer: approach(ms, reliefAt, 210), crowded: 0, clasp: 0 }
  }
  const clasp = beat(ms, buckleAt-104, 250)
  if (result === 'both') {
    // False victory. The bag claims one more inch of cushion.
    const crowded = beat(ms, 160, 442)
    const eyes = approach(ms, 182, 165)
    return { face: ms < 32 ? 'shock' : ms < 263 ? 'happy' : 'tired',
      eyes, lean: -.115*crowded, hop: 0, cheer: 0, crowded, clasp }
  }

  // The floor gag reads in two directions. Look at the bag first, then
  // break the fourth wall, returning to a deadpan stare without a jump.
  const roll = approach(ms, 0, 308)
  const check = beat(ms, 235, 383)
  const eyes = approach(ms, 242, 121) * (1-approach(ms, 487, 122))
  return { face: ms < 508 ? 'shock' : 'tired', eyes, roll, clasp,
    lean: -1.05*roll + .175*check, lift: 67*Math.sin(Math.PI*roll)+12*check,
    settle: beat(ms, 505, 169) }
}

export function secondPose(good, ms) {
  if (good) {
    return { face: ms < 20 ? 'tired' : 'sleep', startle: 0, pulse: 0,
      tug: beat(ms, 167, 574), exhale: beat(ms, 487, 340) }
  }
  return { face: ms < 20 ? 'tired' : ms < wakeAt ? 'sleep' : 'shock',
    startle: beat(ms, wakeAt-12, 359), tug: 0, exhale: 0,
    pulse: beat(ms, 161, 196) + .62*beat(ms, 371, 248) }
}
