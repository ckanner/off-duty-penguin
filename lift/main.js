import { createEpisode } from './episode.js'
import { connect } from '../game/bridge.js'

// Acquire Ready synchronously. Only the first interactive draw will send it.
const ready = dy.deferFeedReady()
const episode = createEpisode(document.getElementById('game'), ready)
// Keep the host object's methods and their receivers at the SDK boundary.
const ports = {
  watchAudio: interrupt => {
    if (typeof dy.onAudioInterruptionBegin !== 'function' || typeof dy.onAudioInterruptionEnd !== 'function' ||
        typeof dy.offAudioInterruptionBegin !== 'function' || typeof dy.offAudioInterruptionEnd !== 'function') return
    const begin = () => interrupt(true)
    const end = () => interrupt(false)
    function remove() {
      try { dy.offAudioInterruptionBegin(begin) }
      finally { dy.offAudioInterruptionEnd(end) }
    }
    try {
      dy.onAudioInterruptionEnd(end)
      dy.onAudioInterruptionBegin(begin)
    } catch (error) {
      remove()
      throw error
    }
    return remove
  },
  watchSafeArea: listener => dy.watchSafeArea(listener),
  refreshSafeArea: () => dy.refreshSafeArea(),
  onLifecycleChange: listener => dy.onLifecycleChange(listener),
  offLifecycleChange: listener => dy.offLifecycleChange(listener)
}
connect(ports, episode, window, () => import('./scenes/detail.js'))
episode.loaded.catch(error => console.warn('Continuing with paper theatre', error))
