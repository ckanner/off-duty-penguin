import { newRound, frameClock, advance, commit, canChoose, landingSound, DROP, POSE } from './rules.js'
import { layout, target } from './layout.js'
import { makeScene } from './scene.js'
import { singleTap } from './tap.js'
import { asset, sheets, sounds } from './art.js'
import { pointerToCanvasUV } from './pointer-coordinates.js'

function loadImage(url) {
  return new Promise((resolve, reject) => {
    const image = new Image()
    image.onload = () => resolve(image)
    image.onerror = () => reject(Error('Cannot load a packaged image'))
    image.src = url
  })
}

// Explicit file names also let the platform inspect every sound before launch.
const packagedClips = {
  crack: () => new Audio('./assets/crack.mp3'),
  swish: () => new Audio('./assets/swish.mp3'),
  click: () => new Audio('./assets/click.mp3'),
  duvet: () => new Audio('./assets/duvet.mp3'),
  pop: () => new Audio('./assets/pop.mp3'),
  bounce: () => new Audio('./assets/bounce.mp3'),
  thud: () => new Audio('./assets/thud.mp3')
}
function soundBank(create) {
  const bank = {}
  function get(id) {
    if (!(id in bank)) {
      try { bank[id] = create(id) }
      catch (error) { bank[id] = null; console.warn('Cannot load sound', id, error) }
    }
    return bank[id]
  }
  return {
    prime: get,
    play(id) {
      const sound = get(id)
      if (!sound) return
      try {
        sound.currentTime = 0
        const result = sound.play()
        if (result && result.catch) result.catch(error => {
          if (!['NotAllowedError','AbortError'].includes(error.name)) console.warn('Playback failed', id, error)
        })
      } catch (error) { console.warn('Cannot start sound', id, error) }
    },
    pause() {
      for (const id of sounds) bank[id]?.pause()
    }
  }
}

// JSON serialization of SDK rectangles probes a non-contract toJSON property.
// Compare only the geometry; include every exclusion and the backing ratio.
export function layoutKey(width, height, ratio, snapshot) {
  const fields = [width, height, ratio]
  const add = r => {
    if (r) fields.push(r.left, r.top, r.right, r.bottom)
    else fields.push('absent')
  }
  add(snapshot?.safeArea)
  for (const block of snapshot?.avoidAreas || []) add(block)
  return fields.join('|')
}

export function createEpisode(canvas, ready, resolve = path => path, clip = id => packagedClips[id]()) {
  const ctx = canvas.getContext('2d')
  const round = newRound()
  const tap = singleTap()
  const clock = frameClock()
  let view = null, render = null, audio = null, frameId = null
  let visible = false, disposed = false, notified = false, drawn = false
  let dimensions = ''

  function repaint() {
    if (!visible || !render || !view || disposed) return
    ctx.setTransform(canvas.width/view.w, 0, 0, canvas.height/view.h, 0, 0)
    render(view, round, tap.pressed())
    drawn = !view.collided
    if (drawn && !notified) {
      notified = true
      ready()
    }
  }
  function schedule() {
    if (visible && drawn && frameId === null && !canChoose(round)) frameId = requestAnimationFrame(frame)
  }
  function frame(now) {
    frameId = null
    if (!visible || !drawn || disposed) return
    const before = round.age
    const sound = advance(round, clock.sample(now))
    if (sound) audio.play(sound)
    repaint()
    schedule()
    // The outcome is already locked. Only prepare sounds that can be used.
    if (round.aiming || disposed || !visible) return
    if (before < DROP && round.age >= DROP) audio.prime(landingSound(round.caught.result))
    if (before < POSE && round.age >= POSE) {
      audio.prime('click')
      if (round.act === 1) audio.prime('swish')
    }
  }
  function suspend() {
    tap.reset()
    clock.reset()
    drawn = false
    if (frameId !== null) cancelAnimationFrame(frameId)
    frameId = null
  }
  function refresh() {
    repaint()
    schedule()
  }
  function resize(width, height, dpr, snapshot) {
    if (disposed) return
    const ratio = Math.min(2, Math.max(1, dpr || 1))
    const key = layoutKey(width, height, ratio, snapshot)
    if (key === dimensions) return
    dimensions = key
    suspend()
    view = null
    if (!(width > 0 && height > 0)) return
    view = layout(width, height, snapshot)
    const px = Math.round(width*ratio), py = Math.round(height*ratio)
    if (canvas.width !== px) canvas.width = px
    if (canvas.height !== py) canvas.height = py
    if (view.collided) console.warn('Cannot fit current safe areas')
    refresh()
  }
  function show(next) {
    if (disposed || visible === next) return
    visible = next
    suspend()
    if (!visible) audio?.pause()
    else refresh()
  }

  function pointer(e) {
    if (!visible || !drawn || !view || disposed) return
    const kind = e.type.slice(7)
    const uv = pointerToCanvasUV(e, canvas)
    const x = e.clientX, y = e.clientY
    const point = uv && { x: uv.x * view.w, y: uv.y * view.h }
    const before = tap.pressed()
    const action = tap.event(kind, {
      id: e.pointerId, primary: e.isPrimary !== false && (kind !== 'down' || e.button == null || e.button === 0),
      x, y, time: Number.isFinite(e.timeStamp) ? e.timeStamp : performance.now(),
      target: point && target(view, round, canChoose(round), point)
    })
    if (action) {
      const sound = commit(round, action)
      if (sound) {
        audio.play(sound)
        clock.reset()
        refresh()
      }
    } else if (before !== tap.pressed()) repaint()
  }
  function cancel() {
    const pressed = tap.pressed()
    tap.reset()
    if (drawn && pressed) repaint()
  }
  const events = ['pointerdown','pointermove','pointerup','pointercancel']
  for (const type of events) canvas.addEventListener(type, pointer)
  canvas.addEventListener('pointerleave', cancel)
  window.addEventListener('blur', cancel)

  const images = {}
  const loaded = Promise.all(Object.keys(sheets).map(async name => {
    images[name] = await loadImage(resolve(asset(name)))
  })).then(() => {
    if (disposed) return
    render = makeScene(ctx, images)
    audio = soundBank(clip)
    refresh()
    // The opening has one possible gesture. Other clips can wait until
    // their branch is known. A tap during Ready can still get its clip.
    if (!disposed) audio.prime('crack')
  })

  function destroy() {
    if (disposed) return
    show(false)
    disposed = true
    for (const type of events) canvas.removeEventListener(type, pointer)
    canvas.removeEventListener('pointerleave', cancel)
    window.removeEventListener('blur', cancel)
  }
  return { resize, show, loaded, destroy }
}
