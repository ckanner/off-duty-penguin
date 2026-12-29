import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { basename, extname } from 'node:path'
import { build } from 'esbuild'
import { exportPlates } from './plates.mjs'
import { exportMedia } from './media.mjs'
import { approvedProps } from './standalone-art.mjs'

const {files} = await exportMedia('out/web')
files.push(...(await exportPlates('out/web')).files)
const props = await approvedProps()
if (props) await writeFile('out/web/assets/props.png', props)
let total = 0
const types = {'.jpg': 'image/jpeg', '.png': 'image/png', '.mp3': 'audio/mpeg'}
const media = {}
for (const file of files) {
  const data = await readFile(file)
  const encoded = data.toString('base64')
  total += data.length
  media['./assets/' + basename(file)] = 'data:' + types[extname(file)] + ';base64,' + encoded
}
const {outputFiles} = await build({
  entryPoints: ['web/local.js'], bundle: true, target: 'es2020', format: 'iife',
  define: {media: JSON.stringify(media)}, minify: true, write: false
})
const shell = await readFile('web/index.html', 'utf8')
await mkdir('out', {recursive: true})
const body = outputFiles[0].text.replace(/<\/script/gi, '<\\/script')
const html = shell.replace('/*LOCAL*/', () => body)
await writeFile('out/play.html', html)
console.log('out/play.html', Buffer.byteLength(html), 'bytes. Media:', total)
