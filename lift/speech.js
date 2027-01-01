// Short prerecorded lines on the scene clock. The animation and the buttons
// never wait for speech. Only a line can wait for the preceding one.
export function speech(prime,duck) {
  const waiting=[]
  let talking=null, gap=0

  function finish(take,cut) {
    if (!take || talking!==take) return
    talking=null
    const {clip}=take
    clip.onended=clip.onerror=null
    if (cut) {
      try { clip.pause() } catch (error) { console.warn('Voice pause',error) }
    }
    gap=120
  }
  function discard() { waiting.length=0 }
  function cancel() {
    discard()
    finish(talking,true)
    gap=0
  }
  function cue(id,delay) {
    const clip=prime(id)
    if (clip) waiting.push({clip,delay})
  }
  function step(ms) {
    // A stalled decoder must not hold the music down or prevent a response.
    if (talking && (talking.left-=ms)<=0) finish(talking,true)
    gap=Math.max(0,gap-ms)
    for (const line of waiting) line.delay-=ms
    if (talking || gap || !waiting.length || waiting[0].delay>0) return
    const {clip}=waiting.shift()
    const take={clip,left:4000}
    talking=take
    clip.onended=()=>finish(take,false)
    clip.onerror=()=>finish(take,true)
    try {
      if (clip.currentTime>0) clip.currentTime=0
      duck()
      const result=clip.play()
      result?.catch?.(()=>finish(take,true))
    } catch { finish(take,true) }
  }
  return { cue, cancel, discard, step, busy:()=>!!(talking||waiting.length), speaking:()=>!!talking }
}
