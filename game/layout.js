// Map host rectangles (logical CSS pixels) once. All drawing and hit testing
// below this point share a single stage transform, independent of the backing DPR.
function clamp(n, lo, hi) { return Math.max(lo, Math.min(hi, n)) }
function box(left, top, right, bottom) { return { left, top, right, bottom } }
function valid(r) {
  return r && [r.left, r.top, r.right, r.bottom].every(Number.isFinite)
    && r.left < r.right && r.top < r.bottom
}
function inside(p, r) {
  return p.x >= r.left && p.x <= r.right && p.y >= r.top && p.y <= r.bottom
}
function spans(safe, blocks, top, bottom) {
  let gaps = [[safe.left, safe.right]]
  for (const r of blocks) {
    if (r.bottom < top || r.top > bottom) continue
    const next = []
    for (const [a, b] of gaps) {
      if (r.left > a) next.push([a, Math.min(b, r.left - 1)])
      if (r.right < b) next.push([Math.max(a, r.right + 1), b])
    }
    gaps = next.filter(([a,b]) => b > a)
  }
  return gaps
}

// Prefer symmetric reduction at the requested height. Only a blocked axis
// permits moving the row. Never quietly claim success below a hard minimum.
export function band(view, y, height, ideal, min, minY, maxY) {
  const { safe, blocks, cx } = view
  const hh = height / 2
  const lo = Math.max(safe.top + hh, minY)
  const hi = Math.min(safe.bottom - hh, maxY)
  const requested = clamp(y, lo, hi)
  const positions = [requested, lo, hi]
  for (const r of blocks) positions.push(r.top - hh - 1, r.bottom + hh + 1)
  positions.sort((a,b) => Math.abs(a - requested) - Math.abs(b - requested))
  let shifted = null
  for (const at of positions) {
    if (at < lo || at > hi) continue
    for (const [a, b] of spans(safe, blocks, at - hh, at + hh)) {
      const width = Math.min(ideal, 2 * Math.min(cx - a, b - cx))
      if (width >= min) return { x: cx, y: at, width, collided: false }
      if (width >= 0 && at === requested) {
        return { x: cx, y: at, width: min, collided: true, reason: 'below-min-width' }
      }
      if (b - a < min) continue
      const w = Math.min(b - a, ideal)
      const x = clamp(cx, a + w/2, b - w/2)
      const score = Math.abs(cx - x) + Math.abs(at - requested)
      if (!shifted || score < shifted.score) shifted = { x, y: at, width: w, collided: false, score }
    }
  }
  return shifted || { x: cx, y: requested, width: min, collided: true, reason: 'row-blocked' }
}

export function layout(width, height, snapshot) {
  const unit = Math.min(width/720, height/1260)
  const w = width/unit, h = height/unit, cx = w/2
  function scaled(r) {
    return box(clamp(r.left/unit, 0, w), clamp(r.top/unit, 0, h),
      clamp(r.right/unit, 0, w), clamp(r.bottom/unit, 0, h))
  }
  const usable = valid(snapshot?.safeArea) && valid(scaled(snapshot.safeArea))
  const safe = usable ? scaled(snapshot.safeArea) : box(.2*w, .15*h, .8*w, .75*h)
  const blocks = (snapshot?.avoidAreas || []).filter(valid).map(scaled).filter(valid)
  const view = { unit, w, h, cx, safe, blocks, fallback: !usable }
  const heading = band(view, h * 324/1560, 126, 432, 328, .08*h, .31*h)
  const line = band(view, h * .7, 96, 418, 304, .56*h, .86*h)
  const center = line.x, edge = line.width/2, gap = 24
  const leftWidth = (line.width - gap) * .45
  const button = (left, right, action, label) =>
    ({ ...box(left, line.y - 46, right, line.y + 46), action, label })
  const first = [
    button(center - edge, center - edge + leftWidth, 'again', 0),
    button(center - edge + leftWidth + gap, center + edge, 'bonus', 1)
  ]
  const solo = button(center - 144, center + 144, 'again', 2)
  // During aiming and the final pose, the physical action and the copy
  // occupy different bands. Recompute their common origin on a new snapshot.
  const top = heading.y + 70
  const end = Math.min(h * 1074/1560, safe.bottom - 6)
  const room = Math.max(1, end - top)
  // Reserve a fraction of a pixel so the two ends of an exact fit cannot
  // invert through floating point round-off (e.g. 360 x 640).
  const stageHeight = Math.min(630, room - .01)
  const mid = (top + end)/2
  const travel = (room - stageHeight)/2
  const stage = band(view, mid + 22*h/1560, stageHeight,
    432, 300, mid - travel, mid + travel)
  const scale = Math.min(1, stage.width/432, stageHeight/630,
    Math.max(.01, (line.y - 54 - top)/510))
  const origin = stage.y - 757 * scale
  const ending = band(view, heading.y+41*scale, 126, 432, 328, .08*h, origin+505*scale-63)
  // The wider pose includes the rotated penguin on the floor. Keep its
  // entire vertical extent between the result text and the first hot pixel.
  const upper = Math.max(ending.y+63+9, stage.y-stageHeight/2)
  const lower = Math.min(line.y-46-10, stage.y+stageHeight/2)
  const poseScale = Math.max(0, Math.min(scale, (lower-upper)/(994-504)))
  const pose = {
    scale: poseScale,
    origin: clamp(stage.y-757*poseScale, upper-504*poseScale, lower-994*poseScale)
  }
  // On a return visit this one control replaces the hint arrow.
  // Keep a full 92 units high, independent of the artwork scale.
  const ry=origin+817*scale
  const resume={...box(stage.x-119,ry-46,stage.x+119,ry+46),action:'resume',label:0}
  const collided = heading.collided || ending.collided || line.collided || stage.collided ||
    scale < .59 || poseScale < .5
  return { ...view, heading, ending, line, first, solo, stage, scale, origin, pose, resume, collided }
}

export function target(view, round, available, p, chase = false, resume = false) {
  if (!view || view.collided || !inside(p, view.safe) || view.blocks.some(r => inside(p, r))) return null
  if (round.aiming) return resume && round.act===1 && inside(p,view.resume) ? 'resume' : 'drop'
  if (!available) return null
  if (round.act === 2 && !chase) return inside(p,view.solo) ? 'again' : null
  if (inside(p,view.first[0])) return 'again'
  if (inside(p,view.first[1])) return round.act === 1 ? 'bonus' : 'chase'
  return null
}
