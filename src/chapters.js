import {updateGate} from './gate-combos.js'
import {aimAhead} from './motion.js'
import {bossLeg,hydrate} from './campaign.js'
import {fortunesFor} from './fortunes.js'
import {wavePlan} from './tides.js'
import {point,dist,pos,TAU,direction,clamp} from './geometry.js'
import {gateRadius,windCover,windCoverRadius} from './regions.js'
import {bossFollowWarning,swallowWarning} from './difficulty.js'

const center={x:0,y:0}
export function setupChapter(w,r){
  w.run=r
  hydrate(w,r.build)
  const i=r.index,boss=bossLeg(r)
  w.level=r.level
  w.kills=r.kills
  w.rerolls=r.rerolls
  w.seal=r.seal
  w.stage=boss?9:i
  w.wave=boss?3:r.leg
  w.packTimer=6
  w.hazardAt=10
  w.hazardCount=w.eliteIndex=0
  // Existing checkpoints store a single choice as 0 or 1. Only this boss
  // checkpoint carries the pair, so a retry keeps it and a new map drops it.
  const options=fortunesFor(r)
  const chosen=boss&&r.fortune==='both'?options:[options[r.fortune]].filter(Boolean)
  w.fortune=chosen[0]?.[0]
  w.extraFortune=chosen[1]?.[0]
  if(boss&&chosen[0]?.[2]){
    w.guardianArts=chosen.map(([,,key,period],i)=>({key,period,timer:i?'guardianArt2':'guardianArt'}))
  }
  const h=w.hero
  if(w.swordPath)h.maxhp=Math.round((h.maxhp+(w.lv[11]?25:0))*(w.dan==='blood'?.8:1))
  if(w.school==='body'&&w.lv[11])h.maxhp+=35
  if(w.school==='phoenix'&&w.lv[13])h.maxhp=Math.round(h.maxhp*.85)
  h.hp=clamp(r.hp??h.maxhp,1,h.maxhp)
  h.ult=r.ult??0
  h.ultExtra=r.ultExtra??0
  if(w.swordPath&&w.lv[10])w.plant()
  if(r.shield)w.shield(r.shield,12)
  if(i===3||i===5||i===7){
    w.stones=Array.from({length:4},(_,j)=>({...point(center,j*TAU/4+.56,250),hp:w.hasFortune('固碑')?2:1}))
  }
  if(i===4){w.footprints=[];w.sampleAt=0}
  if(i===6&&!w.seal)w.gates=[{x:-170,y:0,role:1,hold:0},{x:170,y:0,role:2,hold:0}]
  if(boss){
    w.spawn(5,-Math.PI*.66,290)
    w.boss.timer=1.9
    if(i===4){w.barrier=1300;w.proofs=0}
    if(i>=8){
      w.trial={index:8,hits:[],saved:r.bolts+Number(w.hasFortune('引霆'))}
      if(w.hasFortune('守一')||w.hasFortune('雷衣'))w.shield(i===9?45:35,3600)
    }
    if(i===9)w.form=0
  }else if(i===8){
    w.trial={index:-1,hits:[],saved:0}
    w.heart=true
  }else{
    w.tide=wavePlan(w)
    w.xp=r.xp??0
    // Four compact groups fit in the opening view with clear lanes between them.
    for(let j=0;j<4;j++){
      const angle=(j+.5)*TAU/4+(j%2?-.1:.1)
      w.spawnGroup(w.tide.opening,angle,295+15*(j%2))
    }
  }
}

function charge(w,e,a,d){
  const length=Math.min(490,d/2+90)
  e.brace=e.warningScale
  return w.markDanger(e,'swoop',point(e,a,length),e.brace,52,{a,length,source:e,damage:18})
}
function echoTrail(w,source,inward=false){
  const trail=w.footprints,scale=source?.warningScale??1
  const delay=scale+(w.hasFortune('澄心')?.5:0),spacing=(inward?.44:.27)*scale
  for(const [j,p] of trail.entries()){
    const step=inward?Math.min(j,trail.length-1-j):j
    w.markDanger(source,'blast',p,delay+step*spacing,86,{echo:true,damage:12})
  }
  if(source?.type===5&&w.tier>=2&&trail.length&&!inward){
    w.enemyAfter(delay+(trail.length-1)*spacing,()=>w.markDanger(source,'blast',trail[0],delay,86,{echo:true,damage:12}))
  }
  w.footprints=[]
}
function sweeping(w,source){
  const boss=source?.type===5,scale=source?.warningScale??1
  const p=pos(w.hero),a=w.time*.7,r=boss&&w.tier?125:103
  const first=w.markDanger(source,'fissure',p,1.5*scale,r,{length:1750,a,cover:true})
  if(boss&&w.tier>=2)w.enemyAfter(first.duration,()=>w.markDanger(source,'fissure',p,1.26*scale,r,{length:1750,a:a+Math.PI/2,cover:true}))
  if(!first.hideWarning)w.tell('剑潮 · 靠近剑碑避险')
}
export function chapterTerrain(w,source){
  // The same attacks also occur as periodic hazards with no caster.
  const delay=1.45*(source?.warningScale??1)
  switch(w.region.id){
    case 'tomb':sweeping(w,source);break
    case 'mirror':echoTrail(w,source);break
    case 'cliff':w.markDanger(source,'fissure',w.hero,delay,40,{a:w.flowAngle+Math.PI/2,length:590});break
    case 'prison':w.markDanger(source,'cross',w.hero,delay,40,{a:w.time,length:375});break
    case 'tide':w.markDanger(source,'gap',w.hero,delay,185,{a:direction(w.hero,center)});break
  }
}

function spray(w,e,a,count,element='shadow',origin=e,skip=0){
  for(let j=skip;j<count;j++)w.orb(e,a+j*TAU/count,element,178,12,{origin})
}
function feathers(w,e,again){
  const cover=w.stones.map(p=>windCover(p,w.flowAngle))
  const index=cover.reduce((best,p,j)=>dist(p,w.hero)<dist(cover[best],w.hero)?j:best,0)
  const cast=p=>spray(w,e,direction(e,p),17,'feather',e,1)
  cast(cover[index])
  if(again){
    // Don't switch the wind underneath a marked shelter.
    const next=cover[(index+1)%4]
    const delay=2.05*e.warningScale
    w.windHold=w.time+delay+.5
    w.wingTarget=next
    w.enemyAfter(delay,()=>{cast(next);w.wingTarget=null})
  }
}
function reinforce(w,e,extra){
  const chains=1.88*e.warningScale
  for(const role of [1,2]){
    if(role===w.seal)continue
    const side=w.tier>=2?(role===1?Math.PI:0):(role-1)*Math.PI
    for(let j=0;j<(w.hasFortune('镇妖')?1:2);j++)w.spawn(role,side+.2*j,305)
    if(w.tier>=2){
      const gate=w.gates?.find(g=>g.role===role)??{x:role===1?-170:170,y:0}
      const chain={noChill:true,gate:role}
      if(w.tier===3){
        const target=aimAhead(w,192),a=direction(gate,target),length=dist(gate,target)/2+72
        w.markDanger(e,'fissure',point(gate,a,length),chains,38,{...chain,a,length,warningTime:bossFollowWarning,
          tip:'妖门锁链 · 锁链从未封的门中刺出，横移离开锁链。'})
      }else w.markDanger(e,'fissure',gate,chains,38,{...chain,length:225,a:Math.PI/2,
        tip:'妖门锁链 · 避开门前直线，提前封住一侧阵眼。'})
    }
  }
  if(extra){
    const p=pos(e),r=Math.max(150,dist(e,w.hero))
    const opening=w.seal?(w.seal===1?Math.PI:0):direction(p,center)
    w.enemyAfter(chains,()=>w.markDanger(e,'ring',p,1.28*e.warningScale,r,{width:43,opening,tip:'狱火环 · 从缺口穿过，或退入内圈。'}))
  }
}
export function chapterCast(w,e,a,d){
  const turn=e.salvo++,h=w.hero,scale=e.warningScale
  const extra=w.tier===3&&e.hp<=e.maxhp/2
  switch(w.region.id){
    case 'tomb':
      if(turn%2===0){
        const lane=charge(w,e,a,d)
        if(w.tier===3)w.enemyAfter(lane.duration+.5,()=>{
          if(e.stun>0)return
          w.markDanger(e,'fissure',aimAhead(w,93),1.12*scale,53,{a:a+Math.PI/2,length:455,cover:true,
            warningTime:bossFollowWarning,tip:'横扫 · 引白虎撞碑打断横扫，或进入剑碑的青圈。'})
          if(extra)w.markDanger(e,'fissure',lane,1.12*scale,64,{a,length:lane.length,cover:true,warningTime:bossFollowWarning,
            tip:'残锋 · 引白虎撞碑，或远离上一条冲撞路径。'})
        })
      }else sweeping(w,e)
      return 3.25
    case 'mirror':
      echoTrail(w,e,extra&&turn%2===0)
      if(w.tier===3)w.enemyAfter(scale,()=>{
        const grace=w.hasFortune('澄心')?.5:0
        w.markDanger(e,'blast',aimAhead(w,126),.64+grace,78,{echo:true,damage:12,warningTime:bossFollowWarning+grace,
          tip:'镜花 · 前方残影亮起时向侧面拐，原路折返会踩到旧脚印。'})
      })
      if(turn%2)spray(w,e,a,10)
      // Both the trail and its repeat receive the full half-second blessing.
      return w.tier>=2&&w.hasFortune('澄心')?4.05:3.75
    case 'cliff':
      if(turn%2&&w.tier>=2)feathers(w,e,extra)
      else if(turn%2)spray(w,e,a,13,'feather')
      else charge(w,e,a,d)
      if(w.tier===3)w.enemyAfter(turn%2 ? .62 : scale+.44,()=>{
        // Keep both the wind and its shelters fixed until the blade passes.
        const delay=.64
        w.windHold=Math.max(w.windHold||0,w.time+delay+.03)
        w.markDanger(e,'fissure',aimAhead(w,110),delay,53,{a:(w.flowAngle??0)+Math.PI/2,length:545,
          windBlade:true,noChill:true,warningTime:bossFollowWarning,tip:'风刃 · 顺风离开刃线，或躲进石柱背风的青圈。'})
      })
      return 3.1
    case 'prison':
      if(turn%2&&w.tier===3){
        const exit=w.seal?{x:w.seal===1?-170:170,y:0}:center
        w.markDanger(e,'ring',h,1.4*scale,156,{width:41,opening:direction(h,exit),warningTime:bossFollowWarning,
          tip:'锁魂环 · 留在内圈，或沿青色缺口穿出。'})
      }else if(turn%2)w.markDanger(e,'ring',e,1.4*scale,Math.max(85,d),{width:45})
      else w.markDanger(e,'cross',h,1.32*scale,45,{a:a+.35,length:580})
      if(turn%(w.tier?2:3)===0)reinforce(w,e,extra)
      return 2.85
    case 'tide':
      if(turn%2===0){
        const lane=charge(w,e,a,d)
        // Only the wind-up scales. The dive still needs .44 s to reach the reef.
        const launch=w.time+lane.duration
        e.swallow=launch+.6
        e.wake=extra
        if(w.tier>=2)w.turnTide=launch+.46
      }else{
        spray(w,e,a,12,'ice')
        if(w.tier===3)w.enemyAfter(.65,()=>{
          w.markDanger(e,'fissure',aimAhead(w,100),.67,48,{a:(w.flowAngle??direction(h,center))+Math.PI/2,length:405,
            noChill:true,warningTime:bossFollowWarning,tip:'横浪 · 冰弹过后顺潮穿过浪线，别沿浪线跑。'})
        })
      }
      return 3.6
    case 'storm':
      if(turn%2===0){
        const p=pos(h),follow=1.12*scale
        const cross=w.markDanger(e,'cross',p,1.2*scale,52,{a,length:600})
        if(w.tier===3){
          cross.warningTime=bossFollowWarning
          cross.tip='十字雷 · 从两条雷线之间斜穿出去，再看追雷落点。'
        }
        if(w.tier>=2)w.enemyAfter(cross.duration,()=>{
          if(w.tier===3&&turn%4===2){
            w.markDanger(e,'blast',aimAhead(w,98),follow,76,{warningTime:bossFollowWarning,
              tip:'追雷 · 十字消失后雷会落在去路上，及时转向。'})
          }else w.markDanger(e,'blast',p,follow,91,{tip:'追雷 · 十字消失后不要回到交点。'})
        })
        if(extra)w.enemyAfter(cross.duration+follow,()=>spray(w,e,a,7,'shadow',p))
      }else{
        w.markDanger(e,'blast',h,1.1*scale,101)
        const ring=w.markDanger(e,'ring',h,1.8*scale,215,{width:44})
        if(w.tier===3){
          ring.warningTime=bossFollowWarning
          ring.tip='雷环 · 躲过脚下的雷击后收步，留在雷环内侧。'
        }
        spray(w,e,a,w.tier?12:10)
      }
      return 2.7
  }
}

export function chapterField(w,dt){
  const i=w.run.index,h=w.hero,b=w.boss,t=w.time
  if(i===4&&t>=w.sampleAt){
    w.sampleAt=t+.62
    w.footprints.push(pos(h))
    if(w.footprints.length>(b&&w.tier?7:6))w.footprints.shift()
  }
  if(w.gates&&!w.seal){
    for(const gate of w.gates){
      gate.hold=dist(gate,h)<gateRadius?gate.hold+dt:0
      if(gate.hold>=1){
        w.seal=gate.role
        w.fxAt('seal',gate,.55,'#ffd16b',115)
        w.marks=w.marks.filter(m=>m.gate!==w.seal)
        w.tell((gate.role===1?'追兵':'妖师')+'之门已封')
        w.emit('learn')
      }
    }
  }
  if(i===5||i===7){
    const wind=i===5,period=wind&&b&&w.tier?5:6
    if(w.turnTide&&t>=w.turnTide){
      w.flowOffset=((w.flowCycle||0)+1)*period-t
      w.turnTide=null
    }
    // Keep the announced direction stable until the charge finishes.
    if(w.windHold>t||w.turnTide)w.flowOffset=(w.flowOffset||0)-dt
    const clock=t+(w.flowOffset||0)
    const cycle=w.flowCycle=Math.floor(clock/period)
    w.flowPhase=clock%period
    w.windShift=wind&&b&&w.tier&&w.flowPhase>=period-1&&!w.wingTarget&&!(w.windHold>t)
    w.flowAngle=wind?cycle*Math.PI*.67:direction(h,center)+(cycle%2?Math.PI:0)
    w.sheltered=wind&&w.stones.some(stone=>dist(windCover(stone,w.flowAngle),h)<windCoverRadius)
    const slack=w.sheltered||w.flowPhase<1||(!wind&&b?.combo?.step>0&&w.turnTide)
    const force=(wind?82:93)*dt*(slack?0:1)*(w.hasFortune(wind?'定风':'分水')?.3:1)
    Object.assign(h,point(h,w.flowAngle,force))
  }
  if(!b)return
  if(b.charge&&w.stones&&i!==5){
    const rock=w.stones.find(p=>p.hp&&dist(p,b)<86)
    if(rock){
      rock.hp--
      b.charge=null
      b.combo=null
      b.swallow=null
      w.turnTide=null
      b.stun=w.hasFortune('惊涛')?3.6:1.6
      w.fxAt('stoneImpact',rock,.62,i===3?'#65ffdc':'#5fcaff',142,{broken:!rock.hp})
      w.tell('撞击 · 镇守僵直')
      if(!rock.hp&&w.hasFortune('碎玉'))w.hit(b,b.maxhp*.08,'#ffcd76',{exact:true})
    }
  }
  if(b.swallow&&t>=b.swallow){
    b.swallow=null
    const p=pos(w.tier===3?h:b),a=direction(p,center)
    const gap=w.markDanger(b,'gap',p,1.7*b.warningScale,w.tier?342:300,{a,damage:23})
    if(w.tier===3)Object.assign(gap,{warningTime:swallowWarning,tip:'吞噬 · 把玄鲲引向礁石，或沿青色缺口朝场心走。'})
    if(b.wake)w.enemyAfter(gap.duration,()=>{
      for(const side of [-1,1])w.markDanger(b,'blast',point(p,a+side*.58,250),1.21*b.warningScale,89,{tip:'余浪 · 沿缺口正中撤离，或引玄鲲撞礁。'})
    })
    if(!gap.hideWarning)w.tell('吞噬 · 沿缺口撤离')
  }
  if(i===9)updateGate(w,b)
}

export function chapterDamage(w,e,total){
  if(e!==w.boss)return total
  if(w.barrier){
    if(w.stats.links>=(w.hasFortune('问心')?1:2))w.barrier=0
    else{
      const blocked=Math.min(total,w.barrier)
      w.barrier-=blocked
      total-=blocked
    }
    if(!w.barrier)w.tell('魔障已破')
  }
  if(w.hasFortune('破冰')||w.hasFortune('问剑'))total=Math.round(total*1.15)
  // The oath ends with the ninth cut. Even a single lethal hit can start it.
  if(w.form!==undefined&&!w.gateSpent)total=Math.min(total,Math.max(0,e.hp-1))
  return total
}
