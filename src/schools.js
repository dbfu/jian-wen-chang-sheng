export const ultimateDuration=2.2
// Values shared by combat, the school picker and the technique manual.
export const frostStats={bossBonus:20}
export const bodyStats={
  extraHp:25,shieldLimit:18,guard:3,guardInterval:3,ultimateShield:24,extraShield:10,
  damageScale:.855,shieldBonus:12
}
export const phoenixStats={
  damageScale:.85,lowHpBonus:25,soulBonus:20,
  killInterval:.5,leechInterval:3,ultimateHeal:20,masteryHeal:4
}

// One path per journey. Its permanent key is also the id of its only ultimate.
// Each guardian unlocks the next major realm, independently of wave count.
export const schools=[
  {
    id:'swords',school:'剑修',icon:11,name:'万剑归宗',style:'御剑 · 追击',cooldown:20,color:'#69f4d9',sky:'#063033',radius:610,damage:240,
    description:'召唤漫天剑雨持续轰击，终斩清除全场飞弹，对追魂符标记的阵内目标追加一剑。',
    verse:'剑心通明，万剑听令',form:'剑仙法相',title:'无上剑仙',
    ranks:['养剑','凝意','剑丸','剑灵','剑心','剑域','人剑合一','万剑归一','以剑问天'],
    gifts:['每轮多一剑，回剑增伤 20%','回剑命中再向前斩出剑气','首剑穿透目标，再向前贯穿','剑灵每 3 秒追击一名强敌',
      '主修引剑追加三柄落剑','回剑落点留下两秒剑域','剑仙法相每两秒横扫前方','终斩落下一柄贯穿全场的巨剑','预警时瞬步，回剑斩过雷心可破雷'],
    affinity:{1:'首轮剑雨降下三柄雷剑',4:'每圈多一剑，定时飞出追敌',5:'巨剑在阵内主涡追加重击',6:'终斩沿分身与本体连线贯穿',7:'终斩追剑可累计符爆'},
    trial:'瞬步后让回剑穿过雷心',success:'一剑破雷'
  },
  {
    id:'frost',school:'法修',icon:12,name:'冰封千里',style:'元素 · 控场',cooldown:18,color:'#89ceff',sky:'#0a2153',radius:510,damage:220,
    description:`展开冰阵 5 秒，冻结群妖，减速首领。对阵内首领增伤 ${frostStats.bossBonus}%，天雷与火莲可触发碎冰。`,
    verse:'天地为炉，万法随心',form:'天尊法相',title:'九天道尊',
    ranks:['炼气','筑基','金丹','元婴','化神','炼虚','天人合一','大乘','九霄渡劫'],
    gifts:['自动施法冷却缩短 15%','雷、冰、火命中触发元素爆裂','天雷、火莲与漩涡范围扩大 20%','两成几率再施放一次元素功法',
      '元素爆裂传导至附近三敌，目标落单时再击一次','元素爆裂使绝技冷却减半秒','天尊法相每两秒降下霜雷','每三次元素施法必定连发一次','预警时在蓝阵中停留半秒可导雷'],
    affinity:{1:'天雷劈中冰阵寒敌可碎冰',2:'冰阵寒敌踩莲迸四刃，配寒月轮迸八刃',3:'冰阵中首次斩中寒敌延迟再斩',4:'飞冰附加寒霜',8:'冰阵内雪径延长至三秒'},
    trial:'进入蓝阵停留半秒引雷',success:'阵引天雷'
  },
  {
    id:'body',school:'体修',icon:23,name:'不灭金身',style:'护盾 · 反震',cooldown:21,color:'#ffd16b',sky:'#56300c',radius:350,damage:195,
    description:`额外获得 ${bodyStats.ultimateShield} 点护盾，持续 8 秒。随身震地三次，终击清除周围飞弹。`,
    verse:'血气如龙，金刚不坏',form:'金刚法相',title:'不灭武神',
    ranks:['淬体','锻骨','金身','神力','金刚','不坏','不灭金身','肉身成圣','肉身渡劫'],
    gifts:[`气血上限加 ${bodyStats.extraHp}，减伤 10%`,`近身命中每 ${bodyStats.guardInterval} 秒补 ${bodyStats.guard} 点盾，与功法共用 ${bodyStats.shieldLimit} 点上限`,'承受攻击时反震周围敌人',`绝技护盾加 ${bodyStats.extraShield}，盾破再震一次`,
      '瞬步落脚震地伤敌','每波首次濒死保留 1 点血并护体','金刚法相每两秒震地并补盾','金身终击后再获两秒无敌','在守印内站定 0.6 秒，接雷得盾'],
    affinity:{1:'伏虎掌击中强敌补盾',4:'护盾越厚，反击越强',5:'施放金身额外震地',9:'金身期间巨掌连拍',10:'镇山桩震地时生盾'},
    trial:'走入守印站定 0.6 秒接雷',success:'金身撼雷'
  },
  {
    id:'phoenix',school:'魔修',icon:13,name:'血焰焚天',style:'残血 · 汲取',cooldown:22,color:'#ff7979',sky:'#50091b',radius:360,damage:120,
    description:`立即回复 ${phoenixStats.ultimateHeal} 点气血，释放血焰持续灼烧周围敌人，3 秒内首次瞬步留下火海。`,
    verse:'魔念不灭，神魂不朽',form:'魔神法相',title:'万古魔尊',
    ranks:['引煞','凝煞','魔丹','魔婴','魔魂','魔域','天魔真身','万魔归宗','逆天夺命'],
    shortGift:`残血增伤，最高 ${phoenixStats.lowHpBonus}%`,
    gifts:[`气血越低伤害越高，最高加 ${phoenixStats.lowHpBonus}%`,`斩妖回复 1 点气血，间隔 ${phoenixStats.killInterval} 秒`,`命中吸取 2 点血，间隔 ${phoenixStats.leechInterval} 秒`,'瞬步起点留下血影追击',
      '开绝技先献祭一成气血，引爆血焰','血焰终击留下三秒魔域','魔神法相每两秒噬血追敌','每波首次濒死魔化，回三成血','落雷前半秒在雷区瞬步，吞雷回血'],
    affinity:{2:'血焰令主莲额外绽放火浪',4:'幽轮扫中近敌可汲血',6:'带火瞬步引爆起点分身',7:'带火瞬步穿过咒印追加追击',8:'血焰中火径延长一秒'},
    trial:'余下半秒时在雷区瞬步吞雷',success:'吞雷化血'
  }
]
export const schoolById=id=>schools.find(s=>s.id===id)
export const phases=['初期','中期','后期','圆满']
export const rankAt=stage=>1+Math.min(8,stage)*phases.length
export const stageAt=level=>Math.min(8,Math.floor((level-1)/phases.length))
export const boonLevels={dan:rankAt(2),soul:rankAt(3),fate:rankAt(7)}
export const realms=['炼气','筑基','金丹','元婴','化神','炼虚','合体','大乘','渡劫']
export function rankTitle(id,stage){
  const s=schoolById(id)
  if(stage>=10)return s?.title||'飞升'
  if(stage===9)return s?s.ranks[8]+'圆满':'渡劫圆满'
  return (s?.ranks||realms)[stage]
}
export function realmName(level,id){
  const stage=stageAt(level)
  return rankTitle(id,stage)+(stage===8?'':' · '+phases[level-rankAt(stage)])
}
export const currentRealm=w=>w.run?.index===9?rankTitle(w.run.skill,9):realmName(w.level,w.ultSkill.id)
