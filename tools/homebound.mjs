// Build the standalone offline storyboard. Assets come only from the reviewed board.
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { runInNewContext } from 'node:vm'
import sharp from 'sharp'

const out=new URL('../out/',import.meta.url)
const source=new URL('../design/homebound/',import.meta.url)
const file=ref=>new URL(ref,source)
const read=ref=>readFile(file(ref),'utf8')
const [template,styles,book,stage,room,heading,body]=await Promise.all(
  ['index.html','theater.css','story.js','stage.js','theater.js',
    '../fonts/heading-OFL.txt','../fonts/body-OFL.txt'].map(read))
const data=(bytes,type)=>'data:'+type+';base64,'+bytes.toString('base64')
const scripts=[book,stage,room]
// Read the same trusted local JS tables that the board uses. Do not evaluate the DOM entrypoint.
const {pictures,sounds}=runInNewContext(book+'\n'+stage+`
  ;({pictures:Object.values(artFiles),sounds:Object.values(stories).flatMap(
    story=>Object.values(story.states).map(shot=>shot.sound))})`,{}, {timeout:2000})
const assets={}
for(const ref of pictures){
  const bitmap=await sharp(await readFile(file(ref))).webp({quality:91,alphaQuality:100,effort:4}).toBuffer()
  assets[ref]=data(bitmap,'image/webp')
}
for(const name of new Set(['click',...sounds])){
  const ref='../../foley/'+name+'.mp3'
  assets[ref]=data(await readFile(file(ref)),'audio/mpeg')
}
let css=styles
for(const name of ['ticket.woff2','cast.woff2']){
  const font=data(await readFile(file(name)),'font/woff2')
  css=css.replace('url("'+name+'")',()=> 'url("'+font+'")')
}
const sheet='<style>\n/*\n'+heading+'\n'+body+'\n*/\n'+css+'\n</style>'
const html=template.replace('<link rel="stylesheet" href="theater.css">',()=>sheet)
  .replace('<script src="story.js"></script>',()=>'<script>const assetsInFile='+JSON.stringify(assets)+'</script>\n<script>'+scripts[0]+'</script>')
  .replace('<script src="stage.js"></script>',()=>'<script>'+scripts[1]+'</script>')
  .replace('<script src="theater.js"></script>',()=>'<script>'+scripts[2]+'</script>')
await mkdir(out,{recursive:true})
await writeFile(new URL('homebound.html',out),html)
console.log('out/homebound.html',Buffer.byteLength(html),'bytes,',pictures.length,'sheets,',new Set(sounds).size,'foley clips')
