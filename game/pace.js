import {resting} from './serial.js'

// The countdown runs on the same visible simulation clock as the actors.
// Never choose an aim, a fork in the story, or an ending for the viewer.
export const readingTime=3000

export function rolling(s,enabled) {
  return !!(enabled && s && s.chapter>=3 && s.chapter<=6 && resting(s))
}

export function pace() {
  let enabled=false,elapsed=0
  const reset=()=>{elapsed=0}
  function toggle() {
    enabled=!enabled
    reset()
  }
  function enter(shot) {
    if(!shot || shot.chapter===7)enabled=false
    reset()
  }
  function step(s,dt,held) {
    if(!rolling(s,enabled) || held)reset()
    else if(Number.isFinite(dt) && dt>0)elapsed+=dt
    return elapsed>=readingTime
  }
  return {enter,step,toggle,reset,enabled:()=>enabled,remaining:()=>1-elapsed/readingTime}
}

export function switchBox(view) {
  const {scale,origin}=view.pose
  const w=Math.max(108,144*scale)
  const right=view.stage.x+Math.min(view.stage.width/2-2,206*scale)
  const y=Math.max(view.heading.y+111,origin+528*scale)
  return {left:right-w,right,top:y-46,bottom:y+46}
}
