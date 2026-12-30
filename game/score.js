// An impact gets space immediately. A cluster of sounds holds the bed down
// until the last one. The offline edit also uses this exact envelope.
export const releaseMs = 430
export function musicGain(ms) {
  const t = Math.max(0,Math.min(1,(ms-180)/(releaseMs-180)))
  return .4 + .6*t*t*(3-2*t)
}

// The CLI's audio bridge can preserve Chromium's refusal text while
// translating DOMException into Error. A decode/device error must not retry.
function needsGesture(error) {
  return error?.name === 'NotAllowedError' ||
    /play\(\) failed because the user didn't interact with the document first/i.test(error?.message)
}

// The score lives for the whole episode. Cutting a falling or rolling cue
// must never restart it. The host owns its mute switch and overall gain.
export function roomScore(create) {
  let track = null, visible = false, interrupted = false, disposed = false
  let playing = false, waiting = false, retried = false, failed = false
  let generation = 0, elapsed = releaseMs, level = 1

  function stop() {
    generation++
    elapsed = releaseMs
    if (!playing && !(waiting && track)) return
    playing = false
    try { track.pause() }
    catch (error) { console.warn('Cannot pause score',error) }
  }
  function fail(error) {
    failed = true
    stop()
    console.warn('Score unavailable', error)
  }
  function volume(value) {
    if (value === level) return
    try {
      track.volume = value
      level = value
    } catch (error) { fail(error) }
  }
  function start() {
    if (disposed || failed || !visible || interrupted || waiting || playing) return
    const ticket = ++generation
    function refused(error) {
      if (ticket !== generation) return
      if (needsGesture(error)) {
        playing = false
        waiting = true
      } else fail(error)
    }
    try {
      if (!track) {
        track = create('clockwork')
        track.loop = true
        track.onerror = () => fail('decode')
      }
      volume(1)
      if (failed) return
      playing = true
      const result = track.play()
      if (result?.catch) result.catch(refused)
    } catch (error) { refused(error) }
  }
  function show(value) {
    if (disposed || visible === value) return
    visible = value
    if (visible) start()
    else stop()
  }
  function interrupt(value) {
    if (disposed || interrupted === value) return
    interrupted = value
    if (value) stop()
    else start()
  }
  function gesture() {
    if (!waiting || retried || !visible || interrupted || disposed) return
    waiting = false
    // A host may have already unlocked the same media element at pointerdown.
    if (track?.paused === false) {
      playing = true
      return
    }
    retried = true
    start()
  }
  function duck() {
    if (!playing) return
    elapsed = 0
    volume(musicGain(0))
  }
  const mixing = () => playing && elapsed < releaseMs
  function step(dt) {
    if (!mixing()) return
    elapsed += dt
    volume(musicGain(elapsed))
  }
  function destroy() {
    disposed = true
    stop()
    if (track) track.onerror = null
    track = null
  }
  return { show, interrupt, gesture, duck, mixing, step, destroy }
}
