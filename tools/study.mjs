// Offline first-use study. Keep a byte-identical control and substitute
// only the button cell in a second copy. Neither player knows its group.
import { readFile, writeFile, mkdir } from 'node:fs/promises'
import { pathToFileURL } from 'node:url'
import { resolve } from 'node:path'
import { chromium } from 'playwright'
import sharp from 'sharp'
import assert from 'node:assert/strict'

const player = await readFile('out/play.html','utf8')
const primary = await readFile('out/web/assets/words.png')
const token = primary.toString('base64')
assert.equal(player.split(token).length,2,'run npm run play before the study')
// Repeated readback can switch a 2D surface from GPU to CPU mid-study.
// Pin this pixel-exact comparator only. Normal play and journeys are unchanged.
const browser = await chromium.launch({
  executablePath:process.env.CHROMIUM || undefined,
  args:['--disable-accelerated-2d-canvas']
})
const url = path => pathToFileURL(resolve(path)).href
const issues = []
const raw = png => sharp(png).ensureAlpha().raw().toBuffer()
try {
  const source = await browser.newPage()
  source.on('pageerror',e=>issues.push(String(e)))
  await source.goto(url('design/lettering.html'))
  assert.ok(await source.evaluate(()=>window.ready))
  const alternate = Buffer.from(await source.evaluate(()=>typeset(true).toDataURL().split(',')[1]),'base64')
  await source.close()
  const cell = {left:436,top:1764,width:436,height:108}
  const pixels = await raw(primary)
  const button = await raw(await sharp(alternate).extract(cell).png().toBuffer())
  const meta = await sharp(primary).metadata()
  for (let y=0;y<cell.height;y++) {
    button.copy(pixels,((cell.top+y)*meta.width+cell.left)*4,y*cell.width*4,(y+1)*cell.width*4)
  }
  const png = await sharp(pixels,{raw:{width:meta.width,height:meta.height,channels:4}}).png().toBuffer()
  assert.ok(pixels.equals(await raw(png)))
  const trial = player.replace(token,png.toString('base64'))
  await mkdir('out/study',{recursive:true})
  await writeFile('out/study/01.html',player)
  await writeFile('out/study/02.html',trial)

  async function observe(id,width) {
    const height = width*13/6, href = url('out/study/'+id+'.html')
    const p = await browser.newPage({viewport:{width,height},hasTouch:true})
    p.setDefaultTimeout(6000)
    p.on('pageerror',e=>issues.push(String(e)))
    p.on('request',r=>{if(r.url()!==href && !r.url().startsWith('data:'))issues.push(r.url().slice(0,99))})
    const time = new Date('2026-12-01T13:00:00Z')
    await p.clock.install({time})
    await p.clock.pauseAt(new Date(+time+1000))
    await p.goto(href)
    await p.waitForSelector('[data-ready=true]')
    const frames = []
    async function save() {
      const b = await p.locator('canvas').evaluate(c=>c.toDataURL().split(',')[1])
      frames.push(await raw(Buffer.from(b,'base64')))
    }
    const tap = (x,y) => p.touchscreen.tap(Math.round(width*x),Math.round(height*y))
    // Contexts can start at different phases of Playwright's 16 ms frame
    // clock. Whole ticks give the same number of rAF callbacks in each.
    const stepFrames = n => p.clock.runFor(n*16)
    await save()
    await tap(.41,.39)
    await stepFrames(96)
    await save()
    await tap(.65,.7)
    await stepFrames(42)
    await save()
    await tap(.65,.34)
    await stepFrames(97)
    await save()
    await tap(.333,.7)
    await save()
    await p.close()
    assert.ok(frames[0].equals(frames[4]),id+' must restart cleanly')
    assert.ok(!frames[2].equals(frames[0]) && !frames[2].equals(frames[3]),id+' must play act two')
    return frames
  }
  for (const width of [360,390]) {
    const [a,b] = await Promise.all(['01','02'].map(id=>observe(id,width)))
    for (const i of [0,2,3,4]) assert.ok(a[i].equals(b[i]),'group leak at frame '+i)
    let differences = 0
    for (let i=0;i<a[1].length;i+=4) {
      if (a[1].subarray(i,i+4).equals(b[1].subarray(i,i+4))) continue
      const x = i/4%width/width, y = Math.floor(i/4/width)/(width*13/6)
      assert.ok(x>.51 && x<.79 && y>.675 && y<.725,'change outside label '+[x,y])
      differences++
    }
    assert.ok(differences>300)
    console.log(width,'offline study, changed button pixels',differences,'all other scenes identical')
  }
  assert.deepEqual(issues,[])
} finally { await browser.close() }
