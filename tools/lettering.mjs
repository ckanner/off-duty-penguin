import {chromium} from 'playwright'
import {writeFile} from 'node:fs/promises'

const browser = await chromium.launch({executablePath:process.env.CHROMIUM||undefined})
try {
  const page=await browser.newPage()
  const errors=[]
  page.on('pageerror',e=>errors.push(e))
  await page.goto(new URL('../design/lettering.html',import.meta.url).href)
  if(!await page.evaluate(()=>window.ready)||errors.length)throw Error('Lettering did not load')
  const result=await page.evaluate(()=>document.querySelector('canvas').toDataURL().split(',')[1])
  await writeFile(new URL('../design/words.png',import.meta.url),Buffer.from(result,'base64'))
} finally {await browser.close()}
