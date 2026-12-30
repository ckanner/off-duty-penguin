import { newRound, frameClock, advance, commit, canChoose } from './rules.js'
import { soundBank } from './foley.js'
import { roomScore } from './score.js'
import { layout, target } from './layout.js'
import { seriesSheets, scenery } from './plates.js'
import { makeShot, stepShot, resting, decide, continueFrom, turnLetter, unfolding } from './serial.js'
import { soundEvents } from './series-sound.js'
import { makeStage, seriesHit } from './stage.js'
import { painter } from './paint.js'
import { pace, rolling } from './pace.js'
import { bookmark } from './bookmark.js'
import { makeScene } from './scene.js'
import { singleTap } from './tap.js'
import { asset, sheets } from './art.js'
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
  clockwork: () => new Audio('./assets/clockwork.mp3'),
  crack: () => new Audio('./assets/crack.mp3'),
  swish: () => new Audio('./assets/swish.mp3'),
  click: () => new Audio('./assets/click.mp3'),
  duvet: () => new Audio('./assets/duvet.mp3'),
  pop: () => new Audio('./assets/pop.mp3'),
  bounce: () => new Audio('./assets/bounce.mp3'),
  thud: () => new Audio('./assets/thud.mp3'),
  gasp: () => new Audio('./assets/gasp.mp3'),
  clasp: () => new Audio('./assets/clasp.mp3'),
  sigh: () => new Audio('./assets/sigh.mp3'),
  pearls: () => new Audio('./assets/pearls.mp3'),
  paw: () => new Audio('./assets/paw.mp3'),
  flip: () => new Audio('./assets/flip.mp3'),
  rings: () => new Audio('./assets/rings.mp3'),
  muffle: () => new Audio('./assets/muffle.mp3'),
  snore: () => new Audio('./assets/snore.mp3'),
  stamp: () => new Audio('./assets/stamp.mp3'),
  breeze: () => new Audio('./assets/breeze.mp3'),
  glide: () => new Audio('./assets/glide.mp3')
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

export function createEpisode(canvas, ready, resolve = path => path, clip = id => packagedClips[id](), archive) {
  const ctx = canvas.getContext('2d')
  const round = newRound()
  const tap = singleTap()
  const speed = pace()
  const clock = frameClock()
  const music = roomScore(clip)
  const audio = soundBank(clip,music.duck)
  let view = null, render = null, frameId = null
  let visible = false, disposed = false, notified = false, drawn = false
  let dimensions = ''
  let shot = null, stage = null, pen = null, loading = false

  let offered=null, resume=null
  const progress=bookmark(archive,route=>{
    offered=route
    if (visible) warm()
  })

  // Decode additional pictures serially, off the critical path. Until all
  // are usable the original ending is a fully functional replay. Retrying
  // a round can resume an interrupted or failed local image load.
  async function warm() {
    if (stage || loading || disposed) return
    loading=true
    try {
      for (const name of Object.keys(seriesSheets)) {
        if (disposed) return
        if (!images[name]) images[name] = await loadImage(resolve(scenery(name)))
      }
      if (disposed) return
      stage=makeStage(ctx,pen)
      if (round.act===2 && canChoose(round)) {
        tap.reset()
        refresh()
      }
    } catch (error) {
      console.warn('Cannot prepare next episode',error)
    } finally { loading=false }
  }

  function repaint() {
    if (!visible || !render || !view || disposed) return
    ctx.setTransform(canvas.width/view.w, 0, 0, canvas.height/view.h, 0, 0)
    if (shot) stage(view,shot,tap.pressed(),speed)
    else {
      // A returning cloud read cannot change the target under a held finger.
      if (!tap.pressed()) resume=stage && offered && round.aiming && round.act===1 ? offered : null
      render(view,round,tap.pressed(),!!stage,resume?.length)
    }
    drawn = !view.collided
    if (drawn && !notified) {
      notified = true
      ready()
      if (visible && !disposed) progress.foreground(true)
    }
    music.show(drawn && visible && !disposed)
  }
  function animating() {
    return shot ? !resting(shot) || unfolding(shot) || rolling(shot,speed.enabled()) : !canChoose(round)
  }
  function schedule() {
    if (visible && drawn && frameId === null && (animating() || music.mixing())) frameId=requestAnimationFrame(frame)
  }
  function frame(now) {
    frameId = null
    if (!visible || !drawn || disposed) return
    const before = shot ? shot.age : round.age
    const dt = clock.sample(now)
    music.step(dt)
    // A paper or a still reaction can outlast the last cue. Only lift the
    // music here. Keep the illustration and all story clocks still.
    if (!animating()) { schedule(); return }
    if (rolling(shot,speed.enabled())) {
      if (speed.step(shot,dt,tap.held())) {
        enter(continueFrom(shot,'right'))
        clock.reset()
        repaint()
      } else {
        // The reaction is over. The only moving pixels are inside the button.
        pen.meter(view.first[1],speed.remaining(),tap.pressed()==='right')
      }
      schedule()
      return
    }
    if (shot) {
      stepShot(shot,dt)
      if (!shot.aiming && !shot.mail) soundEvents(shot.result,before,shot.age,audio.play)
    } else audio.update(round,before,advance(round,dt))
    repaint()
    schedule()
  }
  function suspend() {
    speed.reset()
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
    if (!(width > 0 && height > 0)) { music.show(false); return }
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
    if (!visible) {
      music.show(false)
      audio.pause()
      progress.foreground(false)
    } else {
      if (notified) progress.foreground(true)
      if (offered) warm()
      refresh()
    }
  }

  function enter(route) {
    shot=route.length ? makeShot(route) : null
    speed.enter(shot)
    offered=null
    resume=null
    if (!shot) Object.assign(round,newRound())
    progress.record(route)
    audio.pause()
    audio.play('click')
  }
  function perform(action) {
    if (shot) {
      if (action==='pace') {
        speed.toggle()
        audio.play('click')
      } else if (turnLetter(shot,action)) {
        audio.play(shot.mail?'flip':'click')
      } else if (shot.aiming) {
        if (!decide(shot,action)) return
        audio.pause()
        soundEvents(shot.result,-1,0,audio.play)
      } else {
        const next=continueFrom(shot,action)
        if (next===null) return
        enter(next)
      }
    } else if (action==='resume') {
      if (!resume || !stage || round.act!==1 || !round.aiming) return
      enter(resume)
    } else if (action==='chase') {
      if (!stage || round.act!==2 || !canChoose(round)) return
      enter([round.previous, round.caught.result])
    } else {
      const sound=commit(round,action)
      if (!sound) return
      audio.action(sound)
      warm()
    }
    clock.reset()
    refresh()
  }

  function pointer(e) {
    if (!visible || !drawn || !view || disposed) return
    const kind = e.type.slice(7)
    const uv = pointerToCanvasUV(e, canvas)
    const x = e.clientX, y = e.clientY
    const point = uv && { x: uv.x * view.w, y: uv.y * view.h }
    const before = tap.pressed()
    if (kind==='down' && rolling(shot,speed.enabled())) speed.reset()
    const action = tap.event(kind, {
      id: e.pointerId, primary: e.isPrimary !== false && (kind !== 'down' || e.button == null || e.button === 0),
      x, y, time: Number.isFinite(e.timeStamp) ? e.timeStamp : performance.now(),
      target: point && (shot ? seriesHit(view,shot,point) : target(view,round,canChoose(round),point,!!stage,!!resume))
    })
    if (action) {
      music.gesture()
      perform(action)
    }
    else if (before !== tap.pressed()) repaint()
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

  // Warm one non-playing clip in parallel with image loading. Nothing
  // ever awaits audio. A failed or blocked device still gets a full scene.
  audio.prime('crack')
  const images = {}
  const loaded = Promise.all(Object.keys(sheets).map(async name => {
    images[name] = await loadImage(resolve(asset(name)))
  })).then(() => {
    if (disposed) return
    pen = painter(ctx,images)
    render = makeScene(ctx,pen)
    refresh()
  })

  function destroy() {
    if (disposed) return
    show(false)
    disposed = true
    progress.destroy()
    offered=null
    resume=null
    music.destroy()
    audio.destroy()
    for (const type of events) canvas.removeEventListener(type, pointer)
    canvas.removeEventListener('pointerleave', cancel)
    window.removeEventListener('blur', cancel)
  }
  function interrupt(value) {
    music.interrupt(value)
    audio.interrupt(value)
  }
  return { resize, show, loaded, destroy, interrupt }
}
