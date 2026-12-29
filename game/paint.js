import { sheets, cuts, titles, replies } from './art.js'
import { seriesSheets, seriesCuts } from './plates.js'
import { titlesigns } from './types.js'

const dimensions = {...sheets,...seriesSheets}
const cast = {...cuts,...seriesCuts}

const tau = Math.PI * 2

function layer(width, height) {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  return canvas
}

export function painter(c, images) {
  function part(sheet, l, t, w, h, x, y, width, height) {
    const img = images[sheet]
    const dx = img.width / dimensions[sheet][0], dy = img.height / dimensions[sheet][1]
    c.drawImage(img, l*dx, t*dy, w*dx, h*dy, x - width/2, y - height/2, width, height)
  }

  // Local coordinates of the 502 x 562 felt face. Borrow the shaded whites
  // and irises from the same painting, keeping both pupils below the lids.
  function glance(width, squash, look) {
    c.scale(width/502, width/502*squash)
    c.translate(-251,-281)
    const dx = Math.max(-1,Math.min(1,look))*17
    for (const left of [true,false]) {
      const center = left ? 184 : 340
      const old = left ? 202 : 325
      const blank = left ? 160 : 350
      part('characters',73+blank,15+223,18,22,old,234,39,22)
      part('characters',73+old-18,15+223,36,22,center+dx,234,36,22)
    }
  }

  // Track the latch with both pupils as the penguin rolls onto its side.
  // Use a light patch and the original painted pupils from the shocked face.
  function track(width, squash, look) {
    c.scale(width/543,width/543*squash)
    c.translate(-271.5,-290)
    for (const left of [true,false]) {
      const old = left ? 228 : 341
      const blank = left ? 198 : 371
      part('characters',53+blank-12,627+204,24,24,old,216,24,24)
      part('characters',53+old-12,627+204,24,24,old+(left ? 8 : 41)*look,216+7*look,24,24)
    }
  }

  function sprite(name, x, y, width, angle = 0, squash = 1, detail) {
    if (width <= .1) return
    const [sheet, l, t, w, h] = cast[name]
    c.save()
    c.translate(x, y)
    if (angle) c.rotate(angle)
    part(sheet, l, t, w, h, 0, 0, width, width*h/w*squash)
    if (name === 'tired' && detail !== undefined) glance(width,squash,detail)
    if (name === 'shock' && detail > 0) track(width,squash,detail)
    if (name === 'bag' && detail > 0) {
      const lift = width*.046*detail
      const latch = width*.01
      // The clasp flicks up, exposing the small dark gap beneath the lid.
      rounded(latch-width*.094,width*.118,width*.188,lift+width*.018,width*.008,'#6e280f')
      rounded(latch-width*.091,width*.036-lift,width*.182,width*.091,width*.02,'#f4aa36')
      rounded(latch-width*.078,width*.046-lift,width*.151,width*.017,width*.008,'#ffe997')
      star(latch+width*.08,width*.05-lift,width*.13*detail,'#fff5bd')
    }
    if (name === 'voice') {
      part('words', 436, 1872, 436, 108, .175*width, -.085*width, .67*width, .17*width)
      c.fillStyle = '#0c6049'
      const bars = [.07,.15,.225,.12,.18,.08]
      for (let i = 0; i < bars.length; i++) {
        const bh = (bars[i]+(detail || 0)*(i%2 ? .098 : -.041))*width
        c.fillRect((-.34+.042*i)*width, -.076*width-bh/2, .024*width, bh)
      }
    }
    c.restore()
  }
  function oval(x, y, w, h, color) {
    c.save()
    c.translate(x,y)
    c.scale(w,h)
    c.beginPath()
    c.arc(0,0,1,0,tau)
    c.fillStyle = color
    c.fill()
    c.restore()
  }
  function star(x, y, size, color = '#ffe598') {
    if (size < .1) return
    c.beginPath()
    c.moveTo(x + .86*size, y)
    for (let j = 1; j < 8; ++j) {
      const a = j * Math.PI / 4, r = j%2 ? size*.23 : size
      c.lineTo(x+Math.cos(a)*r*.86, y+Math.sin(a)*r)
    }
    c.closePath()
    c.fillStyle = color
    c.fill()
  }
  function rounded(x, y, w, h, r, color, ctx = c) {
    ctx.beginPath()
    ctx.moveTo(x+r, y)
    ctx.lineTo(x+w-r, y)
    ctx.quadraticCurveTo(x+w, y, x+w, y+r)
    ctx.lineTo(x+w, y+h-r)
    ctx.quadraticCurveTo(x+w, y+h, x+w-r, y+h)
    ctx.lineTo(x+r, y+h)
    ctx.quadraticCurveTo(x, y+h, x, y+h-r)
    ctx.lineTo(x, y+r)
    ctx.quadraticCurveTo(x, y, x+r, y)
    ctx.closePath()
    ctx.fillStyle = color
    ctx.fill()
  }
  // Each translucent gradient starts on a fresh transparent surface. Reuse
  // pixels rather than gradient state across native context resets.
  const floorShade = layer(4, 720)
  {
    const ctx = floorShade.getContext('2d')
    const shade = ctx.createLinearGradient(0, 720*.005/.46, 0, 720*.41/.46)
    shade.addColorStop(0, 'rgba(6,30,38,0)')
    shade.addColorStop(1, 'rgba(4,19,28,.78)')
    ctx.fillStyle = shade
    ctx.fillRect(0,0,4,720)
  }
  const iceTint = layer(760,486)
  {
    const ctx = iceTint.getContext('2d')
    const tint = ctx.createLinearGradient(200,16,660,446)
    tint.addColorStop(0, 'rgba(173,233,255,.19)')
    tint.addColorStop(.26, 'rgba(255,255,255,.02)')
    tint.addColorStop(.27, 'rgba(188,249,255,.19)')
    tint.addColorStop(.39, 'rgba(255,255,255,.05)')
    tint.addColorStop(1, 'rgba(178,234,254,.27)')
    rounded(0,0,760,486,114,tint,ctx)
  }
  function couch(x, y, width, compression) {
    const floor = y + width * .28
    oval(x, floor, width*.51, width*.076, 'rgba(32,15,10,.27)')
    oval(x, floor, width*.419, width*.045, 'rgba(39,16,6,.33)')
    const w = width * (1 + compression*.21)
    sprite('sofa', x, y + width * .28 * compression, w, 0, (1-compression)*width/w)
  }
  function heading(box, key, alpha, yOffset = 0) {
    if (alpha <= 0) return
    c.save()
    c.globalAlpha = alpha
    const w = box.width
    part('words', 0, 252*titles.indexOf(key), 872, 252, box.x, box.y+yOffset, w, w*252/872)
    c.restore()
  }
  function sign(key,x,y,width,height=Infinity) {
    const cut=titlesigns[key]
    const ratio=Math.min(width/cut[3],height/cut[4])
    if (ratio>0) part(...cut,x,y,ratio*cut[3],ratio*cut[4])
  }
  function button(hit, pressed, caption) {
    const {left, right, top, label} = hit
    const w = right - left, offset = pressed ? 4 : 0
    rounded(left, top+5, w, 87, 44, label ? '#a9481d' : '#081d24')
    rounded(left, top+offset, w, 86, 43, label ? '#ffe2ac' : '#97b8bc')
    rounded(left, top+4+offset, w, 82, 41, label ? '#ffbc68' : '#174452')
    if (caption) {
      sign(caption,(left+right)/2,top+46+offset,w-20,54)
      return
    }
    const scale = Math.min(1, w / (label === 0 ? 122 : label === 1 ? 158 : 190))
    part('words', (label % 2)*436, 1764 + (label > 1 ? 108 : 0), 436, 108,
      (left+right)/2, top+46+offset, 218*scale, 54*scale)
  }
  function meter(hit, remaining, down) {
    const w=(hit.right-hit.left)*.53
    const x=(hit.left+hit.right-w)/2, y=hit.top+74+(down?4:0)
    c.fillStyle='#a8592b'; c.fillRect(x,y,w,5)
    c.fillStyle='#fffae6'; c.fillRect(x,y,w*remaining,5)
  }
  function room(view, zoom, origin = view.origin, scale = view.scale, scene = 'room') {
    // Pin the wall/floor seam to the sofa as the camera pushes in.
    const {w, h, cx} = view
    const bh = Math.max(h, 1560*scale) * (1 + .487*zoom)
    const bw = Math.max(w, bh*720/1560)
    const seam = origin + scale*(1001 - 270*zoom)
    const top = Math.max(h-bh, Math.min(0, seam - bh*1001/1560))
    c.drawImage(images[scene], cx-bw/2, top, bw, bh)
    c.drawImage(floorShade,0,h*.54,w,h*.46)
  }
  function reply(origin) {
    const row = replies.indexOf(origin)
    if (row >= 0) part('words',0,1980+row*96,576,96,269,714.5,236,39)
  }
  // Highlights radiate from the rim so the face and clasp stay legible.
  function fissures(float) {
    c.save()
    c.translate(0,float)
    c.beginPath()
    c.moveTo(344,465)
    c.lineTo(352,490)
    c.lineTo(340,498)
    c.lineTo(351,520)
    c.moveTo(351,490)
    c.lineTo(372,505)
    c.lineTo(392,498)
    c.moveTo(176,587)
    c.lineTo(207,597)
    c.lineTo(195,614)
    c.lineTo(218,626)
    c.moveTo(546,545)
    c.lineTo(509,562)
    c.lineTo(507,539)
    c.lineTo(486,547)
    c.moveTo(413,692)
    c.lineTo(411,675)
    c.lineTo(385,683)
    c.lineTo(374,661)
    c.lineWidth=5
    c.strokeStyle='rgba(31,126,175,.45)'
    c.stroke()
    c.lineWidth=2.6
    c.strokeStyle='#efffff'
    c.stroke()
    c.restore()
  }
  function prism(float, flash, look, pressure, glanceAtBag) {
    rounded(171, 460+float, 379, 239, 64, 'rgba(111,206,255,.26)')
    // One path for the suspended air bubbles. No per-bubble context saves.
    c.beginPath()
    for (let i = 0; i < 24; i++) {
      const x = 205+(i*33)%316, y = 495+(i*23)%170+float, radius = i%4+1
      c.moveTo(x+radius,y)
      c.arc(x,y,radius,0,tau)
    }
    c.fillStyle = 'rgba(188,237,252,.27)'
    c.fill()
    sprite(flash ? 'shock' : 'tired', 304, 575+float+2*pressure, 190,
      flash ? 0 : .048*glanceAtBag, 1, flash ? undefined : look)
    sprite('bag', 459, 620+float, 111)
    c.drawImage(iceTint,170,454+float,380,243)
    sprite('ice',360,578+float,424)
    if (pressure) {
      star(198, 522+float, 21, '#f4ffff')
      star(519, 622+float, 16, '#f4ffff')
    }
    if (flash) {
      rounded(170,454+float,380,243,57,'rgba(221,252,255,.32)')
      fissures(float)
      star(268, 472, 37, '#fffef0')
      star(507, 666, 31, '#fffef0')
    }
  }
  return { room, couch, heading, button, meter, prism, sprite, star, oval, reply, rounded, sign, part }
}
