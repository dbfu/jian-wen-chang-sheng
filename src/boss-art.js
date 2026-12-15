import {decodeBitmap} from './assets.js'
import {releaseCanvas} from './brush.js'
import {releaseFlashes} from './actors.js'

// Keep the compact animated sheets in the base pack for the scroll and
// slow connections. Only the active realm owns large textures.
export function baseAssets(manifest){
  return Object.fromEntries(Object.entries(manifest).filter(([,url])=>!url.includes('/art/hd/')))
}

export function bossArt(manifest,rigs,load=decodeBitmap){
  let active
  function clear(){
    if(!active)return
    const {rig,controller}=active
    controller.abort()
    rig.portrait?.close?.()
    for(const page of rig.pages)page?.close?.()
    if(rig.hdParts){
      releaseFlashes(rig.hdParts)
      for(const part of Object.values(rig.hdParts))releaseCanvas(part.base)
    }
    delete rig.hdParts
    delete rig.portrait
    delete rig.pages
    if(rig.sheet){
      releaseCanvas(rig.light?.canvas)
      delete rig.light
    }
    active=null
  }
  function request(key,save){
    const entry=active,url=manifest[entry.id+'-'+key]
    if(!url||entry.loads.has(key))return entry.loads.get(key)
    const promise=load(url,entry.controller.signal).then(image=>{
      // Decoding can finish even after the user switched tabs and aborted fetch.
      if(active===entry)save(image)
      else image.close?.()
    }).catch(()=>{
      // Retain the fallback animation. Allow retries on a later visit or wave.
      entry.loads.delete(key)
    })
    entry.loads.set(key,promise)
    return promise
  }
  function select(region,{portrait=true,battle=false}={}){
    if(active?.id!==region.id){
      clear()
      const rig=rigs[region.art+5]
      rig.pages=[]
      active={id:region.id,rig,controller:new AbortController(),loads:new Map()}
    }
    const {rig}=active,tasks=[]
    if(portrait||battle&&rig.fromPortrait){
      const ready=request('portrait',image=>{rig.portrait=image})
      // Reuse the illustration for articulated wings and fins, even when a
      // saved game resumes directly in battle without a title card.
      if(ready&&battle&&rig.fromPortrait){
        const entry=active
        tasks.push(ready.then(()=>{
          if(entry!==active||!rig.portrait||rig.hdParts)return
          try{
            rig.hdParts=rig.fromPortrait(rig.portrait)
          }catch{
            // Canvas allocation can fail on memory-constrained devices.
            // The base rig remains available for the full animation.
          }
        }))
      }else tasks.push(ready)
    }
    if(battle&&rig.sheet){
      // Each 4 × 5 page fits within mobile texture limits.
      const count=region.id==='gate'?3:1
      for(let n=0;n<count;n++)tasks.push(request('poses-'+n,image=>{rig.pages[n]=image}))
    }
    return Promise.all(tasks)
  }
  return {select,clear}
}
