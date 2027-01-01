import { roomScore } from '../game/score.js'
import { speech } from './speech.js'

// Only the chosen line is prepared, and only after the user taps.
export const lines = {
  hint:'pa-limit', a:'pa-staff', b:'pa-item', ab:'pa-family', bb:'pa-family',
  one:'pa-one', eighteen:'pa-eighteen'
}

// Static URLs are intentional. The mobile packer must see every clip.
export const clips = {
  'pa-limit':  () => new Audio('./assets/pa-limit.mp3'),
  'pa-staff':  () => new Audio('./assets/pa-staff.mp3'),
  'pa-item':   () => new Audio('./assets/pa-item.mp3'),
  'pa-family': () => new Audio('./assets/pa-family.mp3'),
  'pa-one': () => new Audio('./assets/pa-one.mp3'),
  'pa-eighteen': () => new Audio('./assets/pa-eighteen.mp3'),
  glide:  () => new Audio('./assets/glide.mp3'),
  thud:   () => new Audio('./assets/thud.mp3'),
  duvet:  () => new Audio('./assets/duvet.mp3'),
  snore:  () => new Audio('./assets/snore.mp3'),
  paw:    () => new Audio('./assets/paw.mp3'),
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
  const voice=speech(prime,score.duck)
  function cut(path) {
    // Cut foley on each edit, but let the PA finish over a fast second tap.
    // Undo and reset, like leaving the scene, discard every previous line.
    if (!path || disposed || !visible || interrupted) voice.cancel()
    else if (path==='hint') {
      if (!voice.busy()) voice.cue(lines.hint,0)
    } else if (path==='one' || path==='eighteen') {
      // Drop an unstarted reminder. Never chop a name or a clause in half
      // just because the viewer has already pressed the floor button.
      voice.discard()
      voice.cue(lines[path],540)
    } else if (['hat','pilot','quilt','alarm'].includes(path)) {
      // The doors are still open for the first beat of the return.
      voice.discard()
    } else if (lines[path]) {
      voice.cue(lines[path],path.length===1 ? 615 : 920)
    } else if (path!=='aa' && path!=='ba') voice.cancel()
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
      // The brass bell rings into the announcement. Give the spoken
      // consonants room over the ticket pops and the landing sound.
      const gain=id==='snore' ? .48 : id==='bell' ? .62 : 1
      clip.volume=gain*(voice.speaking() ? .5 : 1)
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
  function step(dt) {
    voice.step(dt)
    if (!voice.speaking()) score.step(dt)
  }
  const mixing=()=>voice.busy() || score.mixing()
  function show(value) {
    visible = value
    if (!value) cut()
    score.show(value)
  }
  function interrupt(value) {
    interrupted = value
    if (value) cut()
    score.interrupt(value)
  }
  function destroy() {
    disposed = true
    cut()
    for (const clip of bank.values()) if (clip) clip.onended = null
    bank.clear()
    rewind.clear()
    score.destroy()
  }
  return { show, interrupt, destroy, cut, play, prime, gesture:score.gesture, step, mixing }
}
