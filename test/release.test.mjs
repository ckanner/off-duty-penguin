import test from 'node:test'
import assert from 'node:assert/strict'
import sharp from 'sharp'
import { readFile, stat } from 'node:fs/promises'

test('cover originals have the supply ratio and the crop sheet stays separate', async () => {
  const originals = ['cover','cover-b','clean']
  for (const id of originals) {
    const file = 'release/'+id+'.jpg'
    const info = await sharp(file).metadata()
    assert.deepEqual([info.format,info.width,info.height],['jpeg',1080,1920])
    assert.ok((await stat(file)).size < 10_000_000)
    assert.equal(info.exif, undefined)
    for (const top of [120,240,360]) {
      const tile = await sharp(file).extract({left:0,top,width:1080,height:1440}).resize(90,120).raw().toBuffer()
      assert.ok(tile.some(v=>v>215) && tile.some(v=>v<40))
    }
  }
  const proof = await sharp('release/crop-study.jpg').metadata()
  assert.deepEqual([proof.width,proof.height],[752,664])
})

test('public observation sheets stay templates and contain no measured values or identities', async () => {
  for (const [id,n,known] of [['device-check',20,2],['season-device',27,2],['season-first',5,1],['load-audio',9,2],['first-five',5,1],['observations',5,1],['attribution',6,1],['cover-first',6,1]]) {
    const csv = (await readFile('release/'+id+'.csv','utf8')).trimEnd().split('\n').map(s=>s.split(','))
    assert.equal(csv.length,n+1)
    if(id==='season-device'||id==='load-audio'){
      const tasks=system=>csv.filter(r=>r[0]===system).map(r=>r[1])
      const baseline=tasks('Android')
      assert.equal(new Set(baseline).size,n/3)
      for(const system of ['iOS','HarmonyOS'])assert.deepEqual(tasks(system),baseline)
    }
    for (const row of csv.slice(1)) {
      assert.equal(row.length,csv[0].length)
      assert.ok(row.slice(0,known).every(Boolean))
      assert.ok(row.slice(known).every(cell=>cell===''))
    }
  }
})
