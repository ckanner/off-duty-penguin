import { DROP, LAND, POSE, CHOICE } from './rules.js'

import { unit, mix, smooth, beat, approach, firstPose, secondPose, titleOpacity } from './acting.js'

export function makeScene(ctx, pen) {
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
  function guide(first, age, seat) {
    const x = first ? 304 : 458
    const aligned = 1 - smooth(unit(Math.abs(x-seat)/52))
    // Keep the line still as the sofa moves. A returning viewer sees
    // the resume control in this space instead of either guide.
    if (first) sprite('aside',360,773.5,333)
    const tip = (first ? 885 : 803) + 5*Math.sin(age/203)
    const dots = first ? 2 : 3, spacing = first ? 17 : 22
    for (let j = 0; j < dots; ++j) oval(x,tip-15-j*spacing,3+aligned,3+aligned,'rgba(255,241,202,.76)')
    ctx.beginPath()
    ctx.moveTo(x-12,tip)
    ctx.lineTo(x,tip+11)
    ctx.lineTo(x+12,tip)
    ctx.strokeStyle = aligned > .55 ? '#fff2bb' : '#ffce75'
    ctx.lineWidth = 6 + 2*aligned
    ctx.lineJoin = 'round'
    ctx.stroke()
  }

  // Keep both targets and their tap zones live from the first frame. Only
  // the short approach of the voice and its illustrated origin change.
  function message(s, float, age, release) {
    const origin = s.previous
    const enter = mix(smooth(unit(age/390)),1,release)
    const pop = beat(age,120,270)*(1-release)
    const knock = beat(age%3100,0,200) + beat(age%3100,233,206)
    const fromDoor = origin === 'home', fallen = origin === 'bag'
    if (fromDoor) {
      for (const x of [179,191]) {
        ctx.beginPath()
        ctx.moveTo(x-7*knock,525-11*knock)
        ctx.lineTo(x+8,542)
        ctx.strokeStyle = '#ffcf8e'
        ctx.lineWidth = 5
        ctx.stroke()
      }
    } else if (origin) {
      const bx = fallen ? mix(266,215,enter) : 269
      const angle = fallen ? -.68*enter-.28*pop : -.03+.09*knock
      sprite('bag', bx, 636-(fallen ? 18*pop : 3*knock), 74, angle, 1, knock)
    }
    const startX = fromDoor ? 211 : fallen ? 229 : 269
    const startY = fromDoor ? 552 : 619
    sprite('voice',mix(startX,269,enter),mix(startY,579,enter)-float-14*pop,
      128+42*enter+8*pop,(fromDoor ? -.14 : .1)*(1-enter))
    pen.reply(origin)
  }

  function suspended(s, x, pressing, continuing) {
    const age = s.aiming ? s.age : s.releaseAge
    const release = s.aiming ? 0 : smooth(unit(s.age/DROP))
    const float = Math.sin(age/470)*4*(1-release)
    const shine = s.aiming ? Math.sin(s.age/177)*4 : 5
    if (s.act === 1) {
      const loop = age % 3800
      const glance = approach(loop, 274, 135) * (1-approach(loop, 644, 154))
      const pressure = pressing ? 1 : 0
      pen.prism(float, !s.aiming, mix((x-322)/86,1,glance), pressure, glance)
      star(181,509+float,17+shine,'#d6f9ff')
      star(541,623+float,14-shine,'#fff9d7')
    } else {
      sprite('tired', x, 950, 141, 0, 1, mix(-1,.87,smooth(unit(age/520))))
      message(s, float, age, release)
      sprite('quilt', 458, 577+float+(pressing ? 4 : 0), 176, -.08)
      if (pressing) star(448, 529, 13, '#fff5c3')
      star(392,470+float,15+shine)
      star(524,655+float,10-shine)
    }
    if (s.aiming && !continuing) guide(s.act === 1, s.age, x)
  }

  function first(s, x, fall, zoom, recoil, after) {
    const {work, result} = s.caught
    const both = result === 'both'
    const act = firstPose(result, after)
    const scoop = smooth(unit((fall - .67)/.33))
    const clear = approach(after, 0, 332)
    if (result === 'bag') {
      const px = mix(304, 264, act.roll)
      const py = mix(575, 967, fall) - 99*zoom - act.lift + 4*act.settle
      oval(px, 1054-116*zoom, 113*fall+1, (19-6*act.lift/70)*fall+1, 'rgba(60,21,21,.32)')
      sprite(act.face, px, py, 190+5*zoom, -.17*fall+act.lean,
        1-.035*act.settle, act.eyes)
    } else {
      // Maintain the actual locked contact point until the camera starts.
      const seated = both ? x - 52 : x
      const px = mix(mix(304, seated, scoop), both ? 288 : 360, zoom) - 10*act.crowded
      const py = mix(mix(575, 928, fall), both ? 751 : 707, zoom) + recoil - 18*act.hop
      const width = mix(190, both ? 215 : 299, zoom)
      // Different wing spans, similar head size across drawings.
      const span = !both && act.face === 'tired' ? .88 : 1
      sprite(act.face, px, py, width*span, mix(-.12*fall, both ? -.13 : 0, zoom)+act.lean,
        1, act.face === 'tired' ? act.eyes : undefined)
      if (!both) {
        star(200,612,(23+4*act.hop)*act.cheer)
        star(530,651,15*act.cheer)
        star(480,556,11*act.cheer)
      }
    }
    if (work) {
      const bx = mix(mix(459, x+(both ? 57 : 0), scoop), both ? 454 : 433, zoom)
      const by = mix(mix(620, 963, fall), both ? 791 : 756, zoom) + recoil
      const click = act.clasp
      sprite('bag', bx-(both ? 20*act.crowded : 0), by-(both ? 16 : 10)*click,
        mix(111, both ? 139 : 157, zoom),
        mix(.13*fall, both ? .1 : -.025, zoom) - (both ? .20 : .12)*click, 1, click)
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
    const {tug, startle, face, pulse, exhale} = secondPose(good, after)
    sprite(face, px, mix(950, good ? 726 : 730, zoom)+recoil+7*tug-31*startle+3*exhale,
      mix(141, good ? 264 : 263, zoom)+12*startle,(good ? .04 : -.04)*zoom-.08*startle+.058*tug,
      1, mix(-1,.87,smooth(unit(s.releaseAge/520))))
    const clear = smooth(unit(good ? (after-52)/352 : after/314))
    if (clear < 1) {
      ctx.save()
      ctx.globalAlpha = 1 - smooth(unit((clear-.62)/.38))
      const missX = good ? 269 - 367*clear : 458 + 356*clear
      sprite(good ? 'voice' : 'quilt', missX, mix(578, 952, fall) - 103*Math.sin(clear*Math.PI),
        good ? 170 : 176, (good ? -1 : 1)*2.9*clear)
      ctx.restore()
    }
    const catchX = mix(good ? 458 : 269, x, smooth(unit((fall-.68)/.32)))
    sprite(good ? 'quilt' : 'voice', mix(catchX, good ? 360 : 366, zoom)+7*tug,
      mix(mix(578,1001,fall),good ? 841 : 849,zoom)+recoil-41*tug-14*startle+4*exhale,
      mix(good ? 176 : 170,good ? 289 : 292,zoom)+12*tug,
      (good ? -.08 : .01)*(1-zoom)-.055*tug+.08*startle, 1, pulse)
    if (startle > 0) {
      star(496,618,18*startle,'#ffdc85')
      star(519,653,10*startle,'#ffedbd')
    }
    if (good) {
      star(222,574,21*zoom+6*exhale)
      star(493,521,13*zoom+4*exhale)
      star(466,546,8*zoom)
    }
  }

  return function draw(view, s, pressed, chase = false, continuing) {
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
    if (s.aiming || s.age < DROP) suspended(s,x,s.aiming && pressed === 'drop',continuing)
    else if (s.act === 1) first(s,x,fall,zoom,30*spring,after)
    else {
      if (chase && s.age>1010) {
        // Friday spots the incoming dot just before the sequel button.
        const peep=approach(s.age,1010,292)
        const ping=approach(s.age,1253,170)
        sprite('cat',479+17*peep,806-106*peep,130*peep,.23)
        if(ping) {
          oval(536,635,25*ping,25*ping,'#ffb887')
          oval(536,635,21*ping,21*ping,'#f34a38')
          oval(530,628,6*ping,4*ping,'#ffccb8')
          star(561,603,12*beat(s.age,1208,293))
        }
      }
      second(s,x,fall,zoom,30*spring,after)
    }
    ctx.restore()

    if (continuing) pen.button(view.resume,pressed==='resume','续看第 '+continuing+' 集')
    const outgoing = 1 - unit(t/.32)
    if (outgoing > 0) pen.heading(view.heading, s.act === 1 ? 'first' : 'second', outgoing)
    if (result) pen.heading(view.ending, result, titleOpacity(result, after))
    if (!s.aiming && s.age >= CHOICE) {
      if (s.act === 1) for (const b of view.first) pen.button(b, b.action === pressed)
      else if (chase) {
        pen.button(view.first[0],pressed === 'again')
        pen.button(view.first[1],pressed === 'chase','追下集')
      } else pen.button(view.solo, pressed === 'again')
    }
  }
}
