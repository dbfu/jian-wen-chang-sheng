import {chapterTerrain,chapterCast} from './chapters.js'
import {aimAhead,travelHeading} from './motion.js'
import {startGateCombo} from './gate-combos.js'
import {inDanger,confine,swordCoverRadius,gateWaveColor,windCover,windCoverRadius} from './regions.js'
import {dragonPattern,bossFollowWarning,mobSpeedScale} from './difficulty.js'
import {point,pos,dist} from './geometry.js'
import {beginBossCombo} from './boss-combos.js'

const tau=Math.PI*2

function iceLine(world,caster,p,a,delay=1.18,width=37,length=545){
  world.markDanger(caster,'fissure',p,delay,width,{a,length})
}
function fireRing(world,caster,p,r,delay=1.35,width=37){
  const ring=world.markDanger(caster,'ring',p,delay,r,{damage:16,width})
  if(caster?.type===5&&world.tier===3){
    ring.warningTime=bossFollowWarning
    ring.tip='连环火 · 火环从脚下向外炸开，收步留在内圈。'
  }
}
function volley(world,e,a,n,spread,element,speed,damage,origin=e){
  for(let i=0;i<n;i++){
    const offset=(i-(n-1)/2)*spread
    world.orb(e,a+offset,element,speed,damage,{origin,life:3.45})
  }
}

function dash(e,a,time,speed){
  e.charge={a,time,speed:e.mob?speed*mobSpeedScale:speed}
}

export function terrain(world){
  if(world.region.skins)return chapterTerrain(world)
  const h=world.hero
  if(world.region.id==='frost'){
    iceLine(world,null,h,world.hazardCount*Math.PI*.381)
    world.emit('chime')
  }else if(world.region.id==='ember'){
    // A small center flame followed by a larger ring. Move to the gap
    // between them, run outwards or return to the safe center.
    world.markDanger(null,'flare',h,1.07,66,{damage:12})
    fireRing(world,null,h,186,1.88,34)
    world.emit('rumble')
  }
}

function frostCast(world,e,a,d){
  const boss=e.type===5
  if(e.type===1 && d<260 && d>75){
    e.motion.leapAt=world.time
    dash(e,a,.31,352)
  }
  if(e.type===2){
    volley(world,e,a,3,.29,'ice',181,8)
  }
  if(e.type===4){
    iceLine(world,e,world.hero,a,1.32*e.warningScale,49,325)
    world.emit('chime')
  }
  if(!boss)return
  const furious=e.hp<=.5*e.maxhp
  if(e.salvo%2===0){
    volley(world,e,a,(furious?13:9)+(world.tier?2:0),.215,'ice',213,12)
    if(world.tier===3)world.enemyAfter(.48,()=>{
      // The shard fan asks for lateral movement. Cut across that exit once.
      const heading=travelHeading(world)??a
      world.markDanger(e,'fissure',aimAhead(world,134),.64,37,{a:heading+Math.PI/2,length:315,
        warningTime:bossFollowWarning,tip:'冰墙 · 穿过冰锥后收步，等横刺消退再走。'})
    },e)
    world.emit('chime')
  }else{
    // Two perpendicular paths lock onto the hero's position, not their future path.
    const axis=a+e.salvo*.48,cross=1.25*e.warningScale,diagonal=1.64*e.warningScale
    iceLine(world,e,world.hero,axis,cross)
    iceLine(world,e,world.hero,axis+Math.PI/2,cross)
    if(furious||world.tier>=2)iceLine(world,e,world.hero,axis+Math.PI/4,diagonal,29)
    if(world.tier===3&&furious){
      const center=pos(world.hero)
      world.enemyAfter(diagonal,()=>world.markDanger(e,'blast',center,1.1*e.warningScale,90,{damage:16,tip:'冰心碎裂 · 斜刺后别折返十字中心。'}))
    }
    world.emit('frostcall')
  }
  e.salvo++
  return furious?2.18:2.59
}

function emberCast(world,e,a,d){
  if(e.type===1 && d<247 && d>52)world.markDanger(e,'flare',world.hero,1.16,50,{damage:8})
  if(e.type===2){
    volley(world,e,a,1,0,'fire',148,10)
  }
  if(e.type===3 && d<234){
    e.motion.leapAt=world.time
    dash(e,a,.31,318)
  }
  if(e.type===4){
    fireRing(world,e,e,Math.max(105,Math.min(d,280)),1.34*e.warningScale)
    world.emit('rumble')
  }
  if(e.type!==5)return
  const furious=e.hp<=.5*e.maxhp,scale=e.warningScale
  if(e.salvo%2===0){
    const length=Math.min(475,Math.max(186,d/2+108))
    const mid={x:e.x+Math.cos(a)*length,y:e.y+Math.sin(a)*length}
    e.brace=1.13*scale
    world.markDanger(e,'swoop',mid,e.brace,61,{a,length,source:e,damage:17})
    if(world.tier){
      const start=pos(e),end=point(mid,a,length)
      world.enemyAfter(e.brace,()=>{
        for(const p of [start,end])world.markDanger(e,'flare',p,1.12*scale,76,{damage:13,tip:'余火 · 俯冲后离开俯冲路线两端。'})
      })
    }
    world.emit('screech')
  }else{
    const outer=2.74*scale,center=pos(world.tier===3?world.hero:e)
    fireRing(world,e,center,128,1.16*scale)
    fireRing(world,e,center,274,1.96*scale,42)
    if(furious||world.tier>=2)fireRing(world,e,center,420,outer,43)
    if(world.tier===3&&furious){
      world.enemyAfter(outer,()=>fireRing(world,e,center,274,1.1*scale,42))
    }
    volley(world,e,a,furious?8:6,tau/(furious?8:6),'feather',178,11)
    world.emit('rumble')
  }
  e.salvo++
  if(e.salvo%2===1)return 2.23
  return furious?3.35:2.84
}

export function castEnemy(world,e,a,d){
  if(e.type===5&&world.region.id==='gate')return startGateCombo(world,e,a)
  const marks=world.marks.length,shots=world.shots.length
  if(e.type===5&&world.run)beginBossCombo(world,e,e.salvo)
  const cooldown=attack(world,e,a,d)
  if(e.support?.hp>0){
    const caster=e.support
    e.support=null
    caster.timer=3.8
    world.enemyAfter(.65,()=>{
      const target=point(world.hero,a+Math.PI/2,105)
      world.markDanger(caster,'blast',target,1.25,87,{damage:12,source:caster,tip:'侧翼封路 · 从另一侧撤出。'})
    },caster)
  }
  // The attack pose and the light both release on the first live strike.
  const volley=world.shots.length>shots,first=world.marks[marks]
  if(volley||first||e.type===5)e.motion.releaseAt=world.time+(volley?0:first?.delay??0)
  return cooldown
}

function attack(world,e,a,d){
  if(world.region.skins){
    if(e.type===5)return chapterCast(world,e,a,d)
    if(e.type===2)volley(world,e,a,2,.32,'shadow',170,9)
    if(e.type===4)chapterTerrain(world,e)
    return 3.2
  }
  if(world.region.id==='frost')return frostCast(world,e,a,d)
  if(world.region.id==='ember')return emberCast(world,e,a,d)
  const dragon=e.type===5
  if(dragon&&world.run){
    const pattern=dragonPattern(world.tier,e.salvo++,e.hp<=e.maxhp/2)
    const step=tau/pattern.count
    volley(world,e,a,pattern.count,step,'fire',pattern.speed,11)
    for(const wait of pattern.fires){
      const fire=()=>{
        const intercept=world.tier===3&&wait>0
        // At walking speed the hero covers 165 units in this wind-up.
        if(intercept)world.markDanger(e,'blast',aimAhead(world,165),pattern.delay,70,{damage:13,
          warningTime:bossFollowWarning,tip:'追身落火 · 第二团火亮起时转向，别沿原路继续跑。'})
        else world.markDanger(e,'blast',world.hero,pattern.delay,89,{damage:13})
      }
      if(wait)world.enemyAfter(wait,fire)
      else fire()
    }
    if(pattern.second){
      const center=pos(e)
      if(!world.difficulty.hideBossWarnings)world.secondBreath={...center,at:world.time+pattern.second}
      world.enemyAfter(pattern.second,()=>{
        volley(world,e,a+step/2,pattern.count,step,'fire',pattern.speed,11,center)
        world.emit('fire')
      })
    }
    return pattern.period
  }
  if(e.type===2||dragon){
    volley(world,e,a,dragon?12:1,tau/12,dragon?'fire':'shadow',dragon?211:178,dragon?15:10)
  }
  if(e.type>=4){
    const shots=dragon?5:1
    for(let i=0;i<shots;i++){
      const theta=i*Math.PI/2+e.salvo
      const p=i?{x:world.hero.x+Math.cos(theta)*155,y:world.hero.y+Math.sin(theta)*155}:world.hero
      world.markDanger(e,'blast',p,1.34*e.warningScale,dragon?89:103,{damage:19,smash:!dragon})
    }
    e.salvo+=.45
  }
  if(dragon)return 2.55
}

export function moveEnemy(world,e,dt,a,d,speed){
  let v=speed
  if(e.brace>0){
    e.brace-=dt
    return
  }
  if(e.charge){
    a=e.charge.a
    // A dive must always end at the far edge of the warning, even when
    // the final movement step is shorter than a simulation tick.
    v=e.charge.speed*Math.min(1,e.charge.time/dt)*(e.type!==5&&e.cold>0?.65:1)
    e.charge.time-=dt
    if(e.charge.time<=0)e.charge=null
  }else if(world.region.id==='frost'){
    if(e.type===3)a+=Math.sin(world.time*5.8+e.seed)*.76
    if(e.type===5 && d<315){
      a+=e.salvo%2===0?1.47:-1.47
      v=(d<165?-e.speed:e.speed)*(e.cold>0?.42:1)
    }
  }else if(world.region.id==='ember'){
    if(e.type===2)a+=Math.sin(e.seed+world.time*2)*.57
    if(e.type===3 && d>160)a+=Math.sin(e.seed+world.time*3)*.63
  }
  e.x+=Math.cos(a)*v*dt;e.y+=Math.sin(a)*v*dt
}

export function resolveDanger(world,m){
  if(m.source && m.source.hp<=0)return
  const h=world.hero
  const frost=m.kind==='fissure'
  const covered=m.cover&&world.stones.some(s=>s.hp&&dist(h,s)<swordCoverRadius)||
    m.windBlade&&world.stones.some(s=>dist(h,windCover(s,world.flowAngle))<windCoverRadius)
  if(!covered&&inDanger(m,h)&&h.invincible<=0){
    world.hurt(m.kind==='ring'&&world.hasFortune('避火')?Math.ceil(m.damage/2):m.damage,m.source,false,m)
    if(frost&&!m.cover&&!m.returning&&!m.noChill&&!world.blocked&&!world.hasFortune('暖玉'))h.chill=1.12
  }
  if(m.kind==='swoop'&&!m.phantom){
    m.source.brace=0
    dash(m.source,m.a,.44,2*m.length/.44)
    world.emit('fire')
  }
  if(m.returning){
    const end={x:m.x+Math.cos(m.a)*m.length,y:m.y+Math.sin(m.a)*m.length}
    world.fxAt('line',m.from??m.source,.38,gateWaveColor,52,{to:end,style:'gateWave'})
    world.emit('whirl')
  }
  // Keep the locked geometry, including both arms of a cross and the exit
  // of a whirlpool. Impact sparks are sampled from the same shape at draw time.
  if(m.finalSword){
    world.fxAt('gateFall',m.refuge,.78,'#ffdf9e',m.refuge.r,{floor:true})
    world.flash=.75
    world.shake=11
    world.emit('impact')
    return
  }
  if(m.refuge)world.fxAt('skyfall',m.refuge,.38,world.region.aura,m.refuge.r,{floor:true})
  else world.fxAt('enemyImpact',m,.62,world.region.aura,m.r,{floor:true,mark:m,region:world.region.id})
  world.shake=4
  const shatter=world.region.id==='frost'||m.ice||m.wall||(frost&&!m.noChill)
  world.emit(m.refuge?'skyfall':m.windBlade?'whirl':shatter?'shatter':'blast')
}

export function confineUnit(world,unit,radius){
  confine(unit,radius,world.region.id==='ember')
}
