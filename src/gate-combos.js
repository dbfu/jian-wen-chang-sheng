import {direction,dist,point,pos,RADIUS,TAU} from './geometry.js'
import {aimAhead,travelHeading,rememberLocation} from './motion.js'
import {confine,inDanger} from './regions.js'

const center={x:0,y:0},quarter=Math.PI/2
const beat=[.95,.85,.75,.65]
export const gateIntroDuration=2.1
export const gateWeakDuration=2.5

// Each entry is a beat, not a projectile. The next beat samples the hero
// only after all impacts and the physical travel of the previous one.
const forms=[
  [
    ['游龙逐月',[
      ['龙息散射',dragon],['落火',fire],['追火',pursuit],['横断',cutAcross],
      ['游龙突进',dash],['回身斩',returnCut]
    ]],
    ['万剑穿云',[
      ['剑雨',rain],['两翼夹击',flanks],['中路追剑',middle],['扇形剑气',fan],
      ['落火',fire],['巨剑破地',greatSword,.28]
    ]]
  ],[
    ['冰火两仪',[
      ['十字冰阵',iceCross],['斜冰阵',rotate],['外圈火环',outer],['内圈爆炎',core],
      ['追身冰线',iceLine],['合焰',flanks],['冰火生门',opening,.16]
    ]],
    ['霜焰囚笼',[
      ['冰墙',walls],['火球散射',dragon],['冰刺',spikes],['旋转十字',turnCross],
      ['火环收缩',constrict],['突进',dash],['碎冰',freeze,.16]
    ]]
  ],[
    ['一剑三千',[
      ['破空',dash],['折返',diagonal],['横渡',horizontal],['三影聚剑',lightPaths],
      ['一线回斩',recallFirst],['双剑齐归',recallPair],['追身斩',returnCut],['拔剑',drawSword,.22]
    ]],
    ['镜花水月',[
      ['分身',summon],['左影',leftShade],['右影',rightShade],['现身',reveal],
      ['十字剑阵',swordCross],['转阵',rotate],['回剑',returnCut],['残影合击',converge,.22]
    ]]
  ]
]
const final=['天门问剑',[
  ['游龙',dash],['追月',returnCut],['霜华',iceCross],['焚天',outer],['破军',core],
  ['流光',rain],['轮回',turnCross],['无影',shadowRush],['天地一剑',lastSword,.5]
]]

function warp(w,e,p){
  w.fxAt('seal',e,.36,'#ffcf5d',105)
  Object.assign(e,pos(p))
  confine(e,RADIUS)
  rememberLocation(e)
  w.fxAt('seal',e,.46,'#ffd16b',151)
}

export function updateGate(w,e){
  const form=e.hp<=e.maxhp/3?2:e.hp<=e.maxhp*2/3?1:0
  const finale=!w.gateTrial&&!w.gateSpent&&e.hp<=e.maxhp*.15
  if(form!==w.form||finale){
    w.form=form
    w.shots=w.shots.filter(s=>s.kind!=='orb')
    w.marks=w.marks.filter(m=>!m.fromBoss)
    w.tasks=w.tasks.filter(task=>task.source!==e)
    Object.assign(e,{timer:1.5,salvo:0,charge:null,brace:0,stun:0,combo:null,restUntil:0})
    Object.assign(e.motion,{castAt:-10,releaseAt:-10,previousRelease:-10,delayedCast:form!==0})
    if(finale){
      w.gateTrial={start:w.time}
      e.timer=e.brace=gateIntroDuration
      warp(w,e,center)
      w.emit('swords')
    }else{
      const hint=form===1?'斜出冰阵，见火环收步':'记住金色剑路，变红就撤开'
      w.tell(w.region.phases[form]+(w.difficulty.hideBossWarnings?'':' · '+hint))
    }
    w.emit('phase')
  }
  // The wall stays dangerous through the fire volley and the ice spikes.
  // Dashing through is legal. It never changes the hero's movement vector.
  for(const m of e.combo?.walls??[]){
    if(inDanger(m,w.hero))w.hurt(m.damage,e,false,m)
  }
}

export function startGateCombo(w,e,a){
  const turn=e.salvo++,alternate=turn%2===1
  const [name,steps]=w.gateTrial?final:forms[w.form][Number(alternate)]
  const c=e.combo={gate:true,name,steps,step:0,count:steps.length,alternate,
    side:turn%4<2?1:-1,paths:[],angle:a,final:!!w.gateTrial}
  play(w,e,c)
  // The cast clock is held by the combo until the last impact.
  return [2.8,3.15,3.6][w.form]
}

export function advanceGateCombo(w,e,c){
  if(w.time+1e-7<c.readyAt||e.charge||w.marks.some(m=>m.fromBoss))return
  if(c.activateWalls){
    c.walls=c.activateWalls
    c.activateWalls=null
  }
  if(c.steps[c.step][1]===spikes)c.walls=null
  if(c.step+1<c.count){
    c.step++
    play(w,e,c)
    return
  }
  e.combo=null
  e.brace=0
  if(c.final){
    w.gateTrial=null
    w.gateSpent=true
    e.weakAt=w.time
    e.weakUntil=w.time+gateWeakDuration
    e.salvo=0
    e.restUntil=e.weakUntil
    e.motion.delayedCast=true
    w.emit('chime')
  }else{
    e.restUntil=w.time+[1.12,.99,.87,.76][w.tier]
    e.motion.delayedCast=w.form!==0||e.salvo%2===1
  }
  e.timer=e.restUntil-w.time+.5*e.warningScale
}

function play(w,e,c){
  const [label,cast,extra=0]=c.steps[c.step]
  const first=!c.step&&!c.alternate&&!c.final
  const varied=w.tier>=2&&c.step>0&&!extra
  let delay=beat[w.tier]+extra+(varied?[0,-.06,.11,0][c.step%4]:0)
  if(first&&w.form)delay=(w.form===1?1.27:1)*e.warningScale
  c.label=label
  c.born=w.time
  c.readyAt=w.time+delay
  const h=w.hero,axis=travelHeading(w)??direction(e,h)
  const before=w.marks.length
  function mark(kind,p,r,tip,props={}){
    const time=delay+(props.lag||0)
    // Leave a fifth of a second to react, even when starting at the centre.
    const walk=kind==='blast'?r+8:kind==='cross'?r*Math.SQRT2:0
    const warningTime=Math.min(time,Math.max(.5,.22+walk/222))
    return w.markDanger(e,kind,p,time,r,{source:e,noChill:true,damage:c.step===c.count-1?17:12,
      tip:c.name+' · '+c.label+'，'+tip,warningTime,...props})
  }
  cast({w,e,h,c,axis,delay,mark})
  const release=w.marks[before]?.duration??0
  const m=e.motion
  m.previousRelease=m.releaseAt
  m.castAt=w.time
  m.releaseAt=w.time+release
  e.timer=delay+1
}

function dragon({w,e,h,c}){
  const a=c.step?direction(e,h):c.angle
  for(let i=0;i<14;i++)w.orb(e,a+i*TAU/14,'fire',178,10,{life:2.2})
  w.emit('fire')
}
function fire({h,mark}){
  mark('blast',h,74,'红圈亮起就离开原地。')
}
function pursuit({w,delay,mark}){
  mark('blast',aimAhead(w,w.tier?delay*178:0),71,'看清第二团火的位置再转向。')
}
function cutAcross({axis,h,mark}){
  mark('fissure',h,44,'沿剑气的垂直方向穿出。',{a:axis+quarter,length:490,blade:true})
}
function rain({w,c,h}){
  // Parallel streams start upstream, with a two-stride opening on each side.
  const a=direction(h,center)+quarter*c.side
  for(const i of [-3,-2,-1,0,1,2,3]){
    const p=point(h,a+quarter,i*121)
    for(const back of [206,301]){
      w.orb(w.boss,a,'shadow',c.final?325:272,10,{origin:point(p,a,-back),life:1.6})
    }
  }
  w.emit('rain')
}
function flanks({h,c,axis,mark}){
  c.axis=axis
  c.mid=pos(h)
  for(const sign of [-1,1]){
    mark('fissure',point(h,axis+quarter,sign*131),73,'沿中缝走，别撞上两侧剑气。',
      {a:axis,length:500,blade:true,flank:sign})
  }
}
function middle({c,mark}){
  mark('fissure',c.mid,52,'中缝会被封住，向侧面闪开。',{a:c.axis,length:560,blade:true})
}
function fan({w,e,h}){
  const a=direction(e,h)
  for(let j=-3;j<=3;j++)w.orb(e,a+j*.31,'shadow',210,11,{life:1.65})
  w.emit('whirl')
}
function greatSword({h,mark,w}){
  mark('blast',h,107,'等重剑锁定后再走出剑印。',{great:true})
  w.emit('rumble')
}

// Anchor the second cross and fire core to the first warning. These attacks
// close the previous opening instead of following players out of it.
function cross(s,a,blade=false){
  const {h,c,mark}=s
  c.pivot=pos(h)
  c.rotation=a
  c.blade=blade
  mark('cross',h,35,'沿两道剑光之间斜走。',{a,length:470,blade})
}
function iceCross(s){cross(s,direction(s.e,s.h)+.55)}
function swordCross(s){cross(s,s.axis)}
function rotate({c,mark}){
  mark('cross',c.pivot,39,'走回刚刚亮过的剑路。',{a:c.rotation+c.side*quarter/2,length:470,blade:c.blade,spin:c.side})
}
function turnCross(s){
  const {c,h,axis,mark}=s
  const a=axis+c.side*quarter/2
  mark('cross',h,34,'剑阵旋转半格，沿空隙前进。',{a,length:450,spin:c.side,blade:c.final})
}
function outer({h,c,mark}){
  c.pivot=pos(h)
  mark('ring',h,168,'收步站进火环内侧。',{width:65})
}
function core({c,mark}){
  mark('blast',c.pivot,79,'火环消失后离开圆心。')
}
function iceLine({h,axis,mark,w,c}){
  const a=w.tier?axis+(w.tier===3?c.side*.25:0):c.rotation
  mark('fissure',h,36,'向冰线的侧面走，别沿着线跑。',{a,length:470})
}
function opening({mark,h}){
  mark('gap',h,355,'向场心的青色缺口走出冰火阵。',{a:direction(h,center),warningTime:.7})
}
function walls({h,c,mark}){
  const a=direction(h,center)
  c.activateWalls=[-1,1].map(sign=>mark('fissure',point(h,a+quarter,sign*149),34,
    '冰墙会持续到冰刺落下，留在墙间或瞬步穿墙。',{a,length:260,wall:true,damage:8}))
}
function spikes({h,mark}){
  mark('blast',h,63,'沿冰墙方向离开冰刺。',{ice:true})
}
function constrict({h,mark}){
  mark('ring',h,131,'火环收缩，向内收步或冲出外圈。',{width:64,shrink:true})
}
function freeze({e,mark}){
  mark('blast',e,110,'离开剑仙突进后的落点。',{ice:true})
}

// Keep a copy of the telegraphed segment, never the mutable boss position.
// The tip extends beyond the hero, with both ends inside the arena.
function rush({e,h,c,delay,mark,w},offset){
  const a=direction(e,h)+offset
  const from=pos(e)
  const end=point(e,a,Math.min(dist(e,h)+173,1640))
  const size=dist(end,center)
  if(size>RADIUS+25){
    end.x*=(RADIUS+25)/size
    end.y*=(RADIUS+25)/size
  }
  const angle=direction(e,end),length=dist(e,end)/2
  const path={...point(e,angle,length),a:angle,length,from,end}
  e.brace=delay
  c.paths.push(path)
  mark('swoop',path,51,'看剑尖朝向，从侧面走出剑路。',{...path,damage:15,blade:true})
  w.emit('glide')
}
function dash(s){rush(s,0)}
function diagonal(s){
  const bend=Math.atan2(40,Math.max(dist(s.e,s.h),60))
  const side=s.w.tier===3?Math.sign(Math.sin(s.axis-direction(s.e,s.h)))||s.c.side:s.c.side
  rush(s,side*bend)
}
function horizontal(s){
  const {e,h,c}=s
  let a=c.paths[0].a+quarter*c.side
  if(dist(point(h,a,-190),center)>RADIUS)a+=Math.PI
  warp(s.w,e,point(h,a,-190))
  dash(s)
}
function wave(mark,path,tip,props={}){
  mark('fissure',path,39,tip,{a:path.a,length:path.length,from:path.from,returning:true,blade:true,...props})
}
function returnCut({w,e,delay,mark}){
  e.brace=delay
  const target=aimAhead(w,w.tier?Math.min(delay*125,108):0)
  const a=direction(e,target),length=Math.min(830,dist(e,target)/2+100)
  wave(mark,{...point(e,a,length),a,length,from:pos(e)},'剑仙转身时变向，横穿剑路。',
    {damage:16,r:46})
}
function lightPaths({c,w}){
  c.recalling=true
  c.shades=c.paths.map(p=>p.from)
  w.emit('phantom')
}
function recallFirst({c,mark}){
  wave(mark,c.paths[0],'金线变红时离开第一道剑路。',{replay:0})
}
function recallPair({c,mark}){
  for(const i of [1,2])wave(mark,c.paths[i],'第二、三道剑路会同时回斩，避开交点。',{replay:i})
}
function drawSword({mark,e,h,w}){
  const d=dist(e,h)
  mark('ring',e,Math.max(107,d), '看清剑环，向内收步或离开外缘。',{width:53,blade:true})
  w.emit('swords')
}

function summon({c,w,h}){
  c.mirage=!c.final
  const a=direction(h,center)
  c.shades=[-1,1,0].map(i=>point(h,a+i*1.17,168))
  // On extreme, the shade nearest the predicted exit cuts first.
  const target=aimAhead(w,110)
  c.rightFirst=w.tier===3&&dist(target,c.shades[1])+12<dist(target,c.shades[0])
  w.emit('phantom')
}
function shadeCut({mark,h,c},i,lag=0){
  const from=c.shades[i],a=direction(from,h),length=dist(from,h)/2+104
  wave(mark,{...point(from,a,length),a,length,from},'亮剑的分身会出手，向剑路两侧走。',
    {shade:i,lag,warningTime:c.mirage&&c.step===7?.68:.5})
}
function leftShade(s){
  if(s.c.rightFirst)s.c.label='右影'
  shadeCut(s,s.c.rightFirst?1:0)
}
function rightShade(s){
  if(s.c.rightFirst)s.c.label='左影'
  shadeCut(s,s.c.rightFirst?0:1)
}
function reveal({w,e,h,c,mark}){
  const p=c.shades[2]
  warp(w,e,p)
  mark('blast',p,101,'远离现身剑印。',{blade:true})
  w.emit('phantom')
}
function converge(s){
  for(let i=0;i<3;i++)shadeCut(s,i)
}
function shadowRush(s){
  summon(s)
  shadeCut(s,s.c.rightFirst?1:0)
  shadeCut(s,s.c.rightFirst?0:1,.34)
}
function lastSword({w,h,mark,c}){
  c.shades=null
  const q=point(h,direction(h,center)+.45*c.side,141)
  q.r=84-w.tier*5
  const damage=32*(w.tier===3?1.2:1)
  mark('sanctuary',q,q.r,'沿金色箭头进入唯一的生门。',{refuge:q,route:[q],pulse:0,finalSword:true,damage})
  w.emit('rumble')
}
