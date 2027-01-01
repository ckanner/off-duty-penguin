import { build } from 'esbuild'
import { copyFile, mkdir, readFile, readdir, rm, writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { clips, lines } from '../lift/sound.js'
import { drawSheets } from './lift-art.mjs'

export const root='out/lift', stage=root+'/stage'
const own=['actors','episode','layout','main','paint','paper','sound','speech','stage','story','doors']
const common=['bridge','score','tap','scenes/feed','scenes/detail']

export async function prepare() {
  // Only replace the known, disposable staging tree. Never touch a CLI project.
  await rm(stage,{recursive:true,force:true})
  await mkdir(stage+'/scenes',{recursive:true})
  await drawSheets(stage)
  for(const name of own) {
    const js=await readFile('lift/'+name+'.js','utf8')
    await writeFile(stage+'/'+name+'.js',js.replaceAll("from '../game/","from './"))
  }
  for(const name of common) await copyFile('game/'+name+'.js',stage+'/'+name+'.js')
  await copyFile('game/openplay.json',stage+'/openplay.json')
  await copyFile('lift/index.html',stage+'/index.html')
  const episodeAudio=new Set(['lobby','bell',...Object.values(lines)])
  for (const id of Object.keys(clips)) {
    const src=episodeAudio.has(id) ? 'lift/sounds/' : 'foley/'
    await copyFile(src+id+'.mp3',stage+'/assets/'+id+'.mp3')
  }
}

export async function local() {
  const media={}
  for(const filename of (await readdir(stage+'/assets')).sort()) {
    const type=filename.endsWith('.jpg')?'image/jpeg':filename.endsWith('.png')?'image/png':'audio/mpeg'
    media['./assets/'+filename]='data:'+type+';base64,'+(await readFile(stage+'/assets/'+filename)).toString('base64')
  }
  const js=await build({entryPoints:['lift/local.js'],bundle:true,write:false,format:'iife',target:'es2020',
    minify:true,plugins:[{name:'generated-lift-sheets',setup(build){
      build.onResolve({filter:/^\.\/atlas\.js$/},()=>({path:resolve(stage,'atlas.js')}))
    }}]})
  const html=(await readFile('lift/index.html','utf8'))
    .replace('</style>',`
    @media (min-aspect-ratio: 5/7) {
      body {
        display:grid;place-items:center;
        background:
          linear-gradient(90deg, #031519d9, transparent 30% 70%, #031519d9),
          repeating-linear-gradient(90deg,#0c2a2c 0,#0c2a2c 30px,#133638 31px,#0a2629 32px);
      }
      canvas { width:56.25vh; box-shadow:0 0 0 1px #c39854a0,0 0 48px 18px #040d0db8; }
    }
    </style>`)
    .replace('  <script src="douyin-interact-bridge-sdk.js"></script>','')
    .replace('<script type="module" src="main.js"></script>',()=>
      '<script type="application/json" id="stock">'+JSON.stringify(media)+'</script>\n  <script>'+
      js.outputFiles[0].text+'</script>')
  if (html.includes('bridge-sdk') || html.includes('dy.deferFeedReady')) throw Error('Host in local edition')
  await writeFile(root+'/play.html',html)
  console.log(root+'/play.html',Buffer.byteLength(html),'bytes,',Object.keys(media).length,'assets')
}
if (process.argv[1] && pathToFileURL(process.argv[1]).href===import.meta.url) {
  await prepare()
  await local()
}
