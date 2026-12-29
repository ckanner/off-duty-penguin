// Source for the eight checked-in Foley effects. Short original impacts,
// breath and filtered noise. Requires ffmpeg with libmp3lame only to rebuild.
import {execFileSync} from 'node:child_process'
import {seriesSounds} from '../game/series-sound.js'
const rate=44100, tau=2*Math.PI
const spec={
  pearls:[.28,.38], paw:[.212,.46], flip:[.29,.32], rings:[.455,.25],
  muffle:[.35,.33], snore:[.645,.23], stamp:[.305,.54], breeze:[.75,.16]
}

function make(id) {
  const [seconds,peak]=spec[id]
  const buf=new Float32Array(Math.round(seconds*rate))
  let seed=982791+seriesSounds.indexOf(id)
  function grain(at,life,amp,draw,rise=.002) {
    let mid=0, low=0, wool=0
    const start=Math.round(rate*at)
    for(let i=start;i<buf.length;i++){
      const t=(i-start)/rate
      seed=(Math.imul(seed,1664525)+1013904223)>>>0
      const noise=seed/2147483648-1
      mid+=(noise-mid)*.42
      low+=(noise-low)*.056
      wool+=(low-wool)*.048
      const env=Math.min(1,t/rise)*Math.exp(-Math.max(0,t-rise)/life)
      buf[i]+=amp*env*draw(t,mid,low,wool,noise)
    }
  }
  const rumble=(_,m,l,w)=>w*6
  const crisp=(_,m,l)=>m-l
  const dull=(_,m,l,w)=>(l-w)*3.2
  const vibration=(at,hz,life,size)=>grain(at,life,size,t=>Math.sin(t*tau*hz))
  const tap=(at,hz,life,size)=>grain(at,life,size,t=>Math.sin(tau*(hz*t+.59*(1-Math.exp(-184*t)))))
  switch(id) {
    case 'pearls':
      // Two tapioca bubbles squeeze through a straw and pop.
      for(const [at,f] of [[0,342],[.092,415]]){
        grain(at,.03,.61,t=>Math.sin(tau*(t*f+2500*t*t)))
        grain(at+.012,.009,.26,crisp)
      }
      break
    case 'paw':
      grain(0,.011,.68,dull)
      tap(0,175,.028,.77)
      for(const at of [.014,.022,.035]) grain(at,.012,.24,crisp)
      vibration(.057,2262,.018,.038)
      break
    case 'flip':
      grain(0,.06,.7,crisp,.053)
      grain(.044,.032,.89,dull,.068)
      for(const at of [.031,.063,.086,.142]) grain(at,.012,.78,crisp)
      tap(.135,255,.019,.44)
      break
    case 'rings':
      // A single alarm mechanism with two uneven strikers.
      for(const at of [0,.064,.121,.19,.237,.306]){
        grain(at,.007,.48,crisp)
        for(const [f,g] of [[1224,.32],[1807,.23],[3098,.08]])vibration(at,f,.041,g)
      }
      break
    case 'muffle':
      grain(0,.032,.72,rumble)
      grain(.013,.09,.44,dull,.031)
      tap(0,114,.038,.64)
      vibration(.006,1224,.012,.21)
      vibration(.073,1224,.012,.046)
      break
    case 'snore':
      // Flutter on inhalation, then a little nasal puff.
      grain(0,.046,.8,(t,m,l,w)=>(w*9+l)*(.56+.44*Math.sin(tau*(29*t-12*t*t))),.172)
      grain(.009,.04,.29,t=>Math.tanh(2*Math.sin(tau*(113*t-93*t*t))),.155)
      grain(.332,.065,.62,dull,.068)
      grain(.391,.074,.61,rumble,.076)
      grain(.381,.006,.21,crisp)
      break
    case 'stamp':
      tap(0,96,.054,.82)
      tap(.003,298,.033,.62)
      grain(0,.012,1.06,crisp)
      grain(.019,.075,.31,rumble)
      tap(.062,373,.011,.31)
      grain(.076,.007,.54,crisp)
      break
    case 'breeze':
      grain(0,.089,.76,rumble,.092)
      grain(.108,.164,.47,dull,.158)
      grain(.237,.117,.69,rumble,.092)
      grain(.334,.065,.24,crisp,.096)
      break
  }
  const top=buf.reduce((p,y)=>Math.max(p,Math.abs(y)),0)
  return buf.map((v,i)=>v*peak/top*Math.min(1,(buf.length-1-i)/1103))
}

for(const id of seriesSounds){
  const raw=make(id)
  if(raw.some(x=>!Number.isFinite(x)||Math.abs(x)>.6))throw Error(id)
  const out='foley/'+id+'.mp3'
  execFileSync('ffmpeg',['-loglevel','error','-y','-f','f32le','-ar','44100','-ac','1',
    '-i','pipe:0','-map_metadata','-1','-c:a','libmp3lame','-b:a','80k',out],{input:Buffer.from(raw.buffer)})
  const bytes=execFileSync('ffmpeg',['-loglevel','error','-i',out,'-f','f32le','pipe:1'])
  const check=new Float32Array(bytes.buffer,bytes.byteOffset,bytes.byteLength/4)
  if(check.length!==raw.length || check.some(x=>!Number.isFinite(x)||Math.abs(x)>.69)) throw Error('Bad decode '+id)
  const db=v=>(20*Math.log10(v)).toFixed(1)
  const level=db(Math.sqrt(check.reduce((a,b)=>a+b*b,0)/check.length))
  if(+level < -39 || +level > -15) throw Error(id+' RMS '+level)
  console.log(id,check.length/rate,'sec',db(check.reduce((p,y)=>Math.max(p,Math.abs(y)),0)),'dBFS, RMS',level)
}
