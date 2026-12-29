import { chromium } from 'playwright'
import { build } from 'esbuild'
import { mkdir, writeFile, readFile } from 'node:fs/promises'
import sharp from 'sharp'

// Compose using the game's own layers. These are source images, not SDK screenshots.
const {outputFiles} = await build({entryPoints:['game/paint.js'],bundle:true,write:false,format:'iife',globalName:'draw'})
const browser = await chromium.launch({executablePath:process.env.CHROMIUM})
try {
  const page = await browser.newPage()
  const sources = {}
  for (const k of ['room','ice','props','characters','words']) {
    const path = k === 'words' ? 'design/words.png' : 'design/raw/'+k+'.png'
    sources[k] = 'data:image/png;base64,' + await readFile(path,'base64')
  }
  await page.evaluate(data => { window.sources = data }, sources)
  await page.addScriptTag({content:outputFiles[0].text})
  await mkdir('release',{recursive:true})
  const proofs = []
  for (const variant of ['cover','cover-b','clean']) {
    const png = await page.evaluate(async variant => {
      const canvas = document.createElement('canvas')
      canvas.width=1080
      canvas.height=1920
      const c = canvas.getContext('2d')
      const images = {}
      for (const k of ['room','ice','props','characters','words']) {
        const img = new Image()
        img.src = window.sources[k]
        await img.decode()
        images[k] = img
      }
      const pen = draw.painter(c, images)
      c.drawImage(images.room,0,0,1080,1920)
      const vignette = c.createRadialGradient(540,950,240,540,950,1100)
      vignette.addColorStop(0,'#08243500')
      vignette.addColorStop(1,'#0113228c')
      c.fillStyle=vignette
      c.fillRect(0,0,1080,1920)
      pen.couch(571,1300,449,0)
      if (variant !== 'cover-b') {
        c.save()
        c.translate(541,880)
        c.rotate(-.044)
        c.scale(1.98,1.98)
        c.translate(-360,-578)
        pen.prism(0,false)
        c.restore()
        pen.star(176,748,35,'#d9f9ff')
        pen.star(912,968,31,'#fff4bd')
        pen.star(880,716,17,'#e7feff')
      } else {
        c.save()
        c.translate(542,832)
        c.rotate(.08)
        c.scale(1.84,1.84)
        c.translate(-360,-578)
        pen.sprite('ice',360,578,424)
        c.restore()
        pen.sprite('shock',420,893,450,-.095)
        pen.sprite('bag',762,978,234,.19)
        for (let i=0;i<21;i++) {
          const a=i*2.4
          c.save()
          c.translate(540+Math.sin(a)*(349+i%4*34),880+Math.cos(a)*(210+i%3*22))
          c.rotate(i)
          c.beginPath()
          c.moveTo(-11,4)
          c.lineTo(8,-24)
          c.lineTo(12,7)
          c.lineTo(6,18+i%7)
          c.closePath()
          c.fillStyle=i%2 ? '#a8ecffbd':'#cdeef0a0'
          c.fill()
          c.restore()
        }
      }
      if (variant !== 'clean') {
        c.save()
        c.translate(540,488)
        c.rotate(-.027)
        c.drawImage(images.words,0,0,872,163,-477,-89,954,178)
        c.restore()
        pen.star(90,386,25)
        pen.star(968,578,21)
      }
      return canvas.toDataURL().split(',')[1]
    },variant)
    const jpg = await sharp(Buffer.from(png,'base64')).jpeg({quality:94,chromaSubsampling:'4:4:4'}).toBuffer()
    await writeFile('release/'+variant+'.jpg',jpg)
    if (variant === 'clean') continue
    const x = variant === 'cover' ? 0 : 1
    for (const [index,top] of [120,240,360].entries()) {
      const tile = await sharp(jpg).extract({left:0,top,width:1080,height:1440}).resize(240,320).toBuffer()
      proofs.push({input:tile,left:8+index*248,top:8+x*328})
    }
  }
  await sharp({create:{width:752,height:664,channels:3,background:'#e7e3d8'}})
    .composite(proofs).jpeg({quality:90}).toFile('release/crop-study.jpg')
} finally { await browser.close() }
