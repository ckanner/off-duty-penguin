// Standalone player only. The mobile build never imports this entry point.
import { createEpisode } from './episode.js'
import { rows, controls, frames } from './story.js'
const canvas=document.getElementById('game')
const start=performance.now()
const media=JSON.parse(document.getElementById('stock').textContent)
function ready() {
  canvas.dataset.ready=String(Math.round((performance.now()-start)*10)/10)
}
let current=''
function observe(view,state,pressed,choice) {
  const {path,hint}=state
  const next=[path,hint,pressed,choice].join(',')
  if (current===next) return
  current=next
  canvas.dataset.shot=path||'open'
  canvas.dataset.hint=String(hint)
  canvas.dataset.pressed=pressed||''
  canvas.dataset.choose=String(choice)
  const line=frames[path].line
  const options=rows[path.length].map(id=>controls[id]).join('或')
  canvas.setAttribute('aria-label',line+(choice?options:''))
}
const episode=createEpisode(canvas,ready,p=>media[p],name=>new Audio(media['./assets/'+name+'.mp3']),observe)
function resize() {
  // A wide desktop presents the portrait film in the centre. Match input
  // and display to the canvas rectangle rather than the surrounding window.
  const {width,height}=canvas.getBoundingClientRect()
  episode.resize(width,height,window.devicePixelRatio,{
    safeArea:{left:width*.05,right:width*.95,top:height*.09,bottom:height*.86}
  })
}
function visible() { episode.show(!document.hidden) }
window.addEventListener('resize',resize)
document.addEventListener('visibilitychange',visible)
window.addEventListener('pagehide',e=>{ if (!e.persisted) episode.destroy() })
resize()
visible()
episode.loaded.then(()=>{ canvas.dataset.finish=String(Math.round((performance.now()-start)*10)/10) },
  error=>console.warn('Using paper theatre',error))
