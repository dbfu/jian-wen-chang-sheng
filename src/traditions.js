import {skills,combos,boons,pure,fallback} from './catalog.js'
import {schoolById,boonLevels,bodyStats,phoenixStats} from './schools.js'

// Entries are ordered within a school. The form of an attack, its cooldown,
// and the action unlocked at rank three belong to that school's card.
const frost=[
  ['灵犀指','star',.82,'冰魄流星','frost'],
  ['紫霄雷咒','thunder',3.3,'五雷正法','chain'],
  ['离火灵莲','lotus',3.6,'赤霞漫天','burn'],
  ['寒月轮','moon',2.46,'月落星沉','meteor'],
  ['玄冰璧','snow',2.8,'霜甲','ward'],
  ['太虚漩','vortex',5.35,'太虚崩塌','nova'],
  ['星落术','meteor',3.2,'群星陨落','stars'],
  ['落雨诀','rain',3,'倾盆','freeze'],
  ['踏雪无痕','trail',2.7,'霜花怒放','snow'],
  ['流光符','prism',2.9,'琉璃照影','mirror'],
  ['八卦阵','circle',4.1,'天罡阵','thunder']
]
const body=[
  ['崩山拳','fist',.74,'碎岳','quake'],
  ['伏虎掌','tiger',2.65,'虎啸山林','roar'],
  ['金钟罩','bell',4.9,'铜墙铁壁','shell'],
  ['撼地脚','quake',3.2,'震八方','pull'],
  ['铁布衫','iron',3.4,'横练','guard'],
  ['擒龙手','pull',3.8,'龙擒虎拿','tiger'],
  ['狮子吼','roar',3.7,'百兽伏','stun'],
  ['金刚杵','hammer',3.6,'降魔','bell'],
  ['连环腿','kick',2.5,'旋风腿','spin'],
  ['罗汉印','palm',3.3,'千手','barrage'],
  ['镇山桩','post',4.2,'不动如山','quake']
]
const demon=[
  ['噬魂爪','claw',.84,'百鬼夜行','specter'],
  ['血河引','river',3.5,'逆流','drain'],
  ['业火红莲','flame',3.7,'业障','curse'],
  ['万蛊诀','venom',2.7,'蛊爆','detonate'],
  ['幽冥轮','wheel',3.1,'轮回','siphon'],
  ['白骨牢','prison',3.2,'森罗','bones'],
  ['残魂分身','specter',3.4,'双生鬼影','shade'],
  ['摄魂印','curse',2.6,'追魂夺魄','execute'],
  ['鬼步','embers',3.2,'焚身','flame'],
  ['血祭术','sacrifice',3.9,'浴血','river'],
  ['夜叉令','bones',3.6,'暗夜降临','prison']
]
const refinement={
  frost:{
    star:'星光贯穿时附加两秒寒霜。',thunder:'额外追击第三名敌人。',lotus:'敌人离开灵莲后继续燃烧两秒。',moon:'冰轮增至五道，覆盖更宽的扇面。',snow:'散出冰晶时额外凝聚冰盾。',vortex:'漩涡延长一秒，持续聚敌。',meteor:'陨星落地留下冻结区。',rain:'冰雨可同时追击五敌。',trail:'雪径沿前进方向再铺一段。',prism:'正面再射出一道穿透光束。',circle:'阵法范围扩大，持续时间延长一秒。'
  },
  body:{
    fist:'打中近敌时额外震伤身后目标。',tiger:'掌风加宽，命中精英或首领时补双倍护盾。',bell:'钟响时清除身边飞弹。',quake:'震波击晕近处小怪。',iron:'反击时护盾对伤害的加成翻倍。',pull:'擒拿目标增至五名，拉回后短暂击晕。',roar:'狮吼震散范围内的飞弹。',hammer:'落杵后再砸出一道余震。',kick:'追加第三腿，扩大最后一击范围。',palm:'掌力扫过时一并震散目标附近的飞弹。',post:'护桩存在期间每秒额外生盾。'
  },
  phoenix:{
    claw:'撕裂咒印目标时追加第三爪。',river:'血河可以卷走沿途的飞弹。',flame:'血莲爆开后留下两秒火池。',venom:'毒雾扩散，持续时间延长一秒。',wheel:'范围扩大，命中后额外吸取 2 点血。',prison:'骨牢禁锢时间翻倍。',specter:'血影袭击后留下灼烧的残焰。',curse:'咒印持续时间延长至九秒，同时引燃目标。',embers:'额外在追兵脚下留下一处火径。',sacrifice:'献祭消耗降至 1 点，爆炸半径扩大。',bones:'骨刺由三道变为五道。'
  }
}
const hearts={
  frost:[
    ['玄元经','每隔六秒凝聚 7 点冰盾。'],['飞星步','瞬步后两秒移动加快 30%。'],
    ['蚀骨寒','对受寒敌人增伤 22%。'],['雷池','落雷范围扩大 35%。'],
    ['雨露诀','元素爆裂回复 2 点气血。'],['北冥经','瞬步起点冻结小怪一秒。'],
    ['太乙还真','每次主修合击使绝技冷却减 1.2 秒。'],['无相法','每四次施法额外召一颗陨星。']
  ],
  body:[
    ['洗髓经','气血上限加 35，学会时回复 35。'],['八步赶蝉','近身拳击使瞬步冷却减 0.3 秒。'],
    ['蛮力',`护盾存在时伤害提高 ${bodyStats.shieldBonus}%。`],['寸劲','对近敌的基础拳击伤害提高五成。'],
    ['吐纳','站定满一秒后，每两秒恢复 3 点血。'],['金骨','每次受击再减免 2 点伤害。'],
    ['虎跃','瞬步落地追加伏虎掌。'],['背水','气血低于一半时，普通拳击间隔缩短四成。']
  ],
  phoenix:[
    ['换血经',`斩妖额外回复 1 点气血，与凝煞共用 ${phoenixStats.killInterval} 秒间隔。`],['魅影','瞬步冷却缩短 25%。'],
    ['焚魂',`气血上限降低 15%，伤害提高 ${phoenixStats.soulBonus}%。`],['索命','气血不足三成的敌人多受 30% 伤害。'],
    ['嗜血',`每次主修合击吸取 ${phoenixStats.masteryHeal} 点气血。`],['血遁','瞬步消耗 2 点血，原地爆开血雾。'],
    ['噬心','命中咒印目标吸血，每秒一次。'],['逆命','每次献祭都能缩短绝技冷却 2 秒。']
  ]
}
// Each graph has degree three. Its directed edge specifies which spell
// triggers the reaction, then a distinct awakened follow-up.
const reactions={
  frost:[
    [2,3,'霜焰莲华','shards','nova'],[5,2,'熔岩天池','burn','meteor'],[6,2,'流火飞星','stars','burn'],
    [1,3,'玄霜神雷','frost','chain'],[8,3,'雪落千峰','freeze','moon'],[4,5,'极寒漩涡','vortex','snow'],
    [10,5,'乾坤逆转','vortex','circle'],[7,6,'星河倒悬','rain','stars'],[9,6,'折光','mirror','prism'],
    [1,4,'雷霜壁','ward','thunder'],[4,7,'冰雹','snow','shards'],[7,8,'暴雪','trail','freeze'],
    [8,10,'雪封八门','circle','ward'],[10,9,'阴阳镜','prism','mirror'],[9,1,'九天雷网','chain','meteor']
  ],
  body:[
    [1,9,'伏虎罗汉','palm','roar'],[3,9,'翻天印','quake','barrage'],[9,7,'大力降魔','hammer','stun'],
    [4,1,'铁掌开山','tiger','guard'],[8,1,'虎尾连环','kick','tiger'],[5,3,'地动山摇','pull','quake'],
    [3,10,'镇岳','post','hammer'],[2,7,'梵音震世','bell','roar'],[7,6,'怒目金刚','stun','palm'],
    [5,4,'锁骨擒拿','iron','pull'],[2,5,'龙吟金钟','guard','spin'],[8,2,'金钟回旋','spin','bell'],
    [10,8,'横扫千军','barrage','kick'],[6,10,'百山齐鸣','roar','post'],[6,4,'铁壁狮心','shell','iron']
  ],
  phoenix:[
    [2,7,'红莲索命','execute','flame'],[7,1,'血咒噬魂','drain','curse'],[4,7,'轮转追魂','wheel','execute'],
    [6,2,'鬼火重重','shade','burn'],[3,2,'蛊火焚身','burn','venom'],[1,8,'血河千里','river','embers'],
    [5,1,'骨海血池','prison','river'],[4,9,'献身轮回','siphon','wheel'],[10,4,'幽轮鬼阵','bones','siphon'],
    [8,6,'如影随形','specter','shade'],[8,9,'踏血留痕','embers','detonate'],[9,3,'以血饲蛊','venom','drain'],
    [3,5,'蛊毒入骨','detonate','bones'],[5,10,'万骨枯','curse','prison'],[10,6,'群鬼噬主','claw','specter']
  ]
}
export const effectText={
  star:'向强敌发射穿透星光',thunder:'天雷轰击两名敌人',lotus:'在敌群中绽开持续燃烧的火莲',moon:'向前展开穿透冰轮，附加寒霜',
  snow:'身周散出冰晶，击中附霜',vortex:'漩涡聚拢小怪，持续绞杀',meteor:'陨星延迟砸落，重创敌群',rain:'冰雨追击三敌并减速',
  trail:'在脚下留下冻结追兵的雪径',prism:'向两侧射出交错的光束',circle:'八卦阵持续震击并拦截飞弹',
  frost:'寒气向近敌蔓延',chain:'雷弧跳向最多三名目标',burn:'火浪令敌人燃烧两秒',ward:'寒甲清弹并护体',nova:'阵心爆开冲击波',stars:'三颗陨星接连落下',freeze:'霜冻近敌，首领只减速',mirror:'折射光束并清除飞弹',shards:'八道冰刃向外迸发',
  fist:'近身重拳，远处打出拳风。命中两拳后，下一拳震地，额外造成 35% 范围伤害。瞬步穿敌或护盾挡伤可直接蓄满',tiger:'冲拳贯穿前方敌人',bell:'金钟震敌并生成护盾',quake:'跺脚震击近处，荡开震波',iron:'铁衣反击近敌并补盾',pull:'擒住三名近敌拉到身前',roar:'震慑群妖并击退小怪',hammer:'重杵落下击晕小怪',kick:'连踢两次，第二击范围更大',palm:'巨掌镇压强敌及身后目标',post:'在脚下立桩，持续震荡并生盾',shell:'凝聚厚甲',guard:'清弹并获得护盾',stun:'击晕附近小怪',spin:'旋身震荡三次',barrage:'连续拍出三掌',
  claw:'隔空撕裂敌人，追击咒印目标',river:'血河贯穿并灼伤沿途敌人',flame:'敌人脚下血莲爆开并点燃',venom:'向四周散出毒雾，持续蚀血',wheel:'幽轮扫过近敌并吸血',prison:'骨牢短暂禁锢小怪，囚住敌群',specter:'血影从身后突袭',curse:'标记强敌六秒并使其易伤',embers:'在身后留下持续灼烧的火径',sacrifice:'献祭 3 点血，换取范围重击',bones:'三道骨刺穿透敌群',drain:'汲取气血并引爆咒印',detonate:'引爆毒与火，追加伤害',siphon:'从附近敌人汲取气血',shade:'双影从两侧夹击',execute:'追击残血目标，伤势越重伤害越高'
}
const gifts={
  frost:[
    [['霜华丹','freeze'],['天雷丹','chain'],['星火丹','meteor']],
    [['灵雨元婴','rain'],['玄镜元婴','mirror'],['寒玉元婴','ward']],
    [['冰河万里','snow'],['万雷归一','thunder'],['斗转星移','stars']]
  ],
  body:[
    [['固元丹','shell'],['龙虎丹','tiger'],['撼岳丹','quake']],
    [['怒目罗汉','palm'],['护法金刚','bell'],['降龙尊者','pull']],
    [['万劫不坏','iron'],['拳镇山河','barrage'],['铜钟护世','guard']]
  ],
  phoenix:[
    [['夺魂丹','drain'],['幽火丹','burn'],['万蛊丹','venom']],
    [['夜叉魔婴','bones'],['血月魔婴','siphon'],['鬼王魔婴','specter']],
    [['焚天煮海','flame'],['修罗降世','execute'],['百鬼同行','shade']]
  ]
}
const books={swords:{skills,combos,boons,pure,fallback}}
for(const [id,arts] of Object.entries({frost,body,phoenix:demon})){
  const s=schoolById(id),color=s.color,first=['灵术','拳法','魔功'][['frost','body','phoenix'].indexOf(id)]
  const cards=arts.map(([name,effect,period,title,master],i)=>({
    name,effect,period,title,master,icon:24+Object.keys(books).length*30+i,color,kind:i?'功法':first,
    text:[effectText[effect]+'。',refinement[id][effect],effectText[master]+'。']
  }))
  hearts[id].forEach(([name,text],i)=>cards.push({name,color,icon:cards[0].icon+11+i,kind:'心法',text:[text]}))
  const links=reactions[id].map(([a,b,name,effect,master],i)=>{
    const condition=id==='body'?([2,4,10].includes(a)?'护体':'命中'):
      id==='frost'&&[1,6,7,9].includes(a)||id==='phoenix'&&[1,2,4,5,6,10].includes(a)?'命中':'发动'
    const action=cards[a].name+condition
    return {id:id+'-'+i,a,b,name,effect,master,action,desc:action+'时，'+effectText[effect]+'。',awake:effectText[master]+'。'}
  })
  const rewards={}
  gifts[id].forEach((options,i)=>{
    const trigger=['主修合击时','每隔五秒','释放绝技时，连续两次'][i]
    const condition=i===2?'施放绝技时触发两次':trigger
    rewards[Object.values(boonLevels)[i]]=options.map(([name,effect],k)=>[
      id+'-'+effect,name,cards[0].icon+19+i*3+k,trigger+effectText[effect]+'。',s.school+'专属',effect,condition
    ])
  })
  books[id]={skills:cards,combos:links,boons:rewards,fallback:{id:'return',name:arts[0][0],action:'瞬步命中',awake:effectText[arts[0][4]]}}
}
for(const kit of Object.values(books)){
  kit.partners=i=>kit.combos.filter(c=>c.a===i||c.b===i).map(c=>c.a===i?c.b:c.a)
  kit.rewards=Object.fromEntries([...Object.values(kit.boons).flat(),...(kit.pure?[kit.pure]:[])].map(o=>[o[0],o]))
}
export const tradition=id=>books[id]||books.swords
export const traditions=Object.entries(books)
