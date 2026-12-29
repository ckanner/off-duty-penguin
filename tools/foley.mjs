// Authoring tool only. Seeded short tactile Foley, no music or runtime synthesis.
// Regeneration needs ffmpeg with libmp3lame. The shipping MP3s are checked in.
import { execFileSync } from 'node:child_process'
import { mkdirSync } from 'node:fs'
import { sounds } from '../game/art.js'
import { DROP } from '../game/rules.js'

const rate = 44100
const tau = Math.PI * 2
let seed = 82401
function random() {
  seed = (Math.imul(1664525, seed) + 1013904223) >>> 0
  return seed / 4294967296
}

function render(name) {
  const duration = { crack: .38, swish: .23, click: .087, duvet: .48, pop: .25, bounce: .32, thud: .38,
    gasp: .215, clasp: .185, sigh: .436, glide: .47 }[name]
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
    case 'gasp':
      // A stunned intake of air, with a tiny catch in the throat.
      burst(0, .032, .27, brush, .012)
      burst(.015, .048, .64, (t,l,m) => {
        const p = tau*(312*t + 34*t*(1-Math.exp(-45*t)) + 46*t*Math.sin(24*t))
        const voice = Math.sin(p) + .39*Math.sin(2*p+.24) + .27*Math.sin(3*p)
        return (.75+.2*m)*voice + 1.1*l
      }, .024)
      burst(.052, .03, .18, hush, .012)
      break
    case 'clasp':
      // The small spring, then the heavier catch hitting leather.
      impact(0, 1085, .006, .37)
      burst(.002, .006, .34, brush)
      burst(.009, .012, .12, t => Math.sin(tau*2370*t))
      impact(.047, 293, .018, .61)
      burst(.048, .008, .61, brush)
      burst(.052, .019, .26, t => Math.sin(tau*1538*t)+.43*Math.sin(tau*3246*t))
      impact(.082, 136, .013, .09)
      break
    case 'sigh': {
      // Soft unpitched breath. Two moving resonances slowly round off the
      // vowel without a motor-like, constant-pitch tail.
      let air=0, mouth=0, lip=0, edge=0
      burst(0, .142, .48, (t,l,m,w) => {
        const low=tau*(520+350*Math.exp(-9*t))/rate
        air+=low*mouth
        mouth+=low*(w-air-.29*mouth)
        const high=tau*(1550+390*Math.exp(-12*t))/rate
        lip+=high*edge
        edge+=high*(w-lip-.44*edge)
        const p=tau*(243*t+6.7*(1-Math.exp(-18*t)))
        return air+.44*lip+.16*m+.33*Math.exp(-18*t)*Math.sin(p)
      }, .051)
      break
    }
    case 'glide':
      // Felt wheels over floorboards and a short room tail. No loop.
      burst(0, .132, .16, hush, .068)
      burst(.044, .07, .095, brush, .065)
      impact(.033, 109, .032, .28)
      impact(.045, 248, .022, .24)
      impact(.141, 146, .025, .16)
      burst(.083, .068, .11, (t,l) =>
        Math.sin(tau*(412*t+5.1*(1-Math.exp(-22*t))))*(.72+l), .038)
      impact(.235, 96, .037, .08)
      break
    default: throw Error('Missing sound ' + name)
  }
  let max = .001
  for (const value of buf) max = Math.max(max, Math.abs(value))
  const peak = {click: .25, swish: .32, crack: .48, duvet: .45,
    clasp: .28, gasp: .235, sigh: .18, glide: .135}[name] || .5
  return buf.map((sample, i) => sample * peak / max * Math.min(1, (buf.length - i) / 441))
}

// The opening crack and breath always play together. Bake in their relative
// timing before encoding so a cold media service cannot collapse the gap.
// Keep the breath on its own as well for the second-act wake-up.
const pcm = new Map(sounds.map(id => [id, render(id)]))
const onset = Math.round(rate * DROP / 1000)
const ice = pcm.get('crack'), breath = pcm.get('gasp')
if (onset + breath.length > ice.length) throw Error('Breath outlasts the opening')
for (let i=0; i<breath.length; i++) ice[onset+i] += breath[i]
if (ice.some(v => !Number.isFinite(v) || Math.abs(v) >= 1)) throw Error('Opening mix clips')
// Keep the complete breath, then fade the quiet ice tail over 15 ms.
const tail = onset + breath.length, fade = Math.round(.015 * rate)
if (ice.subarray(tail + fade).some(v => Math.abs(v) > .002)) throw Error('Unexpected ice tail')
for (let i=0; i<fade && tail+i<ice.length; i++) ice[tail+i] *= 1 - (i+1)/fade
pcm.set('crack',ice.slice(0,tail+fade))

mkdirSync('foley', {recursive: true})
for (const name of sounds) {
  execFileSync('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', '-f', 'f32le',
    '-ar', '44100', '-ac', '1', '-i', 'pipe:0', '-map_metadata', '-1', '-c:a',
    'libmp3lame', '-b:a', '80k', 'foley/' + name + '.mp3'], { input: Buffer.from(pcm.get(name).buffer) })
}
