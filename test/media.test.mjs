import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtemp, readFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import sharp from 'sharp'
import { cuts, sheets, sounds, titles, replies, asset } from '../game/art.js'
import { exportMedia } from '../tools/media.mjs'

test('all cuts, title rows and button labels fit the source atlases', () => {
  for (const [key, l, t, w, h] of Object.values(cuts)) {
    assert.ok(Math.min(l, t) >= 0 && Math.min(w, h) > 0)
    assert.ok(l + w <= sheets[key][0] && t + h <= sheets[key][1], key)
  }
  assert.deepEqual(sheets.words, [436 * 2, 252 * titles.length + 108 * 2 + 96 * replies.length])
  assert.deepEqual(replies,['home','both','bag'])
})

test('five sheets, nineteen cues and one score fit the episode budget and are decodable images or mono MP3s', async t => {
  const dir = await mkdtemp(join(tmpdir(), 'media-test-'))
  t.after(() => rm(dir, {recursive: true, force: true}))
  const { files, total } = await exportMedia(dir)
  assert.equal(new Set(files).size, 25)
  const bed = await readFile(join(dir,asset('clockwork')))
  assert.deepEqual(bed, await readFile('foley/clockwork.mp3'))
  assert.ok(bed.length > 130000 && bed.length < 132000, '16.4 seconds of 64 kbps mono music')
  const at = bed.toString('ascii',0,3)==='ID3'
    ? 10 + bed.subarray(6,10).reduce((n,b) => n*128+b,0) : 0
  assert.equal(bed.readUInt16BE(at) & 0xfffe,0xfffa)
  assert.equal(bed[at+2] & 0xfc,0x50)
  assert.equal(bed[at+3] >>> 6,3)
  assert.ok(total - bed.length < 1_020_000, 'Revisit the original media budget: ' + (total-bed.length))
  let pixels=0
  for (const [id, [w, h]] of Object.entries(sheets)) {
    const file = sharp(join(dir, asset(id)))
    const {width, height, format, hasAlpha} = await file.metadata()
    pixels+=width*height
    assert.equal(width,{room:941,characters:940,ice:668,props:872,words:872}[id])
    assert.equal(format, id === 'room' ? 'jpeg' : 'png')
    assert.equal(hasAlpha, id !== 'room')
    assert.ok(Math.abs(height - width * h / w) < .6)
    if (id === 'words') {
      assert.equal(width,w)
      const glyphs = new Set()
      for (const [row,name] of replies.entries()) {
        const mask=await file.clone().extract({left:0,top:1980+row*96,width:576,height:96})
          .extractChannel('alpha').raw().toBuffer()
        assert.ok(mask.filter(v=>v>240).length>2100,name+' visible ink')
        assert.equal(mask.subarray(0,576*3).some(Boolean),false)
        assert.equal(mask.subarray(-576*3).some(Boolean),false)
        glyphs.add(mask.toString('base64'))
      }
      assert.equal(glyphs.size,3)
    }
    const {channels} = await file.stats()
    assert.ok(channels[0].stdev > 10)
  }
  assert.ok(4*pixels<=22*1024*1024,'Decoded texture estimate')
  const unique = new Set()
  for (const id of sounds) {
    const bytes = await readFile(join(dir, asset(id)))
    unique.add(bytes.toString('base64'))
    const skip = bytes.subarray(0, 3).toString() === 'ID3'
      ? 10 + bytes.subarray(6, 10).reduce((n,b) => n * 128 + b, 0) : 0
    assert.ok(bytes.length > 700 && bytes.length < (id==='breeze'?8500:id==='snore'?7200:7000))
    assert.equal(bytes.readUInt16BE(skip) & 0xfffe, 0xfffa) // MPEG-1 Layer III
    assert.equal(bytes[skip + 2] & 0xfc, 0x60) // 80 kbps, 44.1 kHz
    assert.equal(bytes[skip + 3] >>> 6, 3) // mono
  }
  assert.equal(unique.size, 19)
})
