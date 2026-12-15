export const difficulties=[
  {id:'easy',name:'简单',hint:'熟悉功法，走遍十境',mobHealth:110,mobSpeed:100,health:100,damage:100,
    eliteSpeed:100,eliteShotSpeed:100,eliteCooldown:100,eliteWarning:100,bossWindup:100,scarDuration:2},
  {id:'medium',name:'中等',hint:'看准空隙，及时换位',mobHealth:220,mobSpeed:108,health:110,damage:112,
    eliteSpeed:106,eliteShotSpeed:104,eliteCooldown:92,eliteWarning:80,bossWindup:70,scarDuration:3},
  {id:'hard',name:'困难',hint:'识破变招，留好瞬步',mobHealth:330,mobSpeed:116,health:120,damage:125,
    eliteSpeed:112,eliteShotSpeed:108,eliteCooldown:84,eliteWarning:65,bossWindup:55,scarDuration:4},
  {id:'extreme',name:'极难',hint:'看准起手，提防追击',mobHealth:550,mobSpeed:124,health:130,damage:140,bossDamage:120,
    eliteSpeed:118,eliteShotSpeed:112,eliteCooldown:76,eliteWarning:50,bossWindup:50,scarDuration:5,hideBossWarnings:true}
].map((d,tier)=>({bossDamage:100,...d,tier}))

export const difficulty=id=>difficulties.find(d=>d.id===id)??difficulties[0]
export const scaleStat=(value,percent)=>Math.round(value*percent/100)
export const gateFloorWarning=.5
export const bossFollowWarning=.5
export const swallowWarning=.75
export const mobSpeedScale=1.10
export const mobDamageScale=1.452
export const bossDamageScale=1.20
export const gateDamageScale=1.05
export const swordScar={percent:20,limit:3}
export const scarTip=`被剑仙技能打掉气血会叠加剑痕，每层使后续技能伤害提高 ${swordScar.percent}%，最多 ${swordScar.limit} 层。`

export function dragonPattern(tier,turn,half){
  const scale=difficulties[tier].bossWindup/100
  return {
    count:tier?11:9,
    fires:turn===0?[]:tier>=2?[0,.9]:[0],
    delay:1.48*scale,
    second:tier===3&&half&&turn>0?1.2*scale:0,
    speed:166,period:3.15
  }
}

const changes=[
  ['龙息增至十一道。','落火会再锁定一次，第一击后继续移动。','第二团火会拦住去路，躲开第一团后转向。半血后还有第二排龙息。'],
  ['扇形冰锥增至十一枚，半血后十五枚。','十字后必有斜刺。','穿过冰锥后收步避开横刺。半血后别折返十字中心。'],
  ['俯冲两端留有余火。','开场就有三道火环。','火环从脚下向外炸开，留在内圈。半血后中环会再燃。'],
  ['剑潮更宽。','两道剑潮接连横扫，留在剑碑旁。','撞碑能打断冲撞后的横扫和半血后的残锋。'],
  ['最多留下七个脚印。','第一个脚印会再炸一次。','前方出现镜花时向侧面拐。半血后脚印隔轮从两端向中间引爆。'],
  ['每五秒换风。','羽阵缺口朝向背风处。','进入背风青圈可免风刃。半血后第二排羽阵的缺口转向相邻石柱。'],
  ['每两轮召唤增援。','增援进场时小心妖门锁链。','横移躲开追身锁链。留在火环内，或朝已封的门穿过缺口。'],
  ['吞噬范围扩大。','冲撞结束时转潮。','引玄鲲撞礁，否则沿青色缺口朝场心走。冰弹后顺潮躲横浪。'],
  ['雷球增至十二枚。','十字过后还有追雷。','追雷交替劈向原交点和你的去路。见雷光转向，见雷环收步。半血后交点还会散出雷球。'],
  ['追火和回剑会预判去路。','出剑有快慢，留意分身亮剑。',`剑路提前 ${gateFloorWarning} 秒亮起，大范围招式稍早。`]
]
export function tacticFor(index,id){
  const mode=difficulty(id)
  const moves=changes[index].slice(0,mode.tier).join('')
  return index===9?moves+'金色剑路变红就撤开。剑仙气血降至一成半时发动天门问剑，九剑期间无敌。末剑入金印，落剑后反击。'+scarTip+`连续 ${mode.scarDuration} 秒无伤清空剑痕。`:moves
}

export function defeatTip(w,source,attack){
  const id=w.region.id
  if(attack==='thunder'){
    const m=w.threat
    if(m?.cue)return '第'+(m.n+1)+'劫 · '+m.cue+'。'+(m.pulse?'余雷可用瞬步或绝技躲避。':'也可'+w.ultSkill.trial+'。')
    return '天雷 · 离开落雷范围，或用瞬步躲避。'
  }
  if(attack==='contact'){
    const name=source?.type===5?w.region.boss:w.region.monsters[source?.type-1]?.[0]||'妖兽'
    return name+'近身 · 沿妖群外侧移动，留瞬步脱身。'
  }
  if(attack==='orb'){
    if(id==='altar'&&source===w.boss)return '龙息 · 从弹道间穿过，'+(w.tier===3?'第二排到来前横移半格。':'不要沿着弹道后退。')
    if(id==='cliff'&&source===w.boss&&w.tier>=2)return '羽阵 · 找到背风处，向弹幕缺口移动。'
    return '弹幕 · 拉开距离，横移穿过两道弹幕之间的空隙。'
  }
  if(!attack)return w.region.tactic
  if(attack.tip)return attack.tip
  if(attack.returning)return '回剑 · 侧移出剑路，等剑仙收招再返回。'
  if(attack.cover)return '剑潮 · 进入未碎剑碑旁的青圈。'
  if(attack.echo)return '残影 · 绕弧线离开旧足迹，不要折返。'
  if(attack.hideWarning){
    if(attack.kind==='gap')return '吞噬 · 引玄鲲撞礁，或在它停下时朝场地中心撤离。'
    if(attack.kind==='swoop')return '冲撞 · 首领停身蓄力时，向它的侧面闪开。'
    if(attack.kind==='cross')return '十字阵 · 首领起手时斜向瞬步，离开原位。'
    if(attack.kind==='fissure')return '裂地 · 观察首领起手，向侧面移动。'
    if(attack.kind==='blast')return id==='altar'?'落火 · 吐息后离开原地，第二团火亮起时转向。':'地面爆发 · 首领蓄力时离开原位。'
  }
  if(attack.kind==='gap')return '吞噬 · 离开圆心，沿青色缺口撤出。'
  if(attack.kind==='ring')return '环击 · 向内圈靠近，或撤到外圈以外。'
  if(attack.kind==='swoop')return '冲撞 · 沿预警长条的垂直方向闪开。'
  if(attack.kind==='cross')return '十字阵 · 斜向离开两道预警线的交点。'
  if(attack.kind==='fissure')return '裂地 · 横穿预警线，从窄边撤出。'
  if(id==='altar'&&!attack.smash)return '落火 · 圆圈出现后继续移动，别在原地停留。'
  return '地面爆发 · 在亮圈合拢前走出红圈。'
}
