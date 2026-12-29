import {test} from 'node:test'
import assert from 'node:assert/strict'
import {mkdtemp,rm,stat} from 'node:fs/promises'
import {join,basename} from 'node:path'
import {tmpdir} from 'node:os'
import sharp from 'sharp'
import {exportPlates,screened} from '../tools/plates.mjs'
import {seriesSheets,scenery,seriesCuts} from '../game/plates.js'
import {titlesheets,titlesigns} from '../game/types.js'
import {sheets,cuts} from '../game/art.js'
import {cards,clocks,resume,plates,left,right,mailText} from '../design/season/lines.mjs'

test('the five cold assets stay separate from the seven screened plates',async()=>{
  assert.equal(Object.keys(sheets).length,5)
  const root=await mkdtemp(join(tmpdir(),'screening-'))
  try {
    const {files,total}=await exportPlates(root)
    assert.equal(files.length,7)
    assert.ok(total<1000000,String(total))
    const lettering=files.filter(f=>['premiere.png','tickets.png'].includes(basename(f)))
    assert.equal(lettering.length,2)
    const sizes=await Promise.all(lettering.map(file=>stat(file)))
    assert.ok(sizes[0].size+sizes[1].size<400000,'Check the palette and antialiasing of the type')
    for (const [key,[w,h]] of Object.entries(seriesSheets)){
      assert.ok(!sheets[key])
      const file=join(root,scenery(key))
      assert.ok(files.includes(file))
      const info=await sharp(file).metadata()
      assert.equal(info.hasAlpha,!['office','roof'].includes(key),key)
      assert.ok(Math.abs(info.width*h/w-info.height)<.51,key)
      if(titlesheets[key])assert.deepEqual([info.width,info.height],[w,h])
    }
    await assert.rejects(screened(files[0],'00'.repeat(32)),/Review updated/)
  } finally {await rm(root,{recursive:true,force:true})}
})

test('faces, paws and props retain a transparent surround and source cuts',async()=>{
  const atlas={}
  for(const id of ['friday','desk','bai']){
    atlas[id]=await sharp('design/season/plates/'+basename(scenery(id))).extractChannel('alpha')
      .raw().toBuffer({resolveWithObject:true})
  }
  assert.equal(Object.keys(seriesCuts).length,12)
  for(const [label,[id,x,y,w,h]] of Object.entries(seriesCuts)){
    assert.ok(!cuts[label])
    assert.ok(x>0&&y>0&&x+w<=1254&&y+h<=1254)
    const {data,info:{width}}=atlas[id],d=width/1254
    let pixels=0,edge=0
    const a=Math.ceil(x*d), b=Math.ceil(y*d), r=Math.floor((x+w)*d), t=Math.floor((y+h)*d)
    for(let i=a;i<r;i++)for(let j=b;j<t;j++)if(data[i+j*width]>80){
      pixels++
      if(i===a||j===b||i===r-1||j===t-1)edge++
    }
    assert.ok(pixels>(r-a)*(t-b)*.25,label)
    assert.equal(edge,0,label+' edge')
  }
})

test('every sign and heading has a distinct visible, padded rectangle',async()=>{
  const keys=[...Object.keys(cards),...left,...right,...plates,...clocks,...resume,...mailText]
  assert.deepEqual(Object.keys(titlesigns).sort(),keys.sort())
  assert.equal(Object.keys(cards).length,27)
  for(const [id,[w,h]] of Object.entries(titlesheets)){
    const alpha=await sharp('design/season/plates/'+basename(scenery(id))).extractChannel('alpha').raw().toBuffer()
    const taken=new Uint8Array(w*h)
    for(const [key,[sheet,x,y,cw,ch]] of Object.entries(titlesigns)){
      if(id!==sheet)continue
      assert.ok(x>=0&&y>=0&&x+cw<=w&&y+ch<=h,key)
      let marked=0,padded=true
      for(let j=y;j<y+ch;j++)for(let i=x;i<x+cw;i++) {
        const index=i+j*w
        if(taken[index]++)assert.fail('overlap '+key)
        if(alpha[index]>96){
          marked++
          if(j===y||i===x||j===y+ch-1||i===x+cw-1)padded=false
        }
      }
      assert.ok(marked>cw*ch*.055,key)
      assert.ok(padded,key)
    }
  }
})
