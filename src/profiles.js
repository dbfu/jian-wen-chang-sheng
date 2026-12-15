import {newBook,restoreBook,saveKey,completed,legacyLevel} from './campaign.js'
import {difficulties} from './difficulty.js'
import {schoolById} from './schools.js'

export const slotKey=id=>'wdqm-journey-'+id
const read=(storage,key)=>{
  try{return JSON.parse(storage?.getItem(key))}catch{return null}
}
function readSlot(storage,id){
  // Legacy keys remain intact, including after a restart on Easy.
  const saved=read(storage,slotKey(id)),legacy=!saved&&id==='easy'
  const data=legacy?read(storage,saveKey):saved?.book
  const stats=legacy?read(storage,'wdqm-records'):saved?.records
  const records={recent:[],runs:0,wins:0,best:0,stamps:[],...stats}
  if(data?.version!==2){
    for(const entry of records.recent){
      if(Number.isInteger(entry.level))entry.level=legacyLevel(entry.level)
    }
  }
  records.cleared??=records.wins?['altar']:[]
  const book=restoreBook(data,records,id)
  if(legacy){
    for(const entry of records.recent){
      if(entry.won&&entry.region==='gate')awardStamp(records,entry.school)
    }
  }
  if(completed(book)===10)awardStamp(records,book.school)
  return {book,records,revision:saved?.revision||0}
}
function awardStamp(records,id){
  if(schoolById(id)&&!records.stamps.includes(id))records.stamps.push(id)
}

export function loadSlots(storage){
  return Object.fromEntries(difficulties.map(({id})=>[id,readSlot(storage,id)]))
}
export function refreshSlot(storage,slots,id){
  if((read(storage,slotKey(id))?.revision||0)<=slots[id].revision)return false
  slots[id]=readSlot(storage,id)
  return true
}
export function saveSlot(storage,slot){
  const key=slotKey(slot.book.difficulty)
  if((read(storage,key)?.revision||0)>slot.revision)return false
  const revision=slot.revision+1
  storage.setItem(key,JSON.stringify({...slot,revision}))
  slot.revision=revision
  return true
}
export function restartSlot(slot){
  const {difficulty,bests}=slot.book
  slot.book={...newBook({},difficulty),bests}
}
export function recordOutcome(slot,result,mainClear){
  const rec=slot.records
  rec.recent.unshift(result)
  rec.recent.length=Math.min(5,rec.recent.length)
  rec.runs++
  rec.best=Math.max(result.kills,rec.best)
  if(!result.won)return
  rec.wins++
  if(!rec.cleared.includes(result.region))rec.cleared.push(result.region)
  if(mainClear&&result.region==='gate')awardStamp(rec,result.school)
}
export const highestStamp=(slots,school)=>difficulties.findLast(d=>slots[d.id].records.stamps.includes(school))?.name
