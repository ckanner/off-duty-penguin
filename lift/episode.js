import { singleTap } from '../game/tap.js'
import { pointerToCanvasUV } from '../game/pointer-coordinates.js'
import { layout, dimensions, hit } from './layout.js'
import { start, accept, advance, beats, readyToChoose, moving, shot, openAt } from './story.js'
import { files, cuts, decodeAt } from './atlas.js'
import { painter } from './paint.js'
import { paint } from './stage.js'
import { orchestra } from './sound.js'

// Each sheet can recover independently. A bad optional prop must not hold
// back the whole cast. Start each later batch one decision ahead.
function pictures(resolve,names,apply) {
  return Promise.all(names.map(name=>new Promise((yes,no)=>{
    const image=new Image()
    image.onload=()=>{ apply(name,image); yes() }
    image.onerror=()=>no(Error('Missing sheet '+name))
    image.src=resolve(files[name])
  })))
}
const batches=[0,1,2].map(beat=>Object.keys(files).filter(name=>decodeAt[name]===beat))

export function createEpisode(canvas,ready,resolve=url=>url,createAudio,observe) {
  const c=canvas.getContext('2d')
  const s=start(),tap=singleTap(),audio=orchestra(createAudio)
  const images={}
  let v=null, pen=null, key='', active=false, disposed=false, sent=false
  let animation=null, last=null, nextBatch=1
  function stopLoop() {
    if (animation!==null) cancelAnimationFrame(animation)
    animation=last=null
    tap.reset()
  }
  const usable=()=>active && !disposed && v && !v.collided && pen
  function schedule() {
    if (usable() && animation===null && (moving(s) || audio.mixing())) animation=requestAnimationFrame(tick)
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
    const idle=s.age>1800 && s.age>openAt(s.path)+400
    if (last!==null && ms<(idle?78:22)) {
      schedule()
      return
    }
    last=now
    const dt=Math.min(100,ms)
    audio.step(dt)
    // A long line can outlive the final reaction. Finish the mix without
    // running the final pose again or leaving music permanently ducked.
    if (!moving(s)) { schedule(); return }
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
      const key=shot(s.path)
      const rewind=action==='undo' || action==='again' || action==='reset'
      audio.cut(s.hint ? 'hint' : rewind ? '' : key)
      audio.play(beats[key] && !s.age ? beats[key][0][1] : 'click')
      if (s.path.length===1) {
        audio.prime('clasp')
        audio.prime('bell')
      }
      if (nextBatch<batches.length && s.path.length>=nextBatch) {
        pictures(resolve,batches[nextBatch++],apply).catch(error=>console.warn('Using paper prop',error))
      }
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
  function apply(name,image) {
    if (disposed) return
    images[name]=image
    if (animation===null) draw()
  }
  const loaded=pictures(resolve,batches[0],apply).then(()=>{
    if (!disposed) draw()
  })
  audio.prime('swish')
  return { loaded, resize, show, interrupt:audio.interrupt, destroy }
}
