import sharp from 'sharp'
import { mkdir, copyFile, stat } from 'node:fs/promises'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { sheets, sounds, asset } from '../game/art.js'

export async function exportMedia(root) {
  await mkdir(join(root, 'assets'), { recursive: true })
  const files = []
  for (const [name, [w, h]] of Object.entries(sheets)) {
    const target = join(root, asset(name))
    const input = sharp(name === 'words' ? 'design/words.png' : 'design/raw/' + name + '.png')
    const { width, height } = await input.metadata()
    if (w !== width || h !== height) throw Error('Recheck sheet geometry for ' + name)
    if (name === 'room') await input.jpeg({quality: 89, chromaSubsampling: '4:4:4'}).toFile(target)
    else {
      const size = { ice: 852, characters: 1080, props: 954, words: 872 }[name]
      await input.resize({width: size}).png({
        palette: true, colours: 256, dither: name === 'words' ? 0 : .45, effort: 4
      }).toFile(target)
    }
    files.push(target)
  }
  for (const id of sounds) {
    const target = join(root, asset(id))
    await copyFile('foley/' + id + '.mp3', target)
    files.push(target)
  }
  const sizes = await Promise.all(files.map(async f => (await stat(f)).size))
  const total = sizes.reduce((a,b) => a+b, 0)
  return { files, total }
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const {total} = await exportMedia('out/media')
  console.log('Media bytes:', total)
}
