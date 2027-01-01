import { singleTap } from '../game/tap.js'
import { pointerToCanvasUV } from '../game/pointer-coordinates.js'
import { layout, dimensions, hit } from './layout.js'
import { start, accept, advance, beats, readyToChoose } from './story.js'
import { files, cuts } from './atlas.js'
import { painter } from './paint.js'
import { paint } from './stage.js'
import { orchestra } from './sound.js'

export async function pictures(resolve) {
  const images={}
  await Promise.all(Object.keys(files).map(name=>new Promise((yes,no)=>{
    const image=new Image()
    image.onload=()=>{ images[name]=image; yes() }
    image.onerror=()=>no(Error('Missing sheet '+name))
    image.src=resolve(files[name])
  })))
  return images
}

export function createEpisode(canvas,ready,resolve=url=>url,createAudio,observe) {
  const c=canvas.getContext('2d')
  const s=start(),tap=singleTap(),audio=orchestra(createAudio)
  const images={}
  let v=null, pen=null, key='', active=false, disposed=false, sent=false
  let animation=null, last=null
  function stopLoop() {
    if (animation!==null) cancelAnimationFrame(animation)
    animation=last=null
    tap.reset()
  }
  const usable=()=>active && !disposed && v && !v.collided && pen
  const moving=()=>s.path.length<2 || s.age<2400
  function schedule() {
    if (usable() && animation===null && (moving() || audio.mixing())) animation=requestAnimationFrame(tick)
  }
  function draw() {
    if (!usable()) return
    c.setTransform(canvas.width/v.w,0,0,canvas.height/v.h,0,0)
    paint(pen,v,s,tap.pressed())
    if (!sent) {
      sent=true
      ready()
      if (disposed || !active) return
    }
    audio.show(true)
    observe?.(v,s,tap.pressed(),readyToChoose(s))
    schedule()
  }
  function tick(now) {
    animation=null
    if (!usable()) return
    const ms=Math.max(0,now-(last??now))
    if (last!==null && ms<(s.age>1800 && s.path.length<2?78:22)) {
      schedule()
      return
    }
    last=now
    const dt=Math.min(100,ms)
    audio.step(dt)
    // A long line can outlive the 2.4 s animation. Finish the mix without
    // running the final pose again or leaving music permanently ducked.
    if (!moving()) { schedule(); return }
    advance(s,dt,audio.play)
    draw()
  }
  function show(value) {
    if (disposed || active===value) return
    stopLoop()
    active=value
    if (active) draw()
    else audio.show(false)
  }
  function resize(width,height,dpr,snapshot) {
    if (disposed) return
    const ratio=Math.min(Math.sqrt(2400000/Math.max(1,width*height)),Math.max(1,Math.min(2,dpr||1)))
    const next=dimensions(width,height,ratio,snapshot)
    if (key===next) return
    key=next
    stopLoop()
    if (!(width>0 && height>0)) { v=null; audio.show(false); return }
    v=layout(width,height,snapshot)
    pen=painter(c,images,cuts)
    const w=Math.round(width*ratio),h=Math.round(height*ratio)
    if (canvas.width!==w) canvas.width=w
    if (canvas.height!==h) canvas.height=h
    if (v.collided) {
      audio.show(false)
      console.warn('Cannot fit lift in current safe area')
      return
    }
    draw()
  }
  function pointer(e) {
    if (!usable()) return
    const uv=pointerToCanvasUV(e,canvas)
    const kind=e.type.slice(7)
    const pressed=tap.pressed()
    const action=tap.event(kind,{
      id:e.pointerId, x:e.clientX, y:e.clientY,
      primary:e.isPrimary!==false && (kind!=='down'||e.button==null||e.button===0),
      time:Number.isFinite(e.timeStamp)?e.timeStamp:performance.now(),
      target:uv && hit(v,s,{x:uv.x*v.w,y:uv.y*v.h})
    })
    if (action && accept(s,action)) {
      audio.gesture()
      audio.cut(s.hint ? 'hint' : action==='undo' ? '' : s.path)
      audio.play(beats[s.path] && !s.age ? beats[s.path][0][1] : 'click')
      if (s.path.length===1) { audio.prime('clasp'); audio.prime('bell') }
      last=null
      draw()
    } else if (pressed!==tap.pressed()) draw()
  }
  function cancel() {
    const pressed=tap.pressed()
    tap.reset()
    if (pressed) draw()
  }
  const events=['pointerdown','pointermove','pointerup','pointercancel']
  for (const type of events) canvas.addEventListener(type,pointer)
  canvas.addEventListener('pointerleave',cancel)
  window.addEventListener('blur',cancel)
  function destroy() {
    disposed=true
    stopLoop()
    audio.destroy()
    for (const type of events) canvas.removeEventListener(type,pointer)
    canvas.removeEventListener('pointerleave',cancel)
    window.removeEventListener('blur',cancel)
    v=pen=null
  }
  const loaded=pictures(resolve).then(decoded=>{
    if (disposed) return
    Object.assign(images,decoded)
    draw()
  })
  audio.prime('swish')
  return { loaded, resize, show, interrupt:audio.interrupt, destroy }
}
