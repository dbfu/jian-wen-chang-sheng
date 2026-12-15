import {TAU,RADIUS,WAVE,point,pos,dist,roll,direction} from './geometry.js'
import {terrain,confineUnit} from './encounters.js'
import {inDanger,waves,regionById} from './regions.js'
import {wavePlan} from './tides.js'
import {prepareTrial,trialStep as prepareCounter,consumeCounter} from './school-combat.js'
import {advanceStorm,stormMark,stormSequence} from './tribulation.js'

const eliteWaves=[[ ],[],[1],[24],[19],[],[5,22],[6,16]]
const instantDemonCast=id=>['punish','reflection','barrier','guard'].includes(id)
function nearby(w,range){
  const h=w.hero
  const a=Math.hypot(h.x,h.y)>RADIUS-range?direction(h,{x:0,y:0})+roll(-.7,.7):roll(0,TAU)
  const p=point(h,a,range)
  confineUnit(w,p,RADIUS-36)
  return p
}
function clearField(w){
  w.foes=[]
  w.shots=[]
  w.marks=[]
  w.gems=[]
  w.quarry=null
  w.omen=w.threat=w.goldArea=null
  w.zones=w.zones.filter(z=>z.kind==='frost')
}
export function enterStage(w,stage){
  w.stage=stage
  w.wave=Math.min(3,Math.floor(stage/3))
  w.packTimer=6
  w.spawnTimer=.45
  w.eliteIndex=0
  w.omen=null
  w.attempted=false
  w.hazardAt=w.time+12
  if(stage===9){
    clearField(w)
    w.spawn(5,null,350)
    w.boss.timer=2.6
    w.emit('phase')
    w.tell(w.region.boss+' · 降世')
    return
  }
  w.breakthrough(stage)
  if(stage<8)w.tide=wavePlan(w)
  if(stage===5){
    for(const e of w.foes)if(e.type===4)e.hp=0
    const e=w.spawn(4,null,310)
    e.demon=true
    // The trial mimics the player's spells in the spirit butterfly's form.
    e.skin=regionById('mirror').art+5
    e.motion.delayedCast=!instantDemonCast(w.primary.id)
    e.size=130;e.hp=e.maxhp=3600;e.timer=1.4;e.damage=12
    w.demon=e
    w.proofs=0
    w.marks=w.marks.filter(m=>m.kind==='bolt')
  }
  if(stage===8){
    clearField(w)
    w.trial={index:-1,hits:[],saved:0}
    w.emit('rumble')
  }
}

export function castDemon(w,e,a){
  const id=w.primary.id,h=w.hero
  const delay=1.2*e.warningScale
  const mark=(p,kind,r,extra={})=>w.marks.push({...pos(p),kind,r,delay,duration:delay,damage:13,source:e,...extra})
  e.motion.releaseAt=w.time+delay
  if(instantDemonCast(id)){
    e.motion.releaseAt=w.time
    for(let j=-1;j<=1;j++)w.orb(e,a+j*.28,'shadow',175,10)
  }else if(['furnace','lotus','prison','shatter'].includes(id)){
    mark(h,'blast',103)
    mark(h,'ring',198,{width:28})
  }else{
    mark(h,'swoop',53,{a:['chain','cross','winter'].includes(id)?a+Math.PI/2:a,length:375,phantom:true})
  }
  return 3.4
}
export function finishDemon(w,won){
  const e=w.demon
  if(!e)return
  e.hp=0
  w.demon=null
  w.marks=w.marks.filter(m=>m.source!==e)
  w.shots=w.shots.filter(s=>s.source!==e)
  w.fxAt('explosion',e,.55,'#c494ff',156)
  w.heart=won
  w.tell(won?'破心魔 · 得护心':'心魔消散')
  w.emit(won?'learn':'whirl')
}

function regionalMark(w,n){
  const h=w.hero
  const base={...pos(h),kind:'blast',r:n<6?94:115}
  if(n>=3&&n<=5){
    // All patterns have a safe point less than a second's walk towards the arena centre.
    const a=direction(h,{x:0,y:0})
    if(w.region.id==='frost')Object.assign(base,{kind:'cross',a:a+Math.PI/4,r:45,length:545})
    else if(w.region.id==='altar')Object.assign(base,{kind:'gap',a:a+roll(-1.2,1.2),r:155})
    else if(n%2)Object.assign(base,point(h,a,141),{kind:'ring',r:141,width:49})
  }
  return {...base,n,delay:1.5,duration:1.5,damage:12+3*Math.floor(n/3)}
}
function lockThunder(w,n){
  const storm=w.region.id==='storm'
  w.threat=storm?stormMark(w,n):regionalMark(w,n)
  prepareTrial(w,w.threat)
  w.emit(storm?'gatherThunder':'chime')
}
function strike(w,m){
  const contact=inDanger(m,w.hero)
  const counter=!m.optional&&consumeCounter(w,m)
  const lost=contact&&!counter?w.hurt(m.damage,null,!m.optional,'thunder'):0
  const safe=!lost&&!m.failed
  const ring=m.kind==='ring'&&!counter
  const target=ring?point(m,direction(m,w.hero),m.r):counter&&(m.altar||m.core)||m
  const life=m.pulse?.2:.34
  const size=ring?Math.min(90,m.width):m.refuge?48:Math.min(120,m.r)
  w.fxAt('bolt',target,life,'#dec3ff',size,{seed:roll(1,5000)})
  if(!counter){
    for(const mark of m.extra?[m,m.extra]:[m]){
      if(mark.refuge)w.fxAt('skyfall',mark.refuge,m.last?.42:.18,'#cf9aff',mark.refuge.r,{floor:true})
      else if(mark.kind!=='blast')w.fxAt('enemyImpact',mark,life,'#b157ff',mark.r,{floor:true,mark,region:'storm',trial:true})
    }
  }
  w.shake=Math.max(w.shake,m.last||!m.pulse?6:2)
  w.emit(m.n===8&&m.last?'skyfall':m.pulse?'echoThunder':'bolt')
  w.threat=null
  if(w.mode!=='play')return
  for(const e of w.foes){
    const guided=w.goldArea&&dist(m,w.goldArea)<=w.goldArea.r&&dist(e,m)<330
    if(inDanger(m,e)||guided||counter&&m.altar&&dist(m.altar,e)<270)w.hit(e,210,'#dbbcff')
  }
  w.goldArea=null
  if(m.optional){
    w.earnedOmen=safe
    if(safe){w.stats.omens++;w.tell('引雷成功 · 破境回气')}
  }else if(m.next){
    w.threat=m.next
    w.threat.failed=!safe
  }else{
    const t=w.trial
    t.hits.push(safe)
    if(t.hits.length%3===0&&t.hits.slice(-3).filter(Boolean).length>=2){
      t.saved++
      w.tell('蓄雷 × '+t.saved)
    }
  }
}
// Retire enemies without hit(), kill rewards or drops. The painter keeps
// their final poses until the outward wave has passed every one of them.
export function clearWave(w){
  const mobs=w.foes.filter(e=>e.type!==5&&e.hp>0)
  for(const e of mobs)e.hp=0
  w.foes=w.foes.filter(e=>e.hp>0)
  w.quarry=null
  if(w.mode==='waypoint'||w.mode==='won'){
    w.shots=[];w.marks=[];w.gems=[]
    w.omen=w.threat=w.goldArea=null
  }
  if(mobs.length||w.mode==='waypoint')w.emit('sweep',mobs)
}

function trialStep(w){
  const t=w.trial,s=w.elapsed
  const combos=w.region.id==='storm'&&stormSequence(w.tier).combos
  const n=combos?combos.findLastIndex(c=>s+1e-7>=c.start):Math.floor((s+1e-7)/4)
  if(n>=9)return
  const elapsed=s-(combos?combos[n].start:n*4)
  if(n!==t.index){
    t.index=n
    if(n%3===0){
      if(n&&w.run)clearWave(w)
      else w.foes=[]
      for(let i=0;i<3;i++)w.spawn(3,i*TAU/3+n,300).spirit=true
    }
    if(n>=6&&w.region.id!=='storm')w.goldArea={...nearby(w,160),r:94}
  }
  if(n%3===1&&elapsed+1e-7>=2&&t.refill!==n){
    t.refill=n
    if(!w.foes.length)w.spawn(3,null,270).spirit=true
  }
  if((combos||elapsed+1e-7>=2)&&t.hits.length===n&&!w.threat)lockThunder(w,n)
}

function tide(w,dt){
  const n=w.stage,s=w.elapsed
  if(n===5&&s>=18&&w.demon)finishDemon(w,false)
  if(s>=29&&!w.attempted){
    w.omen={...nearby(w,173),r:54,hold:0}
    w.attempted=true
  }
  if(w.omen){
    const p=w.omen
    p.hold=dist(p,w.hero)<=p.r?p.hold+dt:0
    if(p.hold>=.4){
      w.threat={...pos(w.hero),kind:'blast',r:88,delay:1.4,duration:1.4,optional:true,damage:12}
      w.emit('chime');w.omen=null
    }else if(s>=32)w.omen=null
  }
  if((!w.run&&n===7&&s>=24)||(w.bossWarning&&s+1e-7>=WAVE-2))return
  if(s>=eliteWaves[n][w.eliteIndex]){
    w.spawn(4)
    w.eliteIndex++
  }
  if(w.region.id!=='altar'&&w.time>=w.hazardAt&&!w.demon&&s<28){
    w.hazardCount++;terrain(w)
    w.hazardAt=w.time+14-w.wave*2
  }
  w.spawnTimer-=dt;w.packTimer-=dt
  const {cap,pack:count,period,group,interval}=w.tide
  if(w.packTimer<=0&&w.foes.length+count<=cap){
    const h=w.hero,prev=h.motion
    const moving=prev.speed>.45&&Math.hypot(h.x-prev.fromX,h.y-prev.fromY)>1
    const flank=w.wave>0&&moving&&!w.demon
    const angle=flank?Math.atan2(h.y-prev.fromY,h.x-prev.fromX):roll(0,TAU)
    const ambush=w.tier&&w.run&&n>=1&&w.run.leg===waves[n]-1&&!w.flanked
    if(ambush)flankingPack(w,angle,count)
    else for(let i=0;i<count;i++){
      // Two fans leave sideways escape lanes. The third act cuts across a circular run.
      const offset=(i-(count-1)/2)*(w.run ? .115 : .23)
      const back=w.wave&&i%2?Math.PI:0
      const reach=flank&&!back?roll(310,375)-35*w.wave:roll(367,469)
      w.spawn(i%2?3:1,angle+offset+back,reach)
    }
    w.packTimer=period
  }
  // Regular reinforcements arrive in two rows. Leave room for a full flank when it is due.
  if(w.spawnTimer>0||w.packTimer<=0)return
  if(w.foes.length+group>cap)return
  const u=Math.random()
  if(w.run){
    // Keep ranged pressure stable when adding melee bodies and extending the later tides.
    const ranged=n===5 ? .05 : n===7 ? .08 : .11
    const type=n&&u<ranged?2:u<.54?1:3
    w.spawnGroup(group,roll(0,TAU),roll(337,435),type)
  }else{
    w.spawn(n&&u<.11?2:u<.54?1:3)
  }
  w.spawnTimer=interval
}

// Replace the first pack of the last wave, leaving one side open.
function flankingPack(w,heading,count){
  w.flanked=true
  const left=heading-Math.PI/2,right=left+Math.PI
  const side=dist(point(w.hero,left,340),{x:0,y:0})<dist(point(w.hero,right,340),{x:0,y:0})?left:right
  let leader=w.foes.find(e=>e.type===4&&e.hp>0)
  if(w.tier>=2&&w.stage>=2&&!leader){
    leader=w.spawn(4,side,345)
    count--
  }
  if(w.tier===3&&w.stage>=3){
    const caster=w.spawn(2,side+.42,342)
    caster.timer=3.5
    leader.support=caster
    count--
  }
  for(let j=0;j<count;j++)w.spawn(3,side+(j-(count-1)/2)*.18,305+36*(j%2))
  w.tell(leader?'精英领队 · 避开侧翼':'妖兽侧袭 · 向空处转移')
}

// Surviving the timer is sufficient. Attacks during retreat still count.
function retreat(w){
  if(!w.retreating){
    w.retreating=true
    w.clearOrbs(w.hero,Infinity)
    w.marks=w.marks.filter(m=>m.kind==='bolt')
  }
  return w.ultTime<=0&&(!w.foes.length||w.time+1e-7>=WAVE+2)
}

// Freeze combat at the boundary until the last gems arrive and any earned
// choices have been resolved. No time, spawns or damage accrue during pickup.
function gathering(w){
  w.gathering=!!(w.gems.length||w.pending)
  return w.gathering
}

export function advanceJourney(w,dt){
  if(w.threat){
    if(!w.threat.optional&&!w.threat.pulse)prepareCounter(w,w.threat,dt)
    if(w.threat.at!==undefined)advanceStorm(w,w.threat)
    else w.threat.delay-=dt
    if(w.threat.delay<1e-7){
      strike(w,w.threat)
      if(w.mode!=='play')return
    }
  }
  if(w.run){
    if(w.stage<8&&w.run.leg+1===waves[w.run.index]&&!w.bossWarning&&w.time+1e-7>=WAVE-4){
      w.bossWarning=true
      w.emit('rumble')
    }
    if(w.stage===9){
      if(w.time>=w.packTimer&&![6,9].includes(w.run.index)){
        w.packTimer+=12
        if(w.foes.length<7)for(let j=0;j<3;j++)w.spawn(j%2?1:3)
      }
    }else if(w.time+1e-7>=(w.stage===8?stormSequence(w.tier).duration:WAVE)){
      if(w.bossWarning&&!retreat(w))return
      if(gathering(w))return
      if(w.earnedOmen)w.heal(8)
      w.mode='waypoint'
      clearWave(w)
      w.emit('bell')
    }else if(w.stage===8)trialStep(w)
    else tide(w,dt)
    return
  }
  const n=Math.min(9,Math.floor((w.time+1e-7)/WAVE))
  if(n!==w.stage){
    if(gathering(w))return
    if(w.earnedOmen){w.heal(8);w.reduce('ult',5);w.earnedOmen=false}
    enterStage(w,n)
  }
  if(n<8)tide(w,dt)
  else if(n===8)trialStep(w)
  else if(w.elapsed>=w.packTimer){
    w.packTimer+=12
    if(w.foes.length<10)for(let i=0;i<4;i++)w.spawn(i%2?1:3)
  }
}
