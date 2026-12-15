import {martial,bodyDash,stepMartial} from './martial.js'
import {bloodArt,stepBlood,bloodDash,leech} from './blood.js'
import {dist,direction} from './geometry.js'
import {conjure,stepMagic,snowDash} from './arcana.js'
import {ready} from './school-combat.js'
import {phoenixStats} from './schools.js'

const blue='#83dfff'
const alive=e=>e&&e.hp>0
const targetOf=w=>alive(w.quarry)?w.quarry:w.closest()
const bonus=(w,key)=>w.kit.rewards[w[key]]?.[5]
// Only primary casts enter trigger(). Auxiliary attacks reuse damage geometry
// without casting more spells, charging a second reward, or spending health.
export function effect(w,key,e,k=1,enhanced=false){
  if(!key||w.mode!=='play')return
  if(w.school==='frost')return conjure(w,key,e,k,enhanced)
  if(w.school==='body')return martial(w,key,e,k,enhanced)
  return bloodArt(w,key,e,k,enhanced)
}
function trigger(w,i,target){
  for(const c of w.links){
    if(c.a!==i||!ready(w,c.id,2.4))continue
    const awake=w.link(c.id,target)
    // Let the initiating blow read before its partner enters the same space.
    w.after(.14,()=>effect(w,c.effect,target))
    if(awake)w.after(.36,()=>effect(w,c.master,alive(target)?target:targetOf(w)))
  }
}
export function castCard(w,i,target){
  const card=w.kit.skills[i],rank=w.lv[i],h=w.hero
  const k=rank===3?1.32:rank===2?1.12:1
  if(w.school==='body'){
    const m=h.motion
    m.moveAt=w.time
    m.move=card.effect
    m.punchFace=Math.sign(target.x-h.x)||m.face
    m.heavy=!i&&w.fistPower===2
    m.thirdKick=i===8&&rank>=2
    martial(w,card.effect,target,k,rank>=2,i?e=>trigger(w,i,e):undefined)
  }else if(w.school==='frost'){
    const m=h.motion
    m.spell=card.effect;m.spellAt=w.time
    m.aim=direction(h,target)
    m.castFace=Math.sign(target.x-h.x)||m.face
    conjure(w,card.effect,target,k,rank>=2,i?e=>trigger(w,i,e):undefined)
  }else{
    const m=h.motion
    m.move=card.effect;m.moveAt=w.time
    m.aim=direction(h,target)
    m.castFace=Math.sign(target.x-h.x)||m.face
    bloodArt(w,card.effect,target,k,rank>=2,i?e=>trigger(w,i,e):undefined)
  }
  if(rank===3)w.after(.22,()=>effect(w,card.master,targetOf(w)||target,.82))
  if(w.school==='frost'&&i){
    const n=++w.casts
    if(w.lv[18]&&n%4===0)effect(w,'meteor',target,.8)
    if(w.realmStage>=3&&(w.realmStage>=7?n%3===0:Math.random()<.2)){
      w.after(.32,()=>{
        const next=targetOf(w)
        if(next){effect(w,card.effect,next,k,rank>=2);w.feedback('法术连发',blue)}
      })
    }
  }
  if(!i)h.motion.castAt=w.time
}
export function practice(w,dt){
  const h=w.hero,t=w.time,body=w.school==='body',lv=w.lv
  if(body)stepMartial(w)
  if(w.school==='phoenix')stepBlood(w)
  if(w.school==='frost')stepMagic(w)
  if(w.guardianArts)for(const art of w.guardianArts){
    if(alive(w.boss)&&ready(w,art.timer,art.period))effect(w,art.key,w.boss)
  }
  if(w.quarry&&(!alive(w.quarry)||w.quarry.branded<=t))w.quarry=null
  if(w.school==='frost'&&lv[11]&&ready(w,'iceArmor',6))w.shield(7,5)
  if(body&&lv[15]&&w.still>=1&&ready(w,'meditate',2))w.heal(3,'吐纳')
  const e=targetOf(w)
  if(!e){h.motion.readyAt=Infinity;return}
  if(w.cooldown[0]<=.18&&h.motion.readyAt===Infinity)h.motion.readyAt=t+Math.max(.13,w.cooldown[0]-dt)
  for(const i of [0,...w.studying]){
    w.cooldown[i]-=dt
    if(w.cooldown[i]>0)continue
    if(w.school==='frost'||w.school==='phoenix'){
      if(t<w.nextMoveAt||t-h.motion.dashAt<.15)continue
      w.nextMoveAt=t+(w.school==='phoenix'?.15:.17)
    }
    if(body){
      if(t<w.nextMoveAt||t-h.motion.dashAt<.15)continue
      // Save short-range attacks for enemies inside their reach.
      const reach={3:263,6:323,8:242}[i]
      if(reach&&dist(h,e)>reach+e.r)continue
      w.nextMoveAt=t+(i===8?(lv[i]>1?.48:.3):.2)
    }
    const q=alive(e)?e:targetOf(w)
    if(!q)break
    const interval=w.kit.skills[i].period*(lv[i]>1?.85:1)
    w.cooldown[i]=interval*(w.school==='frost'?.85:body&&!i&&lv[18]&&h.hp<h.maxhp/2?.6:1)
    if(!i){
      h.motion.readyAt=Infinity
      if(h.motion.speed<.2&&Math.abs(h.x-q.x)>10)h.face=q.x<h.x?-1:1
      if(!body)w.emit(w.school==='frost'?'ice':'claw')
    }
    castCard(w,i,q)
  }
  if(w.soul&&ready(w,'soul',5))effect(w,bonus(w,'soul'),targetOf(w)||e)
}
export function mastery(w,target){
  const q=target||targetOf(w)
  if(w.school==='frost'&&w.lv[17])w.quicken('ult',1.2)
  if(w.school==='phoenix'&&w.lv[15])leech(w,q,phoenixStats.masteryHeal,'嗜血')
  if(w.dan)effect(w,bonus(w,'dan'),q)
  if(w.firstLink||ready(w,'linkPulse',2))w.feedback(w.primary.name,w.ultSkill.color)
}
export function destiny(w){
  if(w.school==='body'&&w.lv[9])for(const delay of [.22,.82,1.42])w.after(delay,()=>effect(w,'palm',targetOf(w),.7))
  if(w.school==='swords'||!w.fate)return
  const key=bonus(w,'fate')
  for(const delay of [.04,.64])w.after(delay,()=>effect(w,key,targetOf(w)))
}
export function travel(w){
  if(w.school==='frost')return snowDash(w)
  if(w.school==='body')return bodyDash(w)
  if(w.school==='phoenix')return bloodDash(w)
}
