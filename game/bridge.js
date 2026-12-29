import { feedArea } from './scenes/feed.js'

// Keep one active state and one event binding, even while a cold scene loads.
export function connect(ports, episode, host, loadDetail) {
  let snapshot = null, current = null, visible = false, disposed = false
  let detail = null, loading = false
  function layout() {
    const area = current === 'feed' ? feedArea : detail
    if (!area || disposed || !visible) return
    const width = host.innerWidth, height = host.innerHeight
    episode.resize(width, height, host.devicePixelRatio, area(width, height, snapshot))
    episode.show(true)
  }
  const areas = ports.watchSafeArea(next => {
    snapshot = next
    layout()
  })
  function resize() {
    if (!areas.supportsChanges) snapshot = ports.refreshSafeArea()
    layout()
  }
  function lifecycle(state) {
    if (disposed) return
    const scene = state.scene === 'detail' ? 'detail' : 'feed'
    const changed = current !== null && current !== scene
    visible = false
    if (changed || !state.visible) episode.show(false)
    current = scene
    if (changed) snapshot = ports.refreshSafeArea()
    visible = state.visible
    if (!visible) return
    if (current === 'detail' && !detail && !loading) {
      loading = true
      loadDetail().then(module => {
        loading = false
        detail = module.detailArea
        if (current === 'detail') layout()
      }).catch(error => {
        loading = false
        console.error('Cannot open direct scene', error)
      })
    }
    layout()
  }
  function exit(event) {
    if (event?.persisted || disposed) return
    disposed = true
    episode.destroy()
    areas.unsubscribe()
    ports.offLifecycleChange(lifecycle)
    host.removeEventListener('resize', resize)
    host.removeEventListener('pagehide', exit)
  }
  host.addEventListener('resize', resize)
  host.addEventListener('pagehide', exit)
  ports.onLifecycleChange(lifecycle)
  return exit
}
