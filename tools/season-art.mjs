// Authoring only. The three character and prop atlases and two sets
// never enter the opening five-image decode path.
import sharp from 'sharp'
import { createHash } from 'node:crypto'
import { readFile, mkdir, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
const hash = async f =>createHash('sha256').update(await readFile(f)).digest('hex')
const art='design/season/art', dest='design/season/plates'
await mkdir(dest,{recursive:true})
const provenance={}
for(const [key,width] of Object.entries({friday:680,bai:640,props:560,office:640,roof:640})){
 const flat=key==='office'||key==='roof'
 const raw=join(art,key+'.png'), filename=(key==='props'?'desk':key)+(flat?'.jpg':'.png')
 const info=await sharp(raw).metadata()
 if(info.width!==(flat?941:1254)||info.height!==(flat?1672:1254)||info.hasAlpha===flat)throw Error('Unexpected sheet '+key)
 const input=sharp(raw).resize({width})
 const path=join(dest,filename)
 const render=flat?input.jpeg({quality:82,mozjpeg:true,chromaSubsampling:'4:4:4'}):input.png({palette:true,colours:256,dither:.13,effort:8,compressionLevel:9})
 const {height,size}=await render.toFile(path)
 provenance[filename]={raw,source:await hash(raw),exported:await hash(path),width,height,size}
 console.log(filename, width, height, size)
}
await writeFile(join(dest,'art.json'),JSON.stringify(provenance,null,2)+'\n')
