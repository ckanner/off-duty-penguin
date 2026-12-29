import { createEpisode } from './episode.js'
import { connect } from './bridge.js'

// Acquire Ready synchronously. Only the first interactive draw will send it.
const ready = dy.deferFeedReady()
const episode = createEpisode(document.getElementById('game'), ready)
// Keep the host object's methods and their receivers at the SDK boundary.
const ports = {
  watchSafeArea: listener => dy.watchSafeArea(listener),
  refreshSafeArea: () => dy.refreshSafeArea(),
  onLifecycleChange: listener => dy.onLifecycleChange(listener),
  offLifecycleChange: listener => dy.offLifecycleChange(listener)
}
connect(ports, episode, window, () => import('./scenes/detail.js'))
episode.loaded.catch(error => console.error('Failed to prepare episode', error))
