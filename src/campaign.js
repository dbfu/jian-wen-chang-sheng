import {regions,waves} from './regions.js'
import {picks,ultimates} from './catalog.js'
import {rankTitle,stageAt,rankAt,boonLevels} from './schools.js'
import {Cultivation} from './cultivation.js'
import {difficulty} from './difficulty.js'

export const saveKey='wdqm-campaign-v1'
export {rankAt}
// Old records have three phases per realm. Preserve their original titles.
export const legacyLevel=level=>rankAt(Math.floor((level-1)/3))+(level-1)%3
export const freshBuild=(school=null)=>({school,cards:[],main:null,dan:null,soul:null,fate:null})
export const completed=b=>{
  const missing=regions.findIndex(r=>!b.cleared.includes(r.id))
  return missing<0?regions.length:missing
}
export const unlocked=(b,i)=>i>=0&&i<regions.length&&(i===completed(b)||b.cleared.includes(regions[i].id))
export const bossLeg=r=>r.leg===waves[r.index]
export const place=r=>bossLeg(r)?regions[r.index].boss:r.index===8?'九重天劫':'第 '+(r.leg+1)+' 波'
export function newBook(records={},mode='easy'){
  const cleared=records.cleared??(records.wins?['altar']:[])
  return {version:2,difficulty:difficulty(mode).id,school:null,cleared:regions.filter(r=>cleared.includes(r.id)).map(r=>r.id),
    build:freshBuild(),checkpoint:null,bolts:0,total:0,bests:{},ending:null}
}
export function restoreBook(data,records,mode=difficulty(data?.difficulty).id){
  if(!data||![1,2].includes(data.version)||!Array.isArray(data.cleared)||!Array.isArray(data.build?.cards))return newBook(records,mode)
  const b={...newBook(),...data,version:2,difficulty:mode}
  const r=b.checkpoint
  if(r&&(!regions[r.index]||r.index!==completed(b)||!Number.isInteger(r.leg)||r.leg<0||r.leg>waves[r.index]||
    !ultimates.some(u=>u.id===r.skill)||!Array.isArray(r.build?.cards)))b.checkpoint=null
  if(!ultimates.some(u=>u.id===b.school))b.school=b.checkpoint?.skill??null
  b.build.school=b.school
  if(b.checkpoint){
    b.checkpoint={...r,skill:b.school,difficulty:mode}
    if(data.version===1){
      // A saved guardian fight has already completed every normal wave.
      b.checkpoint.level=bossLeg(r)&&r.index<8?rankAt(r.index+1)-1:legacyLevel(r.level)
      b.checkpoint.xp=0
    }
  }
  return b
}
export function hydrate(c,build){
  c.school=c.school||build.school||'swords'
  const {skills,combos}=c.kit
  c.lv=skills.map((_,i)=>Number(i===0))
  c.order=[]
  for(const i of build.cards){
    if(!c.lv[i])c.order.push(i)
    c.lv[i]++
  }
  c.choicesMade=build.cards.length
  c.cards=[...build.cards]
  c.links=combos.filter(k=>c.lv[k.a]&&c.lv[k.b])
  c.main=c.linked(build.main)?build.main:c.links[0]?.id
  for(const k of ['dan','soul','fate'])c[k]=build[k]
  return c
}
export const buildState=b=>hydrate(new Cultivation(),b)
export const snapshot=w=>({school:w.school,cards:[...w.cards],main:w.main,dan:w.dan,soul:w.soul,fate:w.fate})
// Missing rewards are derived from the cleared prefix, including migrated saves.
// Claiming twice can never allocate more slots.
export function nextReward(b,n){
  const level=rankAt(n)
  const due=picks.filter(v=>v<=level).length
  const c=buildState(b)
  const {skills,partners,boons,pure}=c.kit
  if(b.cards.length<due){
    const list=b.cards.length===1?partners(b.cards[0]):skills.map((s,i)=>i)
    return {key:'cards',title:'修习功法 · '+(b.cards.length+1)+' / '+due,
      options:list.filter(i=>c.legal(i)&&(b.cards.length||i>0&&i<=10))
        .map(i=>[i,skills[i].name,skills[i].icon,skills[i].text[c.lv[i]]])}
  }
  for(const [key,lv] of Object.entries(boonLevels)){
    if(level>=lv&&!b[key])return {key,title:rankTitle(c.school,stageAt(lv))+' · 择一强化',options:boons[lv].map(v=>v[0]==='both'&&c.links.length<2?pure:v)}
  }
  return null
}
export function claim(b,n,id){
  const r=nextReward(b,n)
  const option=r?.options.find(o=>String(o[0])===String(id))
  if(!option)return false
  if(r.key==='cards'){
    b.cards.push(option[0])
    b.main=buildState(b).main
  }else b[r.key]=option[0]
  return true
}
export function startRun(b,index,skill){
  skill=b.school??skill
  const n=completed(b)
  if(!unlocked(b,index)||nextReward(b.build,n)||!ultimates.some(o=>o.id===skill))return null
  b.school=skill
  b.build.school=skill
  return {index,leg:0,skill,difficulty:b.difficulty,replay:index!==n,level:rankAt(n),xp:0,build:structuredClone(b.build),
    kills:0,seconds:0,rerolls:3,bolts:b.bolts,fortune:null,seal:0}
}
export function nextLeg(w){
  const r=w.run
  return {...r,leg:r.leg+1,kills:w.kills,seconds:Math.round(r.seconds+w.time),level:w.level,
    hp:w.hero.hp,ult:w.hero.ult,ultExtra:w.hero.ultExtra,
    rerolls:w.rerolls,build:snapshot(w),seal:w.seal,
    bolts:Math.max(r.bolts,w.trial?.saved||0),xp:w.xp,shield:w.waveShield}
}
export function clearMap(b,w){
  const {index,replay,seconds,bolts}=w.run
  if(w.mode!=='won'||!bossLeg(w.run)||b.difficulty!==w.run.difficulty)return false
  const id=regions[index].id,time=seconds+w.time
  b.bests[id]=Math.min(b.bests[id]??Infinity,time)
  if(replay||index!==completed(b))return false
  b.cleared.push(id)
  b.build=snapshot(w)
  b.total+=time
  b.checkpoint=null
  if(index===8)b.bolts=bolts
  if(index===9)b.ending={time:b.total,build:structuredClone(b.build)}
  return true
}
