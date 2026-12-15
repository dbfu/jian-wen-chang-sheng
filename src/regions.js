import {point,dist} from './geometry.js'

// Monster roles are shared for experience drops and wave composition.
// Their art, movement, attacks and arena geometry belong to the region.
export const regions=[
  {
    id:'altar',name:'云海祭坛',boss:'烛天赤龙',art:0,
    hint:'穿过龙息弹幕，避开落火', clear:'赤龙已伏，云海重开。',
    phases:['云海初劫','魑魅夜行','万妖来朝','赤龙降世'],
    monsters:[
      ['狼妖','成群追击。贴着妖群外沿移动，避免被包围。'],
      ['符咒妖师','边退边放符火。绕到侧面，逼近后集中击破。'],
      ['鬼面幽魂','速度快，气血低。引到一处，用范围功法清掉。'],
      ['石魔','抬拳锁定脚下。红圈出现后立刻离开。']
    ],
    tactic:'九道龙息向外散开，第二轮起脚下会出现落火。先离开红圈，再从两道龙息之间穿过。',
    geometry:[2208,1041],colors:['#06182a32','#1b002f47','#280c1345','#40081550'],
    accent:'#ffd08c',portal:'#4edac6',aura:'#ff4014',
    // Health, speed, collision radius, artwork size and contact damage
    foes:[[29,102,19,70,10],[48,75,20,72,11],[21,127,17,59,8],[290,60,33,115,17],[5600,94,58,205,22]]
  },
  {
    id:'frost',name:'霜月天池',boss:'九尾天狐',art:5,
    hint:'横穿冰线，提防狐影回扑',clear:'天狐退隐，冰莲初绽。',
    phases:['雪落天池','寒潮入境','冰封千里','九尾现身'],
    monsters:[
      ['踏雪豹','近身时向前扑咬。看准起跳时机，向侧面闪开。'],
      ['霜华仙子','连发三枚冰锥，命中会减速。拉开距离，从空隙穿过。'],
      ['寒晶蝶','左右飘飞，常从侧面逼近。留意身后，别被围住。'],
      ['玄冰熊王','挥拳震裂冰面。沿冰痕的垂直方向撤离。']
    ],
    tactic:'天狐交替使用九尾封途和霜月双影。扇形冰锥之间有空隙，十字冰刺后会有两只狐影从两侧夹击。',
    geometry:[2020,965],colors:['#061d4030','#10134142','#26114c4a','#1c0e4f60'],
    accent:'#b9ecff',portal:'#96dfff',aura:'#528fff',
    foes:[[31,99,19,73,10],[43,70,19,79,9],[19,134,16,53,8],[315,61,34,123,17],[4950,83,55,222,18]]
  },
  {
    id:'ember',name:'焚天熔渊',boss:'焚天朱雀',art:10,
    hint:'闪过俯冲，躲进火环内圈',clear:'朱雀归巢，熔渊重归寂静。',
    phases:['火入熔渊','赤焰围城','万火焚身','朱雀涅槃'],
    monsters:[
      ['熔甲蝎','靠近时在脚下引火。保持移动，避开小火圈。'],
      ['鬼灯笼','摇晃着放出慢速火球。绕行时留意先前的弹道。'],
      ['赤翼蝠','盘旋接近后直扑而来。突然转向就能甩开它。'],
      ['蛮火牛魔','以自身为圆心唤起火环。向内靠或向外退都能躲开。']
    ],
    tactic:'俯冲前会短暂停住，横移躲开。随后火羽散射，火环由内向外依次爆发，半血后增至三环。',
    geometry:[2232,1040],colors:['#1f020422','#31080928','#36110232','#28020742'],
    accent:'#ffbf80',portal:'#ff9f51',aura:'#ff671e',
    foes:[[37,82,20,70,11],[47,73,20,66,9],[20,130,16,62,8],[275,77,34,123,17],[5050,75,56,234,20]]
  }
]
export const regionById=id=>regions.find(r=>r.id===id)||regions[0]
const extremeHints=[
  '先躲落火，第二团亮起时转向',
  '横移穿过冰锥，见冰墙收步',
  '侧闪俯冲，火环亮起留在内圈',
  '引白虎撞碑，打断横扫',
  '侧移躲镜花，别折返踩脚印',
  '顺风穿过风刃，青圈可避风',
  '封门后横移，朝封门处穿环',
  '引玄鲲撞礁，沿缺口躲吞噬',
  '斜穿十字雷，见雷环收步'
]
export function bossHint(run){
  if(run.difficulty==='extreme'&&extremeHints[run.index])return extremeHints[run.index]
  return regions[run.index].hint
}
export const phaseTitle=(region,wave)=>'壹贰叁终'[wave]+' · '+region.phases[wave]

export function confine(p,radius,octagon=false){
  const reach=octagon?Math.max(Math.abs(p.x),Math.abs(p.y),(Math.abs(p.x)+Math.abs(p.y))/Math.SQRT2):Math.hypot(p.x,p.y)
  if(reach>radius){p.x*=radius/reach;p.y*=radius/reach}
}

// The painted boundary and the hit test share the same player allowance.
export const gapCore=40,gapHalfAngle=.48
export const swordCoverRadius=105,windCoverRadius=100,gateRadius=72
export const gateWaveColor='#ff229e'
// Before the first tick the cliff is still in its initial eastward wind.
export const windCover=(stone,angle=0)=>point(stone,angle,78)
export const blastRadius=zone=>zone.r+8
export function inDanger(zone,p){
  if(zone.refuge)return dist(zone.refuge,p)>zone.refuge.r
  if(zone.extra&&inDanger(zone.extra,p))return true
  const dx=p.x-zone.x,dy=p.y-zone.y
  if(zone.kind==='gap')return Math.hypot(dx,dy)<zone.r &&
    (Math.hypot(dx,dy)<gapCore||Math.cos(Math.atan2(dy,dx)-zone.a)<Math.cos(gapHalfAngle))
  if(zone.kind==='cross'){
    const x=Math.abs(dx*Math.cos(zone.a)+dy*Math.sin(zone.a))
    const y=Math.abs(dy*Math.cos(zone.a)-dx*Math.sin(zone.a))
    return Math.min(x,y)<=zone.r&&Math.max(x,y)<=zone.length
  }
  if(zone.kind==='fissure'||zone.kind==='swoop'){
    const c=Math.cos(zone.a),s=Math.sin(zone.a)
    return Math.abs(dx*s-dy*c)<=zone.r && Math.abs(dx*c+dy*s)<=zone.length
  }
  const d=Math.hypot(dx,dy)
  if(zone.kind==='ring')return Math.abs(d-zone.r)<=zone.width&&
    (zone.opening===undefined||Math.cos(Math.atan2(dy,dx)-zone.opening)<Math.cos(gapHalfAngle))
  return d<blastRadius(zone)
}

// Arena diameter in world units, calibrated to the inner stone rim.
const sizes=[1954,1940,2156,2030,1980,2000,1920]
const lands=[
  ['tomb','万剑古冢','守冢白虎','#abd896','#97d145',[1,2,3,4],
    '借剑碑挡剑潮，引白虎撞碑','剑碑林立 剑气西来 残锋如雨 白虎苏醒','碑上寒锋尽敛，百剑认主。',
    '剑潮来时站在碑的青光里。白虎伏低时，引它撞碎剑碑，趁它停下时反击。','守陵狼 封印术士 剑灵 青铜卫'],
  ['mirror','照心幽潭','照影灵蝶','#f1b1ff','#cf49ea',[6,2,3,9],
    '远离旧足迹，主修合击两次破障','镜花水月 旧影重重 心湖荡漾 灵蝶入梦','心湖澄明，护心已成。',
    '灵蝶展翅时，水面会依次炸开你刚走过的脚印，绕大弧线向前走。主修合击两次或持续攻击可破魔障。','镜影豹 幻符师 夜游魂 镜灵将'],
  ['cliff','罡风断崖','金翅大鹏','#ffe6a3','#f7ad22',[1,7,8,4],
    '观察风向，在石柱背后避风','山风渐起 穿云破雾 飞沙走石 鹏举九天','风停云散，法相初显。',
    '金色流线指向下风处。站在石柱后的青光里可以避风，大鹏俯冲后有短暂的停顿。','啸风狼 云中使 风蝶 山岳灵'],
  ['prison','锁妖天狱','镇狱玄武','#ffa893','#ed4727',[11,12,13,14],
    '守住一侧阵眼，封住妖门','铁锁横江 妖门大开 百鬼出狱 玄武出世','妖门重锁，命数已改。',
    '在青色阵眼停留一秒，封住追兵或妖师。玄武只能从未封的门中召来增援。','狱蝎 引魂灯 夜叉蝠 狱卒'],
  ['tide','归墟海眼','吞海玄鲲','#83f6ea','#13bcc8',[11,7,8,9],
    '顺潮脱险，诱玄鲲撞礁','潮生沧海 暗流涌动 万川归墟 玄鲲吞海','归墟潮平，天劫将至。',
    '入潮会把你推向海眼。引玄鲲撞礁打断吞噬，没能撞礁就冲向缺口或冲出红圈。','海甲兽 潮歌妖 水月蝶 玄冰兽'],
  ['storm','紫霄雷台','九霄雷麟','#d9c3ff','#ab68ff',[6,7,3,4],
    '避连雷，穿雷阵，踏金印','追身雷 八卦雷阵 金印问道 雷麟降世','九雷已过，天门洞开。',
    '躲过追雷后看准阵中生门，最后跟着金印换位。每组三劫避过两劫可蓄雷，主修合击时反击雷麟和剑仙。','踏雷豹 紫电使 雷灵 震天卫'],
  ['gate','白玉天门','守门剑仙','#ffe8af','#ffc63a',[1,2,3,4],
    '识破三式，横移躲开回剑','游龙式 霜焰式 归剑式 天门问剑','十境已破，仙魔由心。',
    '游龙式连续变向，霜焰式留在两墙之间。归剑式记住三道金线，亮红时横穿出去。天门问剑的第九剑要进入金印。','灵狼 守门道使 剑灵 玉石卫']
]
const roles=['贴身追赶，聚成一列后集中攻击。','从远处施放弹幕，侧移后靠近。','速度很快，转向拉开距离。','会施放本境招式，先避开脚下预警。']
for(const [i,[id,name,boss,accent,aura,skins,hint,phases,clear,tactic,roster]] of lands.entries()){
  regions.push({id,name,boss,art:15+i*5,skins,hint,clear,phases:phases.split(' '),tactic,
    monsters:roster.split(' ').map((m,n)=>[m,roles[n]]),accent,aura,portal:accent,
    geometry:[sizes[i],sizes[i]/2],colors:['#05171d48','#0c113144','#1b13264f','#130f2c4f'],
    foes:[[31,103,19,74,10],[49,75,20,74,11],[22,135,16,61,8],[268,66,32,122,16],
      [5200,86,55,i===4?250:221,19]]})
}
export const chapterName=i=>'第'+'一二三四五六七八九十'[i]+'关'
export const rewards=['筑基 · 确立主修','金丹 · 凝聚金丹','元婴 · 选择元婴','化神 · 主修觉醒','炼虚 · 获得护心','合体 · 法相显现','大乘 · 逆天改命','渡劫 · 功法圆满','渡劫圆满 · 蓄雷入天门','飞升 · 长卷落款']
export const waves=[1,2,2,2,2,3,3,3,1,0]
export const bossHealth=[2450,4000,5300,6900,7500,9200,10800,13200,17400,36400]
export const fortunes=[
  [],
  [['暖玉','冰刺与冰锥不再使你减速。'],['破冰','对天狐增伤 15%。']],
  [['避火','火环造成的伤害减半。'],['浴火','绝技结束时回复 18 点气血。']],
  [['固碑','剑碑可多挡一次冲撞。'],['碎玉','碎碑时反击，削去首领 8% 气血。']],
  [['澄心','残影延后半秒爆发。'],['问心','只需一次主修合击就能破除魔障。']],
  [['定风','罡风的推力减弱七成。'],['乘风','移动速度提高 18%。']],
  [['镇妖','每轮妖门增援减少一半。'],['伏魔','击败增援可回复 5 点气血。']],
  [['分水','潮汐的推力减弱七成。'],['惊涛','玄鲲撞礁后额外僵直两秒。']],
  [['雷衣','开战获得 35 点护盾。'],['引霆','开战额外获得一道蓄雷，仅本战有效。']],
  [['守一','开战获得 45 点护盾。'],['问剑','对剑仙增伤 15%。']]
]
