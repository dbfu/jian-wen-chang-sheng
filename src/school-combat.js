import {leech,bloodBurst,soulAttack} from './blood.js'
import {groundStrike,martialShield} from './martial.js'
import {frostStats,bodyStats,phoenixStats} from './schools.js'
import {pos,point,dist,direction,onLine} from './geometry.js'
import {inDanger} from './regions.js'

const gold='#ffcb61',ice='#83deff',jade='#71ffe6'
// Procs have their own clocks. A secondary hit never re-enters the originating skill.
export function ready(w,key,seconds){
  if(w.time<w.timers[key])return false
  w.timers[key]=w.time+seconds
  return true
}
export function healthBonus(w,e){
  const low=Math.min(1,(1-w.hero.hp/w.hero.maxhp)/.6),lv=w.lv
  switch(w.school){
    case 'frost':{
      const chill=lv[13]&&e?.cold>0 ? .22 : 0
      const field=e?.type===5&&w.inFrost(e) ? frostStats.bossBonus/100 : 0
      return 1+chill+field
    }
    case 'body':return bodyStats.damageScale*(lv[13]&&w.armor>0?1+bodyStats.shieldBonus/100:1)
    case 'phoenix':{
      const power=1+(low*phoenixStats.lowHpBonus+lv[13]*phoenixStats.soulBonus)/100+
        (w.demonEnd>w.time?.25:0)+(e?.branded>w.time?.12:0)+(lv[14]&&e&&e.hp/e.maxhp<.3?.3:0)
      return phoenixStats.damageScale*power
    }
    default:return lv[13]?1+low*.35:1
  }
}
export function onImpact(w,e){
  if(w.school==='body'&&w.realmStage>=1&&dist(w.hero,e)<155+e.r&&w.armor<bodyStats.shieldLimit&&ready(w,'guard',bodyStats.guardInterval)){
    martialShield(w,bodyStats.guard)
  }
  if(w.school==='phoenix'&&w.lv[17]&&e.branded>w.time&&ready(w,'brand',1))leech(w,e,2,'噬心')
  if(w.school==='phoenix'&&w.realmStage>=2&&ready(w,'leech',phoenixStats.leechInterval))leech(w,e,2,'汲血')
}
export function onKill(w,e){
  if(w.school!=='phoenix'||w.hero.hp>=w.hero.maxhp)return
  // 凝煞 and 换血经 share a single heal, even when a whole pack dies together.
  const amount=Number(w.realmStage>=1)+w.lv[11]
  if(amount&&ready(w,'killLeech',phoenixStats.killInterval))leech(w,e,amount)
}
export function onElement(w,e){
  if(w.school!=='frost'||w.realmStage<1||!ready(w,'element',1.2))return
  if(w.lv[15])w.heal(2,'雨露')
  w.fxAt('magic',e,.43,ice,90,{kind:'resonance',floor:true})
  for(const other of w.foes)if(other.hp>0&&dist(other,e)<=90+other.r)w.hit(other,23,ice)
  w.emit('resonance')
  if(w.realmStage>=4){
    const targets=w.foes.filter(o=>o!==e&&o.hp>0&&dist(o,e)<280).slice(0,3)
    if(targets.length)w.fxAt('arc',e,.34,ice,1,{nodes:[e,...targets].map(pos)})
    else if(e.hp>0){
      w.fxAt('magic',e,.38,ice,90,{kind:'bolt'})
      targets.push(e)
    }
    for(const other of targets)w.hit(other,26,ice)
  }
  if(w.realmStage>=5)w.reduce('ult',.5)
}
export function onRecall(w,p,end,r,list){
  const h=w.hero
  if(w.school==='swords'){
    const m=w.threat
    if(m&&!m.optional&&!m.pulse&&onLine(m.core||m,p,end,r+35))m.counter=true
    if(list.length&&w.realmStage>=1)w.cutLine(end,point(end,direction(p,end),270),r,38,jade,'qi')
    if(w.realmStage>=5)w.zones.push({...pos(h),kind:'swordField',age:0,life:2,tick:0,r:140})
  }
}
export function onUltimate(w){
  const h=w.hero,id=w.school
  if(id==='body'){
    w.shield(bodyStats.ultimateShield+(w.realmStage>=3?bodyStats.extraShield:0),8)
    if(w.lv[5])groundStrike(w,h,295,65)
  }
  if(id==='phoenix'){
    w.fireUntil=w.time+3
    w.fireLotusUntil=w.time+4
    w.fireDash=true
    if(w.realmStage>=4&&w.lv[18])w.reduce('ult',2)
    w.bloodPower=healthBonus(w)
    w.heal(phoenixStats.ultimateHeal,'血焰')
    if(w.realmStage>=4)bloodBurst(w,h,235,72)
  }
  if(id==='frost')w.frostProcs={}
  if(id==='swords')w.rainCharged=!!w.lv[1]
}
export function onFinale(w,center){
  const h=w.hero
  if(w.school==='body'){
    w.clearOrbs(h,350)
    if(w.realmStage>=7)h.invincible=Math.max(h.invincible,2.45)
  }
  if(w.school==='phoenix'&&w.realmStage>=5)w.zones.push({...pos(h),kind:'bloodField',r:215,age:0,life:3,tick:0})
  if(w.school!=='swords')return
  if(w.shadows.length)w.cutLine(w.shadows.at(-1),h,41,54,gold,'pincer')
  for(const z of w.zones)if(!z.minor&&z.kind==='vortex'&&dist(z,center)<610)w.area(z,130,52,gold)
  if(w.realmStage>=7){
    const target=w.quarry||w.boss||w.closest()||point(center,0,1)
    const a=direction(center,target)
    w.cutLine(point(center,a,-1700),point(center,a,1700),100,142,gold,'wave')
  }
}
export function schoolStep(w){
  const {time:t,hero:h,school:id,realmStage}=w
  if(id==='swords'){
    if(realmStage>=3&&t>=(w.timers.spirit||0)){
      const e=w.quarry||w.nearest().sort((a,b)=>b.type-a.type)[0]
      if(e){w.timers.spirit=t+3;w.cutLine({x:h.x+54,y:h.y-55},e,12,36,jade)}
    }
    if(w.lv[4]&&t>=(w.timers.hunt||0)){
      const e=w.closest()
      if(e){w.timers.hunt=t+3;w.cutLine(w.wards[0]||h,e,15,33,gold,'hunt')}
    }
  }
  if(id==='body'&&realmStage>=4&&w.landAt&&t>=w.landAt){
    w.landAt=0;groundStrike(w,h,154,47)
  }
  if(w.formEnd>t&&ready(w,'avatar',2)){
    const e=w.quarry||w.closest()
    if(id==='body'){w.shield(4,4);groundStrike(w,h,225,68)}
    if(e&&id==='swords')w.cutLine(h,point(h,direction(h,e),680),105,73,jade,'wave')
    if(e&&id==='frost'){
      e.cold=Math.max(e.cold,2)
      w.fxAt('magic',e,.52,ice,144,{kind:'bolt',frozen:true})
      for(const other of w.foes)if(other.hp>0&&dist(other,e)<=144+other.r)w.hit(other,62,ice)
      w.emit('bolt')
    }
    if(e&&id==='phoenix')soulAttack(w,e)
  }
}

// Only the opening stroke of a chain can be countered by a school technique.
export function prepareTrial(w,m){
  if(w.school==='frost'){
    const a=direction(w.hero,{x:0,y:0})
    m.altar=m.refuge||point(w.hero,a,122)
  }
  m.hold=0
}
export function trialStep(w,m,dt){
  if(m.counter)return
  const h=w.hero
  if(w.school==='body'){
    const still=dist(h,{x:h.motion.fromX,y:h.motion.fromY})<.1
    const guarding=m.core?dist(h,m.core)<=42:inDanger(m,h)
    m.hold=still&&guarding?m.hold+dt:0
    m.counter=m.hold>=.6-1e-7
  }else if(m.altar){
    m.hold=dist(h,m.altar)<(m.altar.r||65)?m.hold+dt:0
    m.counter=m.hold>=.5-1e-7
  }
}
export function consumeCounter(w,m){
  if(!m.counter)return false
  if(w.school==='body')w.shield(10,5)
  if(w.school==='phoenix')w.heal(8,'吞雷')
  const color=w.ultSkill.color
  w.fxAt('explosion',m.altar||w.hero,.62,color,160)
  w.feedback(w.ultSkill.success,color,m.count?.54:1.2)
  return true
}
