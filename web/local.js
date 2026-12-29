// Standalone local player. Has no platform SDK and makes no network requests.
import { createEpisode } from '../game/episode.js'
import { asset } from '../game/art.js'

// Private to the offline edition. An unavailable file: store leaves play intact.
const key='off-duty-penguin:season-1'
const progress={
  offline:true,
  load(){
    const archive=localStorage.getItem(key)
    return {ok:true,code:0,exist:archive!==null,archive}
  },
  save(value){
    localStorage.setItem(key,value)
    return {ok:true,code:0}
  }
}

// Media metadata must not delay the load event of this self-contained file.
window.addEventListener('load', () => {
  const canvas = document.getElementById('game')
  const feed = createEpisode(canvas, () => canvas.setAttribute('data-ready', 'true'),
    path => media[path], id => new Audio(media[asset(id)]), progress)
  function resize() {
    const {width, height} = canvas.getBoundingClientRect()
    // No overlaid social controls here. Entire surface accepts taps.
    feed.resize(width, height, window.devicePixelRatio, {
      safeArea: {left: 0, top: 0, right: width, bottom: height}, avoidAreas: []
    })
  }
  function show() {
    resize()
    feed.show(!document.hidden)
  }
  window.addEventListener('resize', resize)
  document.addEventListener('visibilitychange', show)
  window.addEventListener('pageshow', show)
  window.addEventListener('pagehide', event => event.persisted ? feed.show(false) : feed.destroy())
  feed.loaded.catch(() => { document.getElementById('unavailable').hidden = false })
  show()
}, {once:true})
