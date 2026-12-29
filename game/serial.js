import { letterFor } from './letters.js'

// The first two shots share chapter 1. Thereafter the index of the next
// shot is the chapter number. A skipped night occupies two explicit holes.
const options = [
  ['home','both','bag'], ['sleep','voice'], ['tea','red'], ['file','paw'],
  ['ring','hush'], ['play','tuck'], ['leave','work','rescue']
]
export const finales = ['carpet','all','guest','lost','duty','hired']
export function presenter(earlier) {
  return earlier[2] === 'tea' ? 'friday' : 'kun'
}

export function validHistory(h) {
  if (!Array.isArray(h) || h.length < 2 || h.length > 7) return false
  for (let i=0;i<h.length;i++) {
    if ((i===3 || i===4) && h[i]===null && h.length>=5 && h[3]===h[4]) continue
    if (!options[i].includes(h[i])) return false
  }
  if (h[6]==='rescue' && h[3]!=='paw') return false
  if (h[6]==='work' && h[3]==='paw') return false
  return true
}

// The two paper widths are visible and always fill the same space. A
// smothered alarm plus a covered boss buys extra room on the leave form.
export function papers(h) {
  const left = h[5]==='play' ? 'leave' : 'work'
  const right = left==='leave' ? 'work' : 'leave'
  const split = h[4]==='hush' && h[5]==='tuck' ? -38 : 0
  return { left, right, split }
}

export function timed(n) {
  return n===2 || n===4 || n===6
}

// Positions are offsets from stage centre. The first actor's slide
// changes where the drink lands, and the folder shifts the alarm's start.
export function teaOnRight(h) { return h[0]==='home' }
export function motion(h,age) {
  const n=h.length
  const turn=(period,lead)=>Math.cos(Math.PI*2*((age+lead)%period)/period)
  if(n===2)return 106*turn(3640,205)
  if(n===4)return 108*turn(3380,h[3]==='paw'?1710:20)
  if(n===6)return -118*turn(3280,140)
  return 0
}
export function stillAt(k) {
  if(k==='rescue')return 2160
  if(k==='play')return 2120
  if(finales.includes(k))return 2310
  return 1680
}
export function makeShot(route) {
  if (!validHistory(route)) throw Error('Impossible story history')
  const h=route.slice()
  return {chapter:h.length, history:h, aiming:true, age:0, x:motion(h,0),
    releaseAge:0, result:null, aim:null}
}

export function resting(s) {
  return !s.aiming && s.age>=stillAt(s.result)
}
export const revealTime=315
export const unfolding=s=>!!s.mail && s.mail.age<revealTime

export function turnLetter(s,input) {
  if (s.chapter!==7 || !resting(s) || unfolding(s)) return false
  if (s.mail) {
    if (input!=='left') return false
    s.mail=null
  } else {
    if (input!=='letter') return false
    s.mail={...letterFor(s.result,s.history),age:0}
  }
  return true
}
export function stepShot(s,dt) {
  if (!Number.isFinite(dt) || dt<=0) return
  if (s.mail) {
    s.mail.age=Math.min(revealTime,s.mail.age+dt)
    return
  }
  if (resting(s)) return
  if (s.aiming) {
    s.age+=dt
    s.x=motion(s.history,s.age)
  } else s.age=Math.min(s.age+dt,stillAt(s.result))
}
function reveal(s,second) {
  const h=s.history
  switch(s.chapter) {
    case 2: return (s.x>=0)===teaOnRight(h)?'tea':'red'
    case 3: return second?'paw':'file'
    case 4: return s.x<0?'hush':'ring'
    case 5: return second?'tuck':'play'
    case 6: {
      const {left,right,split}=papers(h)
      const signed=s.x<split?left:right
      return signed==='work'&&h[3]==='paw'?'rescue':signed
    }
    case 7:
      if (h[6]==='work') return second?'hired':'duty'
      if (!second) return 'carpet'
      if (h[2]==='tea' && h[3]==='paw' && h[4]==='hush') return 'lost'
      return h[5]==='tuck'?'guest':'all'
  }
}

// A decision locks the exact position already drawn, even when a
// physical release sits between two frame callbacks. No timers advance it.
export function decide(s,input) {
  if (!s.aiming) return false
  if (timed(s.chapter) ? input!=='drop' : input!=='left' && input!=='right') return false
  s.result=reveal(s,input==='right')
  s.releaseAge=s.age
  s.aim=input
  s.aiming=false
  s.age=0
  return true
}

// null is an ignored touch. An empty history explicitly reopens the ice.
// Never keep a later decision when returning to a previous shot.
export function continueFrom(s,input) {
  if (!resting(s) || !['left','right'].includes(input)) return null
  if (s.mail) return !unfolding(s) && input==='right'?s.history.slice(0,s.mail.episode):null
  if (s.chapter===7) return input==='left'?[]:s.history.slice(0,6)
  const next=[...s.history,s.result]
  if (input==='right') return next
  if (s.chapter===2) return [...next,null,null]
  return s.history.slice()
}

export function choices(s) {
  const n=s.chapter
  if (s.aiming) {
    if (n===3) return ['先抢稿','先抱猫']
    if (n===5) return ['播语音','盖被子']
    if (n===7) return s.history[6]==='work'?['照单值班','派包去']:['给猫坐','一起挤']
    return []
  }
  if (!resting(s) || unfolding(s)) return []
  if (s.mail) return ['回片尾','重演第 '+s.mail.episode+' 集']
  return [
    ['睡到早会','查爪印'], ['再选','藏闹钟'], ['再藏','去早会'],
    ['再选','去盖章'], ['重盖','上天台'], ['从头追','改结局']
  ][n-2]
}
