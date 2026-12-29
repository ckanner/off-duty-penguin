import { createEpisode } from './episode.js'
import { connect } from './bridge.js'

// Acquire Ready synchronously. Only the first interactive draw will send it.
const ready = dy.deferFeedReady()
const episode = createEpisode(document.getElementById('game'), ready)
connect(dy, episode, window, () => import('./scenes/detail.js'))
episode.loaded.catch(error => console.error('Failed to prepare episode', error))
