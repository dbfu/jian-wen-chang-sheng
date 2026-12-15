import {decodeBitmap} from './assets.js'
import {regions} from './regions.js'

// The battle, arrival and breakthrough scenes all read the same maps array.
// Keep its preloaded image available until an upgrade has fully decoded.
export function mapArt(manifest,maps,load=decodeBitmap,compactMaps=false){
  let active
  function clear(){
    if(!active)return
    const {index,base,controller,image}=active
    active=null
    controller.abort()
    maps[index]=base
    image?.close?.()
  }
  async function upgrade(entry,urls){
    for(const url of urls){
      if(active!==entry)break
      let image
      try{
        image=await load(url,entry.controller.signal)
      }catch{
        continue
      }
      if(active!==entry){
        image.close?.()
        return false
      }
      entry.image=image
      maps[entry.index]=image
      return true
    }
    if(active===entry)active=null
    return false
  }
  function select(index,device=globalThis.navigator){
    if(active?.index===index)return active.ready
    clear()
    // 4096² RGBA takes 64 MiB. On lower-memory devices use the 16 MiB tier.
    const compact=compactMaps||device?.deviceMemory<=4||device?.connection?.saveData
    const tiers=compact?['2k']:['4k','2k']
    const urls=tiers.map(tier=>manifest[regions[index].id+'-map-'+tier]).filter(Boolean)
    if(!urls.length)return Promise.resolve(false)
    const entry=active={index,base:maps[index],controller:new AbortController()}
    entry.ready=upgrade(entry,urls)
    return entry.ready
  }
  return {select,clear}
}
