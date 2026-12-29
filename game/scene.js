import { painter } from './paint.js'
import { DROP, LAND, POSE, CHOICE } from './rules.js'

const unit = x => Math.min(1, Math.max(0, x))
const smooth = t => t*t*(3 - 2*t)
const mix = (a,b,t) => a+(b-a)*t

export function makeScene(ctx, images) {
  const pen = painter(ctx, images)
  const { sprite, star, oval } = pen

  function flakes(time) {
    if (time < 0 || time > 544) return
    ctx.save()
    const t = time/480
    ctx.globalAlpha = 1 - smooth(unit((t-.45)/.6))
    for (let j = 0; j < 36; ++j) {
      const a = j*2.4
      const x = 360 + Math.sin(a)*(70 + (74+j%7*32)*t)
      const y = 573 + Math.cos(a)*(52 + (56+j%9*24)*t) - 230*t + 407*t*t
      ctx.save()
      ctx.translate(x,y)
      ctx.rotate(a + (j%2 ? 1 : -1) * (4 + j%6)*t)
      ctx.beginPath()
      ctx.moveTo(0,-10)
      ctx.lineTo(7,-3)
      ctx.lineTo(-3,14+j%7)
      ctx.lineTo(-6,1)
      ctx.closePath()
      ctx.fillStyle = j%2 ? 'rgba(149,223,252,.68)' : 'rgba(217,251,255,.84)'
      ctx.fill()
      ctx.restore()
    }
    ctx.restore()
  }
  function guide(x, age) {
    const drift = 5*Math.sin(age/203)
    for (let j = 0; j < 3; ++j) oval(x,744+j*22+drift,3,3,'rgba(255,241,202,.65)')
    ctx.beginPath()
    ctx.moveTo(x-12,803+drift)
    ctx.lineTo(x,814+drift)
    ctx.lineTo(x+12,803+drift)
    ctx.strokeStyle = '#ffce75'
    ctx.lineWidth = 6
    ctx.lineJoin = 'round'
    ctx.stroke()
  }

  function suspended(s, x) {
    const float = s.aiming ? Math.sin(s.age/470)*4 : 0
    const shine = s.aiming ? Math.sin(s.age/177)*4 : 5
    if (s.act === 1) {
      pen.prism(float, !s.aiming)
      star(181,509+float,17+shine,'#d6f9ff')
      star(541,623+float,14-shine,'#fff9d7')
    } else {
      sprite('tired', x, 950, 141)
      sprite('voice', 269, 579-float, 170)
      sprite('quilt', 458, 577+float, 176, -.08)
      star(392,470+float,15+shine)
      star(524,655+float,10-shine)
    }
    if (s.aiming) guide(s.act === 1 ? 304 : 458, s.age)
  }

  function first(s, x, fall, zoom, recoil, after) {
    const {work, result} = s.caught
    const bagOnly = result === 'bag', both = result === 'both'
    const scoop = smooth(unit((fall - .67)/.33))
    const clear = smooth(unit(after/332))
    if (!bagOnly) {
      // The frame of contact stays at the locked sofa. Only then do we reframe.
      const seated = both ? x - 52 : x
      const px = mix(mix(304, seated, scoop), both ? 288 : 360, zoom)
      const py = mix(mix(575, 928, fall), both ? 751 : 707, zoom) + recoil
      const posture = after < 34 ? 'shock' : both ? 'tired' : 'happy'
      sprite(posture, px, py, mix(190, both ? 215 : 299, zoom),
        mix(-.12*fall, both ? -.13 : 0, zoom))
      if (!both) {
        star(200,612,23*zoom)
        star(530,651,15*zoom)
        star(480,556,11*zoom)
      }
    } else {
      const roll = smooth(unit(after/300))
      const px = mix(304, 264, roll)
      const py = mix(575, 967, fall) - 99*zoom - 67*Math.sin(roll*Math.PI)
      oval(px, 1054-116*zoom, 113*fall+1, 19*fall+1, 'rgba(60,21,21,.32)')
      sprite('shock', px, py, 190+5*zoom, -.17*fall-1.12*roll)
    }
    if (work) {
      const bx = mix(mix(459, x+(both ? 57 : 0), scoop), both ? 454 : 433, zoom)
      const by = mix(mix(620, 963, fall), both ? 791 : 756, zoom) + recoil
      sprite('bag', bx, by, mix(111, both ? 139 : 157, zoom), mix(.13*fall, both ? .1 : -.025, zoom))
    } else if (clear < 1) {
      ctx.save()
      ctx.globalAlpha = 1 - smooth(unit((clear-.64)/.36))
      sprite('bag', 459+302*clear, mix(620, 985, fall) - 121*Math.sin(clear*Math.PI),
        111, .13*fall + 3*clear)
      ctx.restore()
    }
    flakes(s.age - DROP)
  }

  function second(s, x, fall, zoom, recoil, after) {
    const good = s.caught.result === 'sleep'
    const px = mix(x, 360, zoom)
    const settled = after >= 20
    sprite(settled ? good ? 'sleep' : 'shock' : 'tired', px,
      mix(950, good ? 726 : 730, zoom)+recoil, mix(141, good ? 264 : 263, zoom),
      (good ? .04 : -.04)*zoom)
    const clear = smooth(unit(after/314))
    if (clear < 1) {
      ctx.save()
      ctx.globalAlpha = 1 - smooth(unit((clear-.62)/.38))
      const missX = good ? 269 - 367*clear : 458 + 356*clear
      sprite(good ? 'voice' : 'quilt', missX, mix(578, 952, fall) - 103*Math.sin(clear*Math.PI),
        good ? 170 : 176, (good ? -1 : 1)*2.9*clear)
      ctx.restore()
    }
    const catchX = mix(good ? 458 : 269, x, smooth(unit((fall-.68)/.32)))
    sprite(good ? 'quilt' : 'voice', mix(catchX, good ? 360 : 366, zoom),
      mix(mix(578,1001,fall),good ? 841 : 849,zoom)+recoil,
      mix(good ? 176 : 170,good ? 289 : 292,zoom), (good ? -.08 : .01)*(1-zoom))
    if (good) {
      star(222,574,21*zoom)
      star(493,521,13*zoom)
      star(466,546,8*zoom)
    }
  }

  return function draw(view, s, pressed) {
    const x = 360+s.x
    const after = s.aiming ? -LAND : s.age - LAND
    const fall = unit((s.age - DROP)/(LAND - DROP)) ** 2
    const t = unit(after/(POSE-LAND))
    const zoom = smooth(t)
    const spring = Math.sin(4*Math.PI*t)*Math.exp(-t*4)*(1-t)
    const result = s.caught?.result
    const bag = result === 'bag'
    const scale = mix(view.scale,view.pose.scale,zoom)
    const origin = mix(view.origin,view.pose.origin,zoom)
    pen.room(view, zoom, origin, scale)
    ctx.save()
    ctx.translate(view.stage.x - 360*scale, origin)
    ctx.scale(scale,scale)
    pen.couch(mix(x, bag ? 440 : 360, zoom), mix(1001,824,zoom),
      mix(219, bag ? 259 : 372, zoom), .17*spring)
    if (s.aiming || s.age < DROP) suspended(s,x)
    else if (s.act === 1) first(s,x,fall,zoom,30*spring,after)
    else second(s,x,fall,zoom,30*spring,after)
    ctx.restore()

    const outgoing = 1 - unit(t/.32)
    if (outgoing > 0) pen.heading(view.heading, s.act === 1 ? 'first' : 'second', outgoing)
    if (result) pen.heading(view.ending, result, smooth(unit((t-.31)/.49)))
    if (!s.aiming && s.age >= CHOICE) {
      if (s.act === 1) for (const b of view.first) pen.button(b, b.action === pressed)
      else pen.button(view.solo, pressed === 'again')
    }
  }
}
