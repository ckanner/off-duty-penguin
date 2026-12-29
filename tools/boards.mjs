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
    const data=await p.locator('#stage').screenshot()
    return sharp(data).resize(315,683,{fit:'fill'}).png().toBuffer()
  }
  const frames=[]
  for (const k of ['first','crack','home','both','bag','second','sleep','voice']) {
    if(k==='second')await p.locator('[data-key=home]').click()
    frames.push(await capture(k))
  }
  if(!process.argv.includes('--takes'))await sheet(4,2,frames).png().toFile('docs/artboards.png')
  // In reading order, each row tells one gag without dialogue.
  const takes=[]
  for(const key of ['home','both','bag','sleep','voice']){
    await p.locator('[data-key='+key+']').click()
    for(const panel of await p.locator('.acts canvas').all()){
      const bytes=await panel.screenshot()
      takes.push({input:await sharp(bytes).resize(258,284).png().toBuffer(),
        left:8+266*(takes.length%3),top:8+292*Math.floor(takes.length/3)})
    }
  }
  await sharp({create:{width:806,height:1468,channels:3,background:'#061d24'}})
    .composite(takes).jpeg({quality:91,chromaSubsampling:'4:4:4'}).toFile('docs/beats.jpg')
  // Keep the previous approved full frames during pre-production.
  if(!process.argv.includes('--takes')){
    const replies=[]
    for (const k of ['home','both','bag']) {
      await p.locator('[data-key='+k+']').click()
      replies.push(await capture('second'))
    }
    await sheet(3,2,[...frames.slice(2,5),...replies]).jpeg({quality:93,chromaSubsampling:'4:4:4'}).toFile('docs/storyboards.jpg')
  }
} finally { await b.close() }
