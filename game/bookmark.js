import { validHistory } from './serial.js'

// An empty route explicitly clears the previous bookmark. The first two
// shots of episode 1 are short enough to replay and are never a cloud gate.
export function decodeArchive(raw) {
  if (typeof raw!=='string' || raw.length>192) return null
  try {
    const data=JSON.parse(raw)
    if (data?.version!==1 || Object.keys(data).length!==2 || !Array.isArray(data.route)) return null
    return !data.route.length || validHistory(data.route)?data.route:null
  } catch {return null}
}

const wall={
  now:()=>performance.now(),
  delay:(fn,ms)=>setTimeout(fn,ms),
  cancel:id=>clearTimeout(id)
}

// One object per player session, shared by Feed and Detail. A callback
// may never affect a destroyed session. A write never outruns a read.
// The standalone adapter has no server and can save immediately.
export function bookmark(port,offer,clock=wall) {
  const interval=port?.offline===true?0:3000
  let ready=false,reading=false,saving=false,alive=true,front=false
  let readAfter=0,writeAfter=0,timer=null
  let pending=null,stored=null,failed=false
  function stop() {
    if(timer!==null)clock.cancel(timer)
    timer=null
  }
  function later(fn,ms) {
    stop()
    timer=clock.delay(()=>{timer=null;fn()},Math.ceil(ms))
  }
  function warning(operation,result) {
    // Do not print archive bytes, SDK objects or error messages.
    console.warn(operation,typeof result?.code==='number'?result.code:-1,
      typeof result?.logid==='string'?result.logid:'')
  }
  async function flush() {
    if(!alive || !front || !ready || saving || !pending || !port) return
    if(stored===pending){ pending=null;stop();return }
    const wait=writeAfter-clock.now()
    if(wait>0){later(flush,wait);return}
    const sent=pending
    saving=true
    writeAfter=clock.now()+interval
    let result
    try { result=await port.save(sent) } catch { result=null }
    if(!alive)return
    saving=false
    if(result?.ok===true && result.code===0) {
      stored=sent
      failed=false
    } else {
      // An interrupted request might have reached the server. Do not
      // discard a subsequent revert just because it matched an older save.
      stored=null
      warning('saveArchive',result)
      if(pending===sent && failed) return
      failed=pending===sent
      writeAfter=Math.max(writeAfter,clock.now()+3000)
    }
    flush()
  }
  async function read() {
    if(!alive || !front || !port || reading || ready) return
    const wait=readAfter-clock.now()
    if(wait>0){later(read,wait);return}
    reading=true
    readAfter=clock.now()+interval
    let result
    try { result=await port.load() } catch { result=null }
    if(!alive)return
    reading=false
    if(result?.ok!==true || result.code!==0 || typeof result.exist!=='boolean') {
      warning('loadArchive',result)
      return
    }
    const route=result.exist?decodeArchive(result.archive):result.archive==null?[]:null
    if(!route){warning('Invalid archive',result);return}
    ready=true
    stored=JSON.stringify({version:1,route})
    // Keep all new choices made while the server was responding.
    if(pending===null && route.length)offer(route.slice())
    flush()
  }
  function foreground(visible) {
    if(!alive || !port)return
    front=visible
    if(!visible){stop();return}
    failed=false
    if(ready)flush()
    else read()
  }
  function record(route) {
    if(!alive || !port)return
    if(!Array.isArray(route) || (route.length && !validHistory(route)))throw Error('Invalid chapter')
    pending=JSON.stringify({version:1,route})
    failed=false
    flush()
  }
  function destroy() {
    stop()
    alive=false
    pending=null
    stored=null
  }
  return {record,foreground,destroy}
}
