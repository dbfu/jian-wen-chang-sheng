import {pos,direction,point,dist,onLine,RADIUS} from './geometry.js'
import {aimAhead,travelHeading} from './motion.js'
import {advanceGateCombo} from './gate-combos.js'
import {bossFollowWarning} from './difficulty.js'

const quarter=Math.PI/2,center={x:0,y:0}

// Each combo extends one of the boss's regular attacks. Keep only the
// current step and its locked geometry on the actor.
const combos={
  altar:{
    name:'赤龙焚天',open:'龙息落火',steps:[fireRing,fireCore,fireChase],
    hint:'见火环收步，环灭后离开圆心，追火亮起再拐弯。'
  },
  frost:{
    name:'九尾封途',open:'冰锥',first:true,steps:[icePath,iceCross,iceSeal],
    alternate:{name:'霜月双影',open:'十字霜阵',steps:[foxAmbush,foxReturn,moonPrison]},
    hint:'横穿冰痕，斜出十字。霜月双影 · 前方截路时收步，回扑时横移。半血后遇冰环停，遇冰阵走青色缺口。'
  },
  ember:{
    name:'朱雀回翔',open:'俯冲',first:true,steps:[returnDive,fireRing,fireCore],
    alternate:{name:'焚羽合击',open:'火羽连环',steps:[burningWings,igniteLane,fireChase]},
    hint:'侧闪两次，火环熄灭后离开圆心。焚羽合击 · 先走两翼中缝，再横移避开中线，追焰亮起就转向。'
  },
  tomb:{
    name:'白虎裂地',open:'冲撞',first:true,steps:[tigerClaw,splitStone,pounce],
    alternate:{name:'剑冢回锋',open:'剑潮',steps:[pounce,tigerCross,turnCross]},
    hint:'三爪之间停半步，见横斩就转向。剑冢回锋 · 引扑击撞碑断招，青圈可挡剑潮。没碑时往十字空隙走，末击再转半格。'
  },
  mirror:{
    name:'镜花迷踪',open:'旧影',first:true,steps:[mirrorLine,mirrorFlowers,mirrorHeart,recallEchoes],
    alternate:{name:'蝶梦回环',open:'幻蝶散射',steps:[mirrorFlowers,mirrorFold,mirrorRing,recallEchoes]},
    hint:'横穿镜线，向青蝶走，避开三朵红花。蝶梦回环 · 镜面合拢后折回内圈。半血后脚印会复燃，绕弧离开。'
  },
  cliff:{
    name:'扶摇裂空',open:'俯冲',first:true,steps:[tailwind,cutWind,windShear,featherGate],
    alternate:{name:'千羽归巢',open:'羽阵',steps:[featherTunnel,closeTunnel,tailwind,windShear]},
    hint:'顺风穿第一刃，横移躲第二刃。千羽归巢 · 沿风道走，双翼合拢前横移。青圈挡风刃，飞羽仍要躲。'
  },
  prison:{
    name:'双门缚魂',open:'妖门十字',first:true,steps:[gateChains,prisonBands,closeBands,ironCross,chainReprise],
    alternate:{name:'玄甲围狱',open:'锁魂环',steps:[ironCross,chainReprise,gateChains,prisonBands,closeBands]},
    hint:'封一门断一链。玄甲围狱 · 斜出十字再转向。双环之间先停，合拢时回心，也能朝封门的青色缺口走。'
  },
  tide:{
    name:'归墟倒流',open:'冲撞吞噬',first:true,steps:[undertow,whirlLeft,whirlRight,wakeSplit,tidalCross],
    alternate:{name:'沧海翻身',open:'玄冰弹',steps:[tidalCross,reefDive,whirlLeft,whirlRight,undertow]},
    hint:'横穿暗流，转潮后跟着青色缺口拐弯。沧海翻身 · 冰弹后斜出浪线，引玄鲲撞礁能打断追击。'
  },
  storm:{
    name:'九霄移星',open:'十字追雷',first:true,steps:[stormChase,thunderWheel,turnWheel,startSeals,nextSeal,nextSeal],
    alternate:{name:'阴阳雷劫',open:'雷环',steps:[thunderBand,thunderCollapse,splitThunder,stormGate,stormChase,startSeals]},
    hint:'八道雷线转半格，走向相邻空隙，再沿星线踏金印。阴阳雷劫 · 先出圈再回心，穿缺口后转向躲追雷。'
  }
}
export function comboGuide(region){
  const c=combos[region.id]
  return c?c.name+' · '+c.hint:''
}

export function beginBossCombo(w,e,turn){
  const main=combos[w.region.id]
  e.combo=null
  if(!main)return
  const alternate=turn%2!==(main.first?0:1)
  const pattern=alternate?main.alternate:main
  if(!pattern)return
  // Decide the length only once. A hit during a wind-up cannot add a step.
  const half=e.hp<=e.maxhp/2
  e.combo={name:pattern.name,alternate,step:0,count:pattern.steps.length+Number(half),
    origin:pos(w.hero),readyAt:w.time+.68,label:pattern.open}
}

// The band catches a normal walking arc. Stopping or reversing stays
// inside, and a dash can cross the far edge before impact.
function closingRing({w,c,delay,mark},label,tip,extra){
  c.origin=pos(w.hero)
  mark(label,tip,'ring',c.origin,Math.round(delay*213),{width:54,...extra})
}
function fireRing(s){
  closingRing(s,'合围','看到火环就收步，留在内圈。')
}
function fireCore({c,mark}){
  mark('焚心','火环熄灭后立刻走出圆心。','blast',c.origin,99)
}
function fireChase({w,delay,mark}){
  mark('追焰','看见追焰就拐弯，别沿原路直跑。','blast',aimAhead(w,delay*190),78)
}

function heading(w){
  return travelHeading(w)??direction(w.boss,w.hero)
}
function icePath({w,mark}){
  mark('冰痕','冰线沿去路伸展，向侧面走。','fissure',w.hero,47,{a:heading(w),length:495})
}
function iceCross({w,mark}){
  mark('十字冰刺','从两条冰刺之间斜走。','cross',w.hero,39,{a:heading(w),length:495})
}
function iceSeal(s){
  closingRing(s,'冰封','十字散去后收步，留在冰环内。')
}

// Two shades share one damage lane. The second lane turns through the
// player's new position, so stopping beats the first pass only.
function foxAmbush({w,c,mark,delay}){
  c.a=heading(w)
  const p=aimAhead(w,delay*214)
  mark('截路','前方出现狐影就收步，脚下出现红带就从窄边走出。','swoop',p,47,
    {a:c.a+Math.PI/2,length:220,phantom:true})
  w.emit('phantom')
}
function foxReturn({w,c,mark}){
  // A chilled hero covers 37.7 units in the last quarter second.
  mark('回扑','狐影会转向再扑，沿上一条冰道的方向走。','swoop',w.hero,36,
    {a:c.a,length:240,phantom:true})
  w.emit('ice')
}
function moonPrison({w,mark}){
  mark('霜月牢','躲过回扑后别停，从冰阵的青色缺口走向场心。','gap',w.hero,264,
    {a:direction(w.hero,{x:0,y:0})})
  w.emit('frostcall')
}

function rush({w,e,c,delay,mark},label,tip){
  const a=c.a=direction(e,w.hero),length=Math.min(490,dist(e,w.hero)/2+92)
  e.brace=delay
  mark(label,tip,'swoop',point(e,a,length),54,{a,length,damage:16})
}
function returnDive(s){
  rush(s,'折返','朱雀会从落点折返，朝新路线的侧面再闪一次。')
  s.w.emit('screech')
}
function burningWings({w,c,mark}){
  c.a=heading(w)
  c.origin=pos(w.hero)
  for(const side of [-1,1]){
    mark('双翼','沿双翼中间的空隙走，别提早横移。','fissure',point(c.origin,c.a+side*quarter,140),78,
      {a:c.a,length:475,noChill:true})
  }
  w.emit('screech')
}
function igniteLane({c,mark}){
  mark('焚道','两翼消失后中缝会着火，立即向侧面走。','fissure',c.origin,58,
    {a:c.a,length:475,noChill:true})
}

function pounce(s){
  rush(s,'扑杀','引白虎撞上剑碑，或离开扑杀路线。')
  s.w.emit('tiger')
}
function tigerClaw({w,c,mark}){
  c.a=heading(w)
  for(const offset of [-146,0,146]){
    mark('三爪','走进两道爪痕之间，或站进剑碑的青圈。','fissure',point(w.hero,c.a+quarter,offset),32,
      {a:c.a,length:465,cover:true})
  }
  w.emit('claw')
}
function splitStone({w,c,mark}){
  mark('横斩','从爪痕间隙转向，沿着爪痕走出横斩。','fissure',w.hero,54,
    {a:c.a+quarter,length:615,cover:true})
}
function tigerCross({w,c,mark}){
  c.origin=pos(w.hero)
  mark('十字剑潮','从十字剑潮斜向撤离，或靠近剑碑。','cross',c.origin,42,
    {a:c.a,length:515,cover:true})
}
function turnCross({c,mark}){
  mark('回锋','剑潮会回扫刚才的空隙，回到旧剑路上。','cross',c.origin,46,
    {a:c.a+quarter/2,length:515,cover:true})
}

// The blue butterfly is a way out, never an invisible damaging circle.
// Save the actual locks, since newly sampled footsteps belong to the next cast.
function mirrorLine({w,c,mark}){
  const a=dist(c.origin,w.hero)>20?direction(c.origin,w.hero):heading(w)
  mark('镜线','镜线连着旧足迹，横移离开。','fissure',w.hero,49,{a,length:465,noChill:true,echo:true})
}
function mirrorFlowers({w,c,e,mark}){
  c.origin=pos(w.hero)
  const inward=direction(c.origin,center)
  const side=e.salvo%4<2?1:-1
  c.a=inward+side*.58
  const guide=point(c.origin,c.a,123)
  for(const offset of [-1,0,1]){
    const p=point(c.origin,c.a+Math.PI+offset*quarter,142)
    mark('辨影','从三朵红花之间往青蝶方向走。','blast',p,87,{echo:true,guide:offset===0?guide:null})
  }
  w.emit('moth')
}
function mirrorHeart({w,c,mark}){
  c.last=pos(w.hero)
  const path=dist(c.origin,c.last)>20?direction(c.origin,c.last):c.a
  mark('穿心','沿青蝶方向的镜线会碎裂，立即横移。','fissure',c.last,55,
    {a:path,length:420,echo:true,noChill:true})
}
function mirrorFold({w,c,mark}){
  c.last=pos(w.hero)
  mark('合镜','斜走离开镜面交点，别退回刚才的红花。','cross',c.last,38,
    {a:c.a,length:360,echo:true})
}
function mirrorRing({w,c,mark,delay}){
  mark('月晕','停在内圈，别跟着扩散的光环跑。','ring',w.hero,Math.round(delay*206),{width:53,echo:true})
}
function recallEchoes({w,c,mark}){
  const echoes=[]
  for(const p of [w.hero,c.last,c.origin]){
    if(echoes.some(q=>dist(p,q)<40))continue
    echoes.push(p)
    mark('残影复燃','离开脚下和前两次落点，沿弧线从空白处走。','blast',p,75,{echo:true})
  }
  w.emit('phantom')
}

function windLine({w,mark},label,tip,angle,width,p=w.hero,kind='fissure'){
  mark(label,tip,kind,p,width,{a:angle,length:530,windBlade:true,noChill:true})
}
function tailwind(s){
  windLine(s,'横风','顺风穿过刃线，或躲入背风青圈。',s.w.flowAngle+quarter,56)
}
function cutWind(s){
  windLine(s,'纵风','第二刃沿风向切下，要横穿金色流线。',s.w.flowAngle,51)
}
function windShear(s){
  windLine(s,'风剪','两股风刃斜切，顺风走或进入背风青圈。',s.w.flowAngle+quarter/2,38,s.w.hero,'cross')
}
function featherGate({w,mark,delay}){
  const a=direction(w.hero,center)
  mark('归巢','向场心的青色缺口走，或躲进背风处。','ring',w.hero,Math.round(delay*204),
    {width:56,opening:a,windBlade:true})
}
function featherTunnel(s){
  const {w,c,e,delay}=s
  c.a=w.flowAngle
  c.origin=pos(w.hero)
  for(const side of [-1,1]){
    const p=point(c.origin,c.a+side*quarter,138)
    windLine(s,'双翼','从双翼之间顺风走，别迎着飞羽横移。',c.a,70,p)
    // Parallel streams leave the centre clear and expire before the comeback.
    for(const offset of [100,184]){
      w.orb(e,c.a,'feather',215,10,{origin:point(p,c.a,-offset),life:delay+.32})
    }
  }
  w.emit('screech')
}
function closeTunnel(s){
  windLine(s,'合翼','双翼扫过后中线会合拢，横移到翼下。',s.c.a,50,s.c.origin)
}

const gateAt=role=>({x:role===1?-170:170,y:0})
function gateChains({w,c,mark}){
  c.anchor=pos(w.hero)
  for(const role of [1,2]){
    if(w.seal===role)continue
    const p=gateAt(role),a=direction(p,c.anchor),length=dist(p,c.anchor)/2+95
    mark('缚魂索','从锁链侧边走出。封住一座妖门可截断那一侧的锁链。','fissure',
      point(p,a,length),34,{a,length,gate:role,noChill:true})
  }
  w.emit('whirl')
}
function prisonBands({w,c,mark}){
  c.origin=pos(w.hero)
  const exit=w.seal?gateAt(w.seal):center
  const opening=direction(c.origin,exit)
  const tip='离开火心，在两圈之间停步，或朝青色缺口穿出。'
  mark('狱火双环',tip,'blast',c.origin,46)
  mark('狱火双环',tip,'ring',c.origin,150,{width:40,opening})
  w.emit('rumble')
}
function closeBands({c,mark}){
  mark('收狱','两圈之间会合拢，折回圆心或彻底走出外圈。','ring',c.origin,103,{width:55})
}
function ironCross({w,c,mark}){
  c.anchor=pos(w.hero)
  mark('十字枷','从两条锁链中间斜走，别顺着链条跑。','cross',c.anchor,39,{a:heading(w),length:445})
}
function chainReprise({w,c,delay,mark}){
  // Scorch the old intersection and the predicted escape, never the gap between.
  const p=aimAhead(w,delay*195)
  const tip='旧交点和前方会一起爆发，躲过十字后转向侧面。'
  mark('追魂',tip,'blast',p,66)
  if(dist(p,c.anchor)>95)mark('追魂',tip,'blast',c.anchor,75)
  w.emit('rumble')
}

function undertow({w,mark}){
  mark('暗流','沿潮水的垂直方向走出暗流。','fissure',w.hero,42,
    {a:w.flowAngle,length:490,noChill:true})
}
function tidalCross({w,mark}){
  mark('裂海','顺潮或逆潮穿过两道斜浪之间的空隙。','cross',w.hero,35,
    {a:w.flowAngle+quarter/2,length:450})
}
function reefDive(s){
  rush(s,'翻身','冰弹之后会再冲撞。引玄鲲撞礁，可以截断后续漩涡。')
  s.w.emit('rumble')
}
function whirlLeft({w,c,delay,mark}){
  // Make the first exit reachable against an outgoing tide at the rim.
  // A reversal gives one second of slack water to take the opposite bend.
  c.origin=pos(w.hero)
  c.side=w.flowCycle%2?-1:1
  const a=direction(c.origin,center)+c.side*.61
  w.turnTide=w.time+delay
  mark('回流','离开漩涡中心，从第一道青色缺口走出。换潮后留意另一侧。','gap',c.origin,300,{a})
  w.emit('whirl')
}
function whirlRight({w,c,mark}){
  c.origin=pos(w.hero)
  c.a=direction(c.origin,center)-c.side*.61
  mark('倒卷','潮向改变后，跟着第二道青色缺口转弯。','gap',c.origin,297,{a:c.a})
  w.emit('whirl')
}
function wakeSplit({w,c,mark}){
  for(const sign of [-1,1]){
    mark('夹浪','别往两边散开，沿上一个缺口的中线走。','fissure',
      point(c.origin,c.a+sign*quarter,137),71,{a:c.a,length:550,noChill:true})
  }
  w.emit('rumble')
}

function stormChase({w,mark,delay}){
  mark('截路雷','雷会劈在前方，看清落点后转弯。','blast',aimAhead(w,delay*196),69)
  w.emit('echoThunder')
}
function spokes({c,mark},label,tip){
  for(const offset of [0,quarter/2]){
    mark(label,tip,'cross',c.origin,22,{a:c.a+offset,length:520,shape:'wheel'})
  }
}
function thunderWheel(s){
  const {w,c}=s
  c.origin=pos(w.hero)
  c.a=heading(w)
  spokes(s,'八方雷','沿两条雷线的正中间向外走，别停在交点。')
}
function turnWheel(s){
  s.c.a+=quarter/4
  spokes(s,'转阵','八条雷线会转过半格，走到刚才的雷线上。')
}
function thunderBand({w,c,mark}){
  c.origin=pos(w.hero)
  const tip='先走到两圈之间停步，下一击再回中心。'
  mark('阳雷',tip,'blast',c.origin,47)
  mark('阳雷',tip,'ring',c.origin,215,{width:99})
}
function thunderCollapse({c,mark}){
  mark('阴雷','外圈会向内收拢，回到刚才的雷心。','ring',c.origin,203,{width:155})
}
function splitThunder({w,mark}){
  const a=heading(w)
  for(const offset of [-quarter/2,0,quarter/2]){
    mark('三道雷','三道雷在脚下交汇，沿最宽的缺口横移。','fissure',w.hero,31,
      {a:a+offset,length:420,shape:'lane',noChill:true})
  }
  w.emit('gatherThunder')
}
function stormGate({w,mark}){
  mark('生门','沿青色缺口走向场心，穿过后转向。','gap',w.hero,278,{a:direction(w.hero,center)})
}
// Plot the whole route once. Check the arena rim and the boss body
// before committing each seal, and show the next turn with the gold line.
function startSeals(s){
  const {e,w,c}=s
  c.route=[]
  let p=pos(w.hero),a=direction(p,center)
  for(let j=0;j<c.count-c.step;j++){
    const bend=((e.salvo+j)%2?1:-1)*(j?1.46:.65)
    const stride=(j?116:139)-w.tier*6
    // At the rim both perpendicular turns can leave the arena. Offer
    // shallower inward turns, and check the walk as well as the landing.
    const inward=direction(p,center)
    const valid=[a+bend,a-bend,a,a+quarter,a-quarter,a+Math.PI,inward+1.23,inward-1.23]
      .map(angle=>point(p,angle,stride)).filter(q=>dist(q,center)<=RADIUS-16)
    const clear=valid.filter(q=>!onLine(e,p,q,e.r+14))
    // If pinned against the edge, a shorter step along the rim still fits.
    if(!clear.length){
      for(const side of [-1,1]){
        const q=point(p,inward+side*1.52,78)
        if(!onLine(e,p,q,e.r+14))clear.push(q)
      }
    }
    const exits=clear.length?clear:valid
    const q=exits.find(q=>dist(q,e)>123)??exits.sort((x,y)=>dist(y,e)-dist(x,e))[0]
    c.route.push({...q,r:69-3*w.tier})
    a=direction(p,q)
    p=q
  }
  c.pulse=0
  nextSeal(s)
}
function nextSeal({w,e,c,delay,mark}){
  const pulse=c.pulse++,refuge=c.route[pulse]
  e.brace=delay
  mark('踏星','金印内才安全，落雷后沿金线走到下一枚印。','sanctuary',refuge,refuge.r,
    {refuge,route:c.route,pulse})
  w.emit('echoThunder')
}

// After this tick's impacts and before the next ordinary cast, wait for
// the actual end of the opener, including dives and delayed salvos.
export function advanceBossCombo(w,e){
  const c=e.combo
  if(c?.gate)return advanceGateCombo(w,e,c)
  if(!c||w.time<c.readyAt||e.charge||e.swallow||w.marks.some(m=>m.fromBoss)||w.tasks.some(t=>t.source===e))return
  if(++c.step===c.count){
    e.combo=null
    e.timer=[1.22,1.08,.96,.86][w.tier]
    e.restUntil=w.time+e.timer-.5*e.warningScale
    return
  }
  // From the third map onward, tighten follow-ups by one tick per map.
  // Opening wind-ups and the actual travel time of a dive stay independent.
  const grace=w.region.id==='mirror'&&w.hasFortune('澄心')?.5:0
  const beat=w.run.index>=2?([57,52,48,46][w.tier]-(w.run.index-2))/60:[1.02,.92,.84,.78][w.tier]
  const main=combos[w.region.id]
  const strike=(c.alternate?main.alternate:main).steps[c.step-1]
  const vortex=strike===whirlLeft||strike===whirlRight
  const delay=beat+grace+(vortex?.17:0)
  // Delay only an imminent wind change. The shelter and visible arrows
  // must still describe the same wind on the impact frame.
  if(w.region.id==='cliff'&&w.flowPhase+delay+.05>=(w.tier?5:6)){
    w.windHold=Math.max(w.windHold||0,w.time+delay+.03)
  }
  function mark(label,tip,kind,p,r,extra={}){
    c.label=label
    const m=w.markDanger(e,kind,p,delay,r,{source:e,damage:c.step===c.count-1&&c.count>=4?15:12,
      tip:c.name+' · '+tip,...extra})
    if(w.difficulty.hideBossWarnings)m.warningTime=kind==='sanctuary'?delay:Math.min(delay,(kind==='gap'?.75:bossFollowWarning)+grace)
  }
  strike({w,e,c,delay,mark})
  e.motion.previousRelease=e.motion.releaseAt
  e.motion.castAt=w.time
  e.motion.releaseAt=w.time+delay
  e.timer=delay+1
}
