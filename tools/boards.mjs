// Static art direction comes from the design study, never a captured game frame.
import { chromium } from 'playwright'
import sharp from 'sharp'
import { strict as assert } from 'node:assert'
const b=await chromium.launch({executablePath:process.env.CHROMIUM||undefined})
try {
  const p=await b.newPage({viewport:{width:1360,height:1100},deviceScaleFactor:2})
  await p.goto(new URL('../design/index.html',import.meta.url).href)
  assert.equal(await p.evaluate(()=>window.ready),true)
  const sheet = (cols,rows,tiles)=>sharp({
    create:{width:315*cols,height:683*rows,channels:3,background:'#102c36'}
  }).composite(tiles.map((input,i)=>({input,left:315*(i%cols),top:683*Math.floor(i/cols)})))
  const capture=async key=>{
    await p.locator('[data-key='+key+']').click()
    const data=await p.locator('canvas').screenshot()
    return sharp(data).resize(315,683,{fit:'fill'}).png().toBuffer()
  }
  const frames=[]
  for (const k of ['first','crack','home','both','bag','second','sleep','voice']) {
    if(k==='second')await p.locator('[data-key=home]').click()
    frames.push(await capture(k))
  }
  await sheet(4,2,frames).png().toFile('docs/artboards.png')
  const replies=[]
  for (const k of ['home','both','bag']) {
    await p.locator('[data-key='+k+']').click()
    replies.push(await capture('second'))
  }
  await sheet(3,2,[...frames.slice(2,5),...replies]).jpeg({quality:93,chromaSubsampling:'4:4:4'}).toFile('docs/storyboards.jpg')
} finally { await b.close() }
