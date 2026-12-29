import { createFeed } from './scenes/feed.js'

// Portrait Feed-only. Acquire the deferred callback before starting async work.
const ready = dy.deferFeedReady()
const feed = createFeed(document.getElementById('game'), ready)
let snapshot = null
function layout() {
  feed.resize(window.innerWidth, window.innerHeight, window.devicePixelRatio, snapshot)
}
const areas = dy.watchSafeArea(next => {
  snapshot = next
  layout()
})
function resize() {
  if (!areas.supportsChanges) snapshot = dy.refreshSafeArea()
  layout()
}
function lifecycle(state) {
  const visible = state.visible && (state.scene == null || state.scene === 'feed')
  if (visible) layout()
  feed.show(visible)
}
function exit(event) {
  if (event?.persisted) return
  feed.destroy()
  areas.unsubscribe()
  dy.offLifecycleChange(lifecycle)
  window.removeEventListener('resize', resize)
  window.removeEventListener('pagehide', exit)
}
window.addEventListener('resize', resize)
window.addEventListener('pagehide', exit)
dy.onLifecycleChange(lifecycle)
feed.loaded.catch(error => console.error('Failed to prepare Feed', error))
