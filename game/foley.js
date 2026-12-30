import { DROP, LAND, POSE, landingSound } from './rules.js'
import { buckleAt, reliefAt, wakeAt } from './acting.js'

const replies = {
  home: { at: reliefAt, id: 'sigh' },
  both: { at: buckleAt, id: 'clasp' },
  bag: { at: buckleAt, id: 'clasp' },
  sleep: { at: 428, id: 'sigh' },
  voice: { at: wakeAt, id: 'gasp' }
}

// A release, an impact and a reaction all follow the same simulation clock.
// No delayed callbacks to outlive a retry, pause, or hidden scene.
export function soundBank(create, duck = () => {}) {
  const clips = new Map()
  const active = new Set()
  const interruptedClips = new Set()
  let interrupted = false
  let rolling = false

  function prime(id) {
    if (!clips.has(id)) {
      try {
        const clip = create(id)
        clip.onended = () => {
          active.delete(clip)
          interruptedClips.delete(clip)
        }
        clips.set(id, clip)
      } catch (error) { clips.set(id, null); console.warn('Cannot load sound', id, error) }
    }
    return clips.get(id)
  }
  function pause() {
    rolling = false
    for (const clip of active) {
      interruptedClips.add(clip)
      try { clip.pause() }
      catch (error) { console.warn('Cannot pause sound', error) }
    }
    active.clear()
  }
  function play(id) {
    if (interrupted) return
    const clip = prime(id)
    if (!clip) return
    try {
      // A first play starts at zero. Both the platform adapter and HTML
      // restart a finished clip. Seek only after a partially played cue.
      if (interruptedClips.delete(clip)) clip.currentTime = 0
      active.add(clip)
      const result = clip.play()
      duck()
      if (result && result.catch) result.catch(error => {
        if (!['NotAllowedError','AbortError'].includes(error?.name)) console.warn('Playback failed', id, error)
      })
    } catch (error) { console.warn('Cannot start sound', id, error) }
  }
  function action(id) {
    pause()
    rolling = !interrupted && id === 'click'
    play(id)
  }
  function update(round, before, contact) {
    if (round.aiming) {
      if (rolling && before < 192 && round.age >= 192) {
        rolling = false
        play('glide')
      }
      return
    }
    const result = round.caught.result
    const cue = replies[result]
    if (before < DROP && round.age >= DROP) {
      // The first gasp is already inside crack.mp3 at DROP.
      prime(landingSound(result))
      prime(cue.id)
    }
    if (contact) {
      // Cut late-starting flight sounds at the contact frame.
      pause()
      play(contact)
    }
    if (before < LAND+cue.at && round.age >= LAND+cue.at) play(cue.id)
    if (before < POSE && round.age >= POSE) {
      prime('click')
      prime('glide')
      if (round.act === 1) prime('swish')
    }
  }
  function interrupt(value) {
    interrupted = value
    if (value) pause()
  }
  function destroy() {
    pause()
    interrupted = true
    for (const clip of clips.values()) if (clip) clip.onended = null
    clips.clear()
    interruptedClips.clear()
  }
  return { prime, play, action, update, pause, interrupt, destroy }
}
