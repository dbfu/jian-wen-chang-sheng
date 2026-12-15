// A WebView may drop a pending animation callback when its surface changes.
// Keep one owner for the next frame, including during map transitions.
export function startFrameLoop(draw,onError,host=window){
  let pending,last=host.performance.now(),generation=0
  function schedule(){
    const ticket=++generation
    pending=host.requestAnimationFrame(now=>{
      if(ticket!==generation)return
      last=host.performance.now()
      try{
        if(!host.document.hidden)draw(now)
      }catch(error){
        onError(error)
      }finally{
        if(ticket===generation)schedule()
      }
    })
  }
  function wake(){
    if(host.document.hidden)return
    host.cancelAnimationFrame(pending)
    last=host.performance.now()
    schedule()
  }
  schedule()
  const timer=host.setInterval(()=>{
    if(host.performance.now()-last>1000)wake()
  },500)
  host.document.addEventListener('visibilitychange',wake)
  host.addEventListener('pageshow',wake)
  return ()=>{
    generation++
    host.cancelAnimationFrame(pending)
    host.clearInterval(timer)
    host.document.removeEventListener('visibilitychange',wake)
    host.removeEventListener('pageshow',wake)
  }
}
