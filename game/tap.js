// p.x / p.y are CSS client pixels. "target" must be recomputed from the
// current safe layout on each event. Never consume the host's scrolling.
export function singleTap() {
  const contacts = new Set()
  let start = null

  function reset() {
    contacts.clear()
    start = null
  }
  function event(kind, p) {
    if (kind === 'down') {
      const alone = contacts.size === 0
      contacts.add(p.id)
      start = alone && p.primary && p.target ? { ...p } : null
      return null
    }
    if (!contacts.has(p.id)) return null
    if (kind === 'cancel') start = null
    if (kind !== 'move') contacts.delete(p.id)
    if (!start || start.id !== p.id) return null
    const dt = p.time - start.time
    const distanceSquared = (p.x - start.x) ** 2 + (p.y - start.y) ** 2
    if (!(p.primary && p.target === start.target && dt >= 0 && dt < 550 && distanceSquared < 100)) {
      start = null
      return null
    }
    if (kind !== 'up') return null
    start = null
    return p.target
  }
  return { reset, event, held: () => contacts.size > 0, pressed: () => start?.target || null }
}
