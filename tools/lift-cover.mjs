import {chromium} from 'playwright'
import sharp from 'sharp'
import {build} from 'esbuild'
import {mkdir,readFile,writeFile} from 'node:fs/promises'
import {resolve,join} from 'node:path'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'

// Draw a marketing still from the artwork that shipped in this candidate.
// No SDK, authoring UI, host overlay or fake "Play" button in the image.
export async function cover(stage,dir) {
  await mkdir(dir,{recursive:true})
  const {files,cuts}=await import(pathToFileURL(resolve(stage,'atlas.js')).href)
  const photos={}
  for (const [key,name] of Object.entries(files)) {
    photos[key]='data:image/'+(name.endsWith('jpg')?'jpeg':'png')+';base64,'+
      (await readFile(join(stage,name))).toString('base64')
  }
  const cast=(await readFile('design/homebound/cast.woff2')).toString('base64')
  const entry=await build({stdin:{resolveDir:resolve('.'),contents:`
    import {painter} from './lift/paint.js'
    import {lobby} from './lift/stage.js'
    import {stamp,frames} from './lift/story.js'
    window.poster=async ({photos,cuts,cast})=>{
      document.fonts.add(await new FontFace('Cast','url(data:font/woff2;base64,'+cast+')').load())
      const images={}
      for (const [id,path] of Object.entries(photos)) {
        const image=new Image()
        image.src=path
        await image.decode()
        images[id]=image
      }
      const canvas=document.createElement('canvas')
      canvas.width=1080; canvas.height=1920
      const c=canvas.getContext('2d')
      c.scale(1.5,1.5)
      const p=painter(c,images,cuts)
      lobby(p,{w:720,h:1280,head:{top:238},ground:1070,scale:1})
      p.word(stamp,360,260,29,520)
      p.word(frames.b.title,360,370,102,627,-.039)
      c.save()
      c.textBaseline='middle'; c.textAlign='center'; c.font='40px Cast'
      c.lineJoin='round'; c.strokeStyle='#17231c'; c.lineWidth=8
      c.strokeText('只有一个名额',360,463)
      c.fillStyle='#fff3d3'; c.fillText('只有一个名额',360,463)
      c.restore()
      p.shadow(358,1068,125)
      p.part('lifted',355,764,251,-.07)
      p.tag('员工',544,610,115,.106,'#abe4c5')
      p.tag('随身物品',145,837,193,-.1)
      p.glint(465,563,23)
      return canvas.toDataURL().split(',')[1]
    }`},format:'iife',bundle:true,write:false})
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM||undefined})
  try {
    const page=await browser.newPage()
    await page.addScriptTag({content:entry.outputFiles[0].text})
    const data=Buffer.from(await page.evaluate(arg=>window.poster(arg),{photos,cuts,cast}),'base64')
    const meta=await sharp(data).metadata()
    assert.equal(meta.width,1080)
    assert.equal(meta.height,1920)
    assert.ok(data.length<10*1024*1024)
    await writeFile(join(dir,'cover.png'),data)
    await sharp(data).extract({left:0,top:240,width:1080,height:1440}).resize(360).png()
      .toFile(join(dir,'crop.png'))
    await sharp(data).resize(360).png().toFile(join(dir,'small.png'))
  } finally {await browser.close()}
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href===import.meta.url) {
  await cover('out/lift/stage','out/lift/art')
}
