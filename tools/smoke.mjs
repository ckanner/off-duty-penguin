// Black-box pass against the same single-file build a player opens. Real RAF.
import { chromium, webkit, firefox } from 'playwright'
import { pathToFileURL } from 'node:url'
import { resolve } from 'node:path'
import assert from 'node:assert/strict'

const engine = process.env.ENGINE || 'chromium'
const browser = await ({chromium, webkit, firefox})[engine].launch({
  executablePath: engine === 'chromium' ? process.env.CHROMIUM : undefined
})
const url = pathToFileURL(resolve('out/play.html')).href
const errors = []
try {
  const page = await browser.newPage({viewport: {width:360,height:640},hasTouch: true})
  page.on('pageerror', e => errors.push(String(e)))
  page.on('request', r => { if (!/^(file:|data:)/.test(r.url())) errors.push(r.url()) })
  page.setDefaultTimeout(6000)
  await page.goto(url)
  await page.waitForSelector('[data-ready=true]')
  // Observe the fill inside each CTA, away from the label, not internal state.
  const buttons = async (status) => page.waitForFunction(expected => {
    const c = document.querySelector('canvas')
    const g = c.getContext('2d')
    const rgb = (x,y) => Array.from(g.getImageData(c.width*x, c.height*y,1,1).data).slice(0,3)
    const close = (a,b) => a.every((v,i) => Math.abs(v-b[i]) < 7)
    const light = [255,188,104], dark = [23,68,82]
    const double = close(rgb(.245,.7),dark) && close(rgb(.737,.7),light)
    const single = close(rgb(.345,.7),light) && close(rgb(.657,.7),light)
    return expected === 2 ? double : expected === 1 ? single : !double && !single
  }, status)
  const tap = (x,y) => page.touchscreen.tap(x,y)
  await buttons(0)
  await tap(140,240)
  await buttons(2)
  await tap(235,448)
  await buttons(0)
  await tap(232,240)
  await buttons(2)
  await tap(120,448)
  await buttons(0)
  for (const [width,height] of [[390,844], [1280,860], [320,568]]) {
    await page.setViewportSize({width,height})
    const actual = await page.locator('canvas').evaluate(c => {
      const r = c.getBoundingClientRect()
      return [r.top,r.height,document.body.scrollHeight]
    })
    assert.deepEqual(actual, [0,height,height])
  }
  assert.deepEqual(errors,[])
  console.log(engine, browser.version(), '360x640 local touch: first, bonus, replay')
} finally {
  await browser.close()
}
