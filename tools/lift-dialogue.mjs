// Inspect the actual offline player with Chromium's decoder. Observe native
// playback, not just play() calls. None of this ships to the mobile client.
import assert from 'node:assert/strict'
import {writeFile} from 'node:fs/promises'
import {lines} from '../lift/sound.js'

export async function dialogueCheck(browser,url,root) {
  const page=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,offline:true})
  try {
    const errors=[]
    page.on('pageerror',e=>errors.push(e.message))
    page.on('console',m=>{if (['warning','error'].includes(m.type())) errors.push(m.text().slice(0,120))})
    await page.addInitScript(names=>{
      const events=window.utterances=[]
      const native=window.Audio
      let music, assets, attempts=0
      window.mix=()=>({level:music?.volume,attempts,playing:!!music && !music.paused})
      window.Audio=class extends native {
        constructor(url) {
          super(url)
          assets??=JSON.parse(document.getElementById('stock').textContent)
          const id=names.find(key=>assets['./assets/'+key+'.mp3']===url)
          if (assets['./assets/lobby.mp3']===url) music=this
          if (!id) return
          const record=what=>events.push({id,what,at:Math.round(performance.now()),gain:music.volume,
            position:this.currentTime,duration:this.duration})
          for (const type of ['playing','ended','error']) this.addEventListener(type,()=>record(type))
        }
        play() {
          if (this===music && ++attempts===1) {
            return Promise.reject(new DOMException('Gesture required','NotAllowedError'))
          }
          return super.play()
        }
      }
    },Object.values(lines))
    await page.goto(url)
    const pick=async (x,y,shot)=>{
      await page.touchscreen.tap(x,y)
      await page.locator('canvas[data-shot="'+shot+'"][data-choose=true]').waitFor({timeout:6000})
    }
    const ended=(key,n=1)=>page.waitForFunction(([id,n])=>
      window.utterances.filter(e=>e.id===id && e.what==='ended').length>=n,
      [lines[key],n],{timeout:9500})
    const restored=()=>page.waitForFunction(()=>window.mix().level===1 && window.mix().playing,null,{timeout:4000})
    await page.locator('canvas[data-finish]').waitFor()
    assert.deepEqual(await page.evaluate(()=>window.utterances),[])
    // Fast B. Choose at the first opportunity while the announcement is playing.
    await pick(266,510,'b')
    await pick(258,593,'bb')
    await ended('bb')
    await restored()
    await pick(258,593,'b')
    await pick(132,593,'ba')
    await pick(132,593,'open')
    // Slow A. Listen to the prompt first, then carry, undo and flip.
    await page.touchscreen.tap(195,340)
    await ended('hint')
    await pick(123,510,'a')
    await ended('a')
    await pick(132,593,'aa')
    await pick(258,593,'a')
    await pick(258,593,'ab')
    await ended('ab',2)
    await restored()
    const {events,mix}=await page.evaluate(()=>({events:window.utterances,mix:window.mix()}))
    assert.equal(mix.attempts,2)
    const route=['b','bb','hint','a','ab']
    assert.deepEqual(events.map(e=>[e.id,e.what]),route.flatMap(k=>[[lines[k],'playing'],[lines[k],'ended']]))
    for(const [i,e] of events.entries()){
      if (e.what==='ended') {
        assert.ok(e.position>.45 && e.position>=e.duration-.06,'incomplete '+e.id)
        continue
      }
      assert.ok(e.gain<.5,'bed not ducked under '+e.id)
      if (i>0) assert.ok(e.at>events[i-1].at,'overlapping dialogue')
    }
    assert.deepEqual(errors,[])
    await writeFile(root+'/dialogue.json',JSON.stringify({events,mix},null,2)+'\n')
    console.log('Finished '+events.length/2+' lines in two continuous runs with music restored')
  } finally { await page.close() }
}
