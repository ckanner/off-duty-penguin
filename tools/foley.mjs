// Authoring tool only. Seeded short tactile Foley, no music or runtime synthesis.
// Regeneration needs ffmpeg with libmp3lame. The shipping MP3s are checked in.
import { execFileSync } from 'node:child_process'
import { mkdirSync } from 'node:fs'
import { sounds } from '../game/art.js'

const rate = 44100
const tau = Math.PI * 2
let seed = 82401
function random() {
  seed = (Math.imul(1664525, seed) + 1013904223) >>> 0
  return seed / 4294967296
}

function render(name) {
  const duration = { crack: .38, swish: .23, click: .087, duvet: .48, pop: .25, bounce: .32, thud: .38 }[name]
  const buf = new Float32Array(Math.ceil(duration * rate))
  function burst(offset, life, amp, shape, attack = .001) {
    let slow = 0, fast = 0
    const start = Math.round(offset * rate)
    for (let i = start; i < buf.length; i++) {
      const t = (i - start) / rate
      if (t > life * 7) break
      const white = random() * 2 - 1
      slow += .033 * (white - slow)
      fast += .46 * (white - fast)
      const envelope = Math.min(1, t / attack) * Math.exp(-t / life)
      buf[i] += amp * envelope * shape(t, slow, fast, white)
    }
  }
  const hush = (_, low) => low * 4
  const brush = (_, low, mid) => mid - low
  function impact(at, freq, tail, gain) {
    burst(at, tail, gain, t => Math.sin(tau * (freq * t + .54 * (1 - Math.exp(-140 * t)))), .002)
    burst(at, .014, gain * .35, brush)
  }
  switch (name) {
    case 'crack':
      burst(0, .029, .7, brush)
      impact(0, 226, .032, .46)
      for (let j = 0; j < 22; j++) {
        const start = .008 + .23 * random() ** 2
        const freq = 1200 + random() * 4200
        burst(start, .012 + .019 * random(), .17 * (1 - start * 3),
          (t, l, m, w) => Math.sin(tau * freq * t) + .7 * (w - m))
      }
      break
    case 'swish':
      burst(0, .044, .8, hush, .041)
      burst(.017, .035, .4, brush, .025)
      break
    case 'click':
      impact(0, 464, .011, .63)
      burst(.002, .005, .3, brush)
      break
    case 'pop':
      burst(0, .036, .83, t => Math.sin(tau * (450 * t - 1.8 * (1 - Math.exp(-141 * t)))))
      burst(.003, .006, .3, brush)
      break
    case 'duvet':
      burst(0, .098, .48, hush, .021)
      burst(.039, .109, .24, brush, .052)
      impact(.008, 96, .044, .34)
      break
    case 'bounce':
      impact(0, 126, .048, .64)
      burst(.029, .053, .21, t => Math.sin(tau * (220 * t + 410 * t * t)), .019)
      impact(.142, 140, .024, .14)
      break
    case 'thud':
      impact(0, 97, .045, .84)
      burst(0, .042, .36, hush)
      impact(.067, 164, .029, .49)
      burst(.083, .042, .18, brush)
      break
    default: throw Error('Missing sound ' + name)
  }
  let max = .001
  for (const value of buf) max = Math.max(max, Math.abs(value))
  const peak = {click: .25, swish: .32, crack: .48, duvet: .45}[name] || .5
  return buf.map((sample, i) => sample * peak / max * Math.min(1, (buf.length - i) / 441))
}

mkdirSync('foley', {recursive: true})
for (const name of sounds) {
  execFileSync('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', '-f', 'f32le',
    '-ar', '44100', '-ac', '1', '-i', 'pipe:0', '-map_metadata', '-1', '-c:a',
    'libmp3lame', '-b:a', '80k', 'foley/' + name + '.mp3'], { input: Buffer.from(render(name).buffer) })
}
