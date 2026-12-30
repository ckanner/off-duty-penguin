import { createHash } from 'node:crypto'
import { readFile } from 'node:fs/promises'
import assert from 'node:assert/strict'

const hash = bytes => createHash('sha256').update(bytes).digest('hex')
export const propsEdition = Object.freeze({
  source: 'f7b42c17d74ca4bec6ea207c57c11fd7f9fa461dc659a0a286d38c16e55f47a7',
  recipe: 'f8a741e487deb37a9a26dcdd417510adb5b472de7c78f352934b62f74694543d',
  exported: '49849e3d55cfc1103a738ecff26ea11a8b48d8d10975266ef963f681f238f0c5'
})

// The palette chosen for the orange upholstery differs across encoders.
// Only reuse the screened standalone art for this source and recipe. New
// artwork or export instructions must flow through to the player immediately.
export async function approvedProps(read = readFile, edition = propsEdition) {
  const raw = await read('design/raw/props.png')
  const recipe = await read('tools/media.mjs', 'utf8')
  if (hash(raw) !== edition.source || hash(recipe.replaceAll('\r\n', '\n')) !== edition.recipe) {
    return null
  }
  const png = await read('design/exports/props.png')
  assert.equal(hash(png), edition.exported, 'The approved props image differs from the reviewed copy')
  return png
}
