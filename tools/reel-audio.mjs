// Offline only. Reconstruct from the packaged track and the observed times
// of each action. The movie is a mix, not a recording of a phone speaker.
import { execFileSync } from 'node:child_process'
import assert from 'node:assert/strict'
import { musicGain } from '../game/score.js'

export function mixReel(silent,mixed,cues,duration) {
  const rate=44100
  const format=['-f','f32le','-ar',String(rate),'-ac','1']
  const loop=execFileSync('ffmpeg',['-loglevel','error','-i','out/web/assets/clockwork.mp3',
    ...format,'pipe:1'],{maxBuffer:4*1024*1024})
  const frames=loop.length/4
  assert.ok(Math.abs(frames/rate-16.4)<.02,'Unexpected loop length')
  const bed=Buffer.alloc(Math.round(duration*rate)*4)
  let next=0,hit=-Infinity
  for(let n=0;n<bed.length/4;n++){
    const ms=n*1000/rate
    while(next<cues.length&&ms>=cues[next][0])hit=cues[next++][0]
    const fade=Math.min(1,(duration*1000-ms)/250)
    bed.writeFloatLE(loop.readFloatLE((n%frames)*4)*musicGain(ms-hit)*fade,n*4)
  }
  assert.equal(next,cues.length)
  const filters=cues.map(([ms],i)=>'['+(i+2)+':a]adelay='+ms+':all=1[a'+i+']')
  filters.push('[1:a]'+cues.map((_,i)=>'[a'+i+']').join('')+'amix=inputs='+(cues.length+1)+':normalize=0,apad[audio]')
  execFileSync('ffmpeg',[
    '-nostdin','-loglevel','error','-i',silent,...format,'-i','pipe:0',
    ...cues.flatMap(([,id])=>['-i','out/web/assets/'+id+'.mp3']),'-filter_complex',filters.join(';'),
    '-map','0:v','-map','[audio]','-t',String(duration),'-c:v','copy',
    '-c:a','aac','-b:a','128k','-movflags','+faststart',mixed
  ],{input:bed,stdio:['pipe','ignore','inherit']})
}
