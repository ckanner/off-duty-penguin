import { roomScore } from '../game/score.js'

// Static URLs are intentional. The mobile packer must see every clip.
export const clips = {
  lobby:  () => new Audio('./assets/lobby.mp3'),
  bell:   () => new Audio('./assets/bell.mp3'),
  swish:  () => new Audio('./assets/swish.mp3'),
  clasp:  () => new Audio('./assets/clasp.mp3'),
  click:  () => new Audio('./assets/click.mp3'),
  bounce: () => new Audio('./assets/bounce.mp3'),
  gasp:   () => new Audio('./assets/gasp.mp3'),
  stamp:  () => new Audio('./assets/stamp.mp3'),
  flip:   () => new Audio('./assets/flip.mp3'),
  pop:    () => new Audio('./assets/pop.mp3'),
  sigh:   () => new Audio('./assets/sigh.mp3')
}

export function orchestra(create = id => clips[id]()) {
  const score = roomScore(() => create('lobby'))
  const bank = new Map()
  const playing = new Set()
  const rewind = new Set()
  let visible = false, interrupted = false, disposed = false
  function prime(id) {
    if (disposed || bank.has(id)) return bank.get(id)
    try {
      const sound = create(id)
      sound.onended = () => { playing.delete(sound); rewind.delete(sound) }
      bank.set(id,sound)
    } catch (error) { bank.set(id,null); console.warn('Missing cue', id, error) }
    return bank.get(id)
  }
  function stop() {
    for (const clip of playing) {
      rewind.add(clip)
      try { clip.pause() } catch (error) { console.warn('Cue pause', error) }
    }
    playing.clear()
  }
  function play(id) {
    if (disposed || !visible || interrupted) return
    const clip = prime(id)
    if (!clip) return
    try {
      if (rewind.delete(clip) || playing.has(clip)) clip.currentTime = 0
      playing.add(clip)
      const result = clip.play()
      score.duck()
      result?.catch?.(error => {
        if (error?.name !== 'NotAllowedError' && error?.name !== 'AbortError') {
          console.warn('Cue playback', id, error)
        }
      })
    } catch (error) { console.warn('Cannot play', id, error) }
  }
  function show(value) {
    visible = value
    if (!value) stop()
    score.show(value)
  }
  function interrupt(value) {
    interrupted = value
    if (value) stop()
    score.interrupt(value)
  }
  function destroy() {
    disposed = true
    stop()
    for (const clip of bank.values()) if (clip) clip.onended = null
    bank.clear()
    rewind.clear()
    score.destroy()
  }
  return { show, interrupt, destroy, stop, play, prime, gesture:score.gesture, step:score.step }
}
