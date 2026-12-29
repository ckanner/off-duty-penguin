import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtemp, readFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import sharp from 'sharp'
import { cuts, sheets, sounds, titles, asset } from '../game/art.js'
import { exportMedia } from '../tools/media.mjs'

test('all cuts, title rows and button labels fit the source atlases', () => {
  for (const [key, l, t, w, h] of Object.values(cuts)) {
    assert.ok(Math.min(l, t) >= 0 && Math.min(w, h) > 0)
    assert.ok(l + w <= sheets[key][0] && t + h <= sheets[key][1], key)
  }
  assert.deepEqual(sheets.words, [436 * 2, 252 * titles.length + 108 * 2])
})

test('twelve shipping assets fit the episode budget and are decodable images or mono MP3s', async t => {
  const dir = await mkdtemp(join(tmpdir(), 'media-test-'))
  t.after(() => rm(dir, {recursive: true, force: true}))
  const { files, total } = await exportMedia(dir)
  assert.equal(new Set(files).size, 12)
  assert.ok(total < 1_600_000, 'Revisit the artwork budget: ' + total)
  for (const [id, [w, h]] of Object.entries(sheets)) {
    const file = sharp(join(dir, asset(id)))
    const {width, height, format, hasAlpha} = await file.metadata()
    assert.equal(format, id === 'room' ? 'jpeg' : 'png')
    assert.equal(hasAlpha, id !== 'room')
    assert.ok(Math.abs(height - width * h / w) < .6)
    if (id === 'words') assert.equal(width, w)
    const {channels} = await file.stats()
    assert.ok(channels[0].stdev > 10)
  }
  const unique = new Set()
  for (const id of sounds) {
    const bytes = await readFile(join(dir, asset(id)))
    unique.add(bytes.toString('base64'))
    const skip = bytes.subarray(0, 3).toString() === 'ID3'
      ? 10 + bytes.subarray(6, 10).reduce((n,b) => n * 128 + b, 0) : 0
    assert.ok(bytes.length > 700 && bytes.length < 7000)
    assert.equal(bytes.readUInt16BE(skip) & 0xfffe, 0xfffa) // MPEG-1 Layer III
    assert.equal(bytes[skip + 2] & 0xfc, 0x60) // 80 kbps, 44.1 kHz
    assert.equal(bytes[skip + 3] >>> 6, 3) // mono
  }
  assert.equal(unique.size, 7)
})
