// Only these authored sources may enter the local creator project.
import { lstat, mkdir, copyFile } from 'node:fs/promises'
import { join, dirname } from 'node:path'

export const sources = [
  'index.html','openplay.json','main.js','bridge.js','art.js','episode.js','layout.js','serial.js',
  'plates.js','types.js','letters.js','stage.js','performance.js','bookmark.js','pace.js',
  'paint.js','rules.js','acting.js','foley.js','score.js','scene.js','tap.js','scenes/feed.js','scenes/detail.js','series-sound.js'
]
export const provided = ['douyin-interact-bridge-sdk.js','.dy/dy.d.ts','pointer-coordinates.js']

export async function copySources(project, ref) {
  await mkdir(project)
  for (const [root, entries] of [['game',sources],[ref,provided]]) {
    for (const file of entries) {
      const dest = join(project,file)
      const src = join(root,file)
      if (!(await lstat(src)).isFile()) throw Error('Expected a regular file: '+file)
      await mkdir(dirname(dest),{recursive:true})
      await copyFile(src,dest)
    }
  }
}
