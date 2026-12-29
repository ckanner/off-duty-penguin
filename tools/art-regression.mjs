import sharp from 'sharp'
import { join } from 'node:path'
import assert from 'node:assert/strict'

// Use the approved contact sheet as the independent oracle. These rectangles
// exclude moving guides, moving seats, captions and the changing floor seam.
const regions = {
  first: [[304,575,156,180], [459,620,88,98], [360,479,290,44]],
  home: [[360,707,243,222], [362,846,275,56]],
  both: [[288,751,163,198], [454,791,104,105]],
  bag: [[433,756,123,129], [264,868,174,134]],
  second: [[269,579,132,66], [458,577,143,94]],
  sleep: [[360,684,159,87], [360,844,208,134]],
  voice: [[360,692,153,92], [366,839,225,105]]
}
const frames = ['first','crack','home','both','bag','second','sleep','voice']
const pixels = input => input.removeAlpha().toColourspace('srgb').raw().toBuffer()
export async function compare(dir) {
  const result = []
  for (const [key, areas] of Object.entries(regions)) {
    const index = frames.indexOf(key)
    const ref = await pixels(sharp('docs/artboards.png').extract({
      left:index%4*315,top:Math.floor(index/4)*683,width:315,height:683
    }))
    for (const dpr of [1,2]) {
      const candidate = await pixels(sharp(join(dir,'dpr'+dpr+'-'+key+'.png')).resize(315,683,{fit:'fill'}))
      for (const [idx,[x,y,width,height]] of areas.entries()) {
        let diff = 0, count = 0
        for (let py = Math.round((y-height/2)*683/1560);py<(y+height/2)*683/1560;++py) {
          for (let px = Math.round((x-width/2)*315/720);px<(x+width/2)*315/720;++px) {
            const j = (py*315+px)*3
            for (let ch=0;ch<3;++ch) diff += Math.abs(candidate[j+ch]-ref[j+ch])
            count += 3
          }
        }
        result.push({dpr,key,idx,delta:diff/count})
      }
    }
  }
  return result
}

// Use fixed parts of the screen, away from the lettering. The quilt must
// rise into the chin and the startled penguin must jump, then settle.
export async function verifyReactions(dir, routes) {
  for (const dpr of [1,2]) {
    for (const outcome of ['sleep','voice']) {
      const path='dpr'+dpr+'-'+outcome
      const counts=[]
      for (const file of [join(routes,path+'-reaction.png'),join(dir,path+'.png')]) {
        const rgb = await pixels(sharp(file).resize(720,1560))
        let quilt=0, face=0
        for(let y=609;y<738;y++) for(let x=295;x<422;x++) {
          const i=3*(720*y+x)
          const r=rgb[i], g=rgb[i+1], b=rgb[i+2]
          if(x>=300 && x<420 && y>=635 && r>208 && r-g>25 && r-b>73 && g>114) quilt++
          if(y<=645 && r>205 && g>172 && b>130) face++
        }
        counts.push(outcome==='sleep'?quilt:face)
      }
      const margin = outcome==='sleep'?950:70
      assert.ok(counts[0]>counts[1]+margin,path+' missing reaction '+counts)
    }
  }
}

export async function verifyArt(dir) {
  const results = await compare(dir)
  for (const {dpr,key,idx,delta} of results) {
    assert.ok(delta<21,'visual mismatch '+key+' DPR '+dpr+' area '+idx+' mean '+delta.toFixed(2))
  }
  console.log('Artboard comparisons:',results.length, 'worst mean channel delta:',
    Math.max(...results.map(item=>item.delta)).toFixed(2))
}
