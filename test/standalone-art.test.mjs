import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { createHash } from 'node:crypto'
import sharp from 'sharp'
import { approvedProps, propsEdition } from '../tools/standalone-art.mjs'

const hash = bytes => createHash('sha256').update(bytes).digest('hex')

test('standalone props have the screened dimensions and match their stored fingerprint', async () => {
  const png = await readFile('design/exports/props.png')
  assert.equal(hash(png), propsEdition.exported)
  const { width, height, hasAlpha } = await sharp(png).metadata()
  assert.deepEqual([width,height,hasAlpha],[872,872,true])
})

test('the scored edition actually selects the reviewed prop image on a clean checkout',async()=>{
  const props=await approvedProps()
  assert.ok(props, 'Recheck the image recipe when the media exporter changes')
  assert.deepEqual(props,await readFile('design/exports/props.png'))
})

test('standalone art cannot conceal a revised source, recipe or damaged release file', async () => {
  const source = Buffer.from('artwork'), png = Buffer.from('exported')
  const edition = {source:hash(source), recipe:hash('settings\n'), exported:hash(png)}
  const input = {
    'design/raw/props.png':source,
    'tools/media.mjs':'settings\r\n',
    'design/exports/props.png':png
  }
  const load = overrides => approvedProps(async key => ({...input,...overrides})[key],edition)
  assert.deepEqual(await load({}),png)
  assert.equal(await load({'design/raw/props.png':Buffer.from('new art')}),null)
  assert.equal(await load({'tools/media.mjs':'new settings'}),null)
  await assert.rejects(load({'design/exports/props.png':Buffer.from('changed')}),/approved props image/)
})
