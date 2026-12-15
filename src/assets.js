const fonts={'ma-shan-zheng':'Brush','noto-serif-sc':'Song'}
// Only the cut-out parts of these sheets are used after prepareArt.
const sourceSheets=new Set(['spirits','legions','sovereigns','guardians',
  'hero-frost','hero-body','hero-phoenix','martial-arts'])
// Optional battle textures can be released as soon as the player leaves.
export async function decodeBitmap(url,signal){
  const response=await fetch(url,{signal,cache:'force-cache'})
  if(!response.ok)throw new Error(url+' ('+response.status+')')
  const blob=await response.blob()
  if(typeof createImageBitmap==='function')return createImageBitmap(blob)
  const image=new Image()
  image.src=URL.createObjectURL(blob)
  try{
    await image.decode()
    return image
  }finally{
    URL.revokeObjectURL(image.src)
  }
}

const aboveFold=name=>name==='heaven-sky'||name==='home-title'

async function readAsset(name,url,retry){
  // Each URL is content-versioned. The HTTP cache works even over plain LAN HTTP.
  const controller=new AbortController()
  // Several new players can share the same limited server uplink.
  const timer=setTimeout(()=>controller.abort(),120_000)
  try{
    const priority=aboveFold(name)?'high':'auto'
    const response=await fetch(url,{cache:retry?'reload':'force-cache',signal:controller.signal,priority})
    if(!response.ok)throw new Error(url+' ('+response.status+')')
    if(url.includes('.woff?')){
      const face=new FontFace(fonts[name]||name,await response.arrayBuffer())
      document.fonts.add(await face.load())
      return face
    }
    // Keep the same decoded image and local URL for Canvas, CSS and the menu.
    const image=new Image()
    image.src=URL.createObjectURL(await response.blob())
    try{
      await image.decode().catch(async error=>{
        // Large batches can exhaust the browser's decode queue even after
        // the file has loaded. Retry that blob once, without downloading it.
        if(!image.complete||!image.naturalWidth)throw error
        await new Promise(requestAnimationFrame)
        await image.decode()
      })
    }catch(error){
      URL.revokeObjectURL(image.src)
      throw error
    }
    if(sourceSheets.has(name))URL.revokeObjectURL(image.src)
    else document.documentElement.style.setProperty('--art-'+name,'url("'+image.src+'")')
    if(name==='heaven-sky')document.querySelector('#loading')?.classList.add('sky-ready')
    if(name==='seal')document.querySelector('link[rel=icon]').href=image.src
    return image
  }finally{
    clearTimeout(timer)
  }
}

export function createPreloader(manifest,load=readAsset){
  const files=Object.entries(manifest).sort(([a],[b])=>aboveFold(b)-aboveFold(a))
  const assets=new Map()
  let retry=false
  return async progress=>{
    const pending=files.filter(([name])=>!assets.has(name))
    progress(assets.size/files.length)
    // Start each timeout when a download slot opens. On slow connections the
    // browser's HTTP queue alone can take longer than the per-file timeout.
    const queue=pending.values()
    const failures=[]
    async function worker(){
      for(const [name,url] of queue){
        try{
          assets.set(name,await load(name,url,retry))
          progress(assets.size/files.length)
        }catch(error){
          failures.push(error)
        }
      }
    }
    await Promise.all(Array.from({length:Math.min(4,pending.length)},worker))
    if(failures.length){
      retry=true
      throw failures[0]
    }
    return Object.fromEntries(assets)
  }
}
