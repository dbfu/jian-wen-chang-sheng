import {moonEcho} from './arcana.js'
import {groundStrike,blockStrike} from './martial.js'
import {practice,destiny} from './rituals.js'
import {setupChapter,chapterField,chapterDamage} from './chapters.js'
import {wavePlan,killXp} from './tides.js'
import {regionById,phaseTitle,bossHealth} from './regions.js'
import {castEnemy,moveEnemy,confineUnit} from './encounters.js'
import {advanceBossCombo} from './boss-combos.js'
import {motionFor,rememberLocation,followMotion} from './motion.js'
import {advanceGuardianPose} from './guardian-frames.js'
import {TAU,clamp,point,pos,roll,dist,dist2,direction,RADIUS} from './geometry.js'
import {ultimates} from './catalog.js'
import {schoolById,ultimateDuration,bodyStats} from './schools.js'
import {healthBonus,onImpact,onKill,onElement,onUltimate,onFinale} from './school-combat.js'
import {inDanger} from './regions.js'
import {advanceJourney,finishDemon,castDemon,clearWave} from './journey.js'
import {placeZone,stepFields} from './fields.js'
import {Arts} from './arts.js'
import {difficulty,scaleStat,defeatTip,mobSpeedScale,mobDamageScale,bossDamageScale,gateDamageScale,swordScar} from './difficulty.js'
export * from './geometry.js'
export * from './catalog.js'

const stageHealth=[1,1.17,1.35,1.45,1.68,1.9,2,2.4,1,1.8]
const maxMotes=800
// Trial spirits are targets for the thunder mechanic, not ordinary reinforcements.
const isMob=(w,type)=>type<=3&&w.stage!==8
function enemyHealth(w,type,hp){
  if(type===5){
    if(w.run)return scaleStat(bossHealth[w.run.index],w.difficulty.health)
    return Math.round(hp*({altar:2.42,frost:2.56,ember:1.64}[w.region.id]??2.5))
  }
  const scale=stageHealth[w.stage]
  if(type===4)return Math.round(hp*(scale*1.85))
  const base=Math.round(hp*scale)
  return isMob(w,type)?scaleStat(base,w.difficulty.mobHealth):base
}

export class Realm extends Arts {
  hasFortune(name){return this.fortune===name||this.extraFortune===name}
  get phaseIndex(){
    if(this.stage===8)return Math.max(0,Math.floor(this.trial.index/3))
    if(this.gateTrial)return 3
    return this.form??this.wave
  }
  get phase(){return this.stage===8?(this.run?this.region.phases:['追身雷','秘境雷','问道雷'])[this.phaseIndex]:
    phaseTitle(this.region,this.phaseIndex)}
  constructor(onEvent=()=>{},regionId='altar',ultimate=ultimates[0],run=null){
    super()
    this.region=regionById(regionId)
    this.difficulty=difficulty(run?.difficulty)
    this.tier=this.difficulty.tier
    this.ultSkill=schoolById(run?.skill)??ultimate
    this.school=this.ultSkill.id
    this.timers={}
    this.casts=0
    this.emit=onEvent
    this.time=0;this.outro=0;this.wave=0;this.kills=0;this.traceAt=0
    this.hazardAt=16;this.hazardCount=0;this.eliteIndex=0
    this.mode='play';this.shake=0;this.flash=0
    const hp=100+(this.school==='body'?bodyStats.extraHp:0)
    this.hero={x:0,y:0,face:1,chill:0,hp,maxhp:hp,invincible:0,dash:0,ult:0,dx:0,dy:0,
      dashExtra:0,ultExtra:0,ultGuard:false,shields:[]}
    this.hero.motion={...motionFor(this.hero,1),school:this.school}
    if(!this.swordPath)this.nextMoveAt=0
    if(this.school==='body')this.fistPower=0
    this.cooldown=Array(11).fill(0);this.cooldown[0]=.2
    this.foes=[];this.shots=[];this.fx=[];this.motes=[];this.zones=[];this.marks=[];this.gems=[]
    this.freeMotes=[]
    this.spawnTimer=1.25;this.packTimer=8;this.ultTime=0
    if(run)setupChapter(this,run)
    else{
      for(let i=0;i<9;i++)this.spawn(i%3===0?1:3,i*TAU/9+roll(-.14,.14),roll(230,475))
      this.tide=wavePlan(this)
    }
    this.fxAt('seal',this.hero,1.5,this.ultSkill.color,146)
    this.burst(this.hero,this.ultSkill.color,40,310)
  }
  tell(msg){this.message=msg;this.emit('message')}
  enemyAfter(delay,cast,source=this.boss){
    const form=this.form
    this.after(delay,()=>{
      if(!this.retreating&&source.hp>0&&this.form===form&&this.mode==='play')cast()
    },source)
  }
  zone(...args){placeZone(this,...args)}
  fxAt(type,p,life,color,r=1,extra={}){
    this.fx.push({type,x:p.x,y:p.y,life,age:0,color,r,...extra})
  }
  burst(p,color,n,speed){
    const live=this.motes,free=this.freeMotes
    // Reuse expired sparks, including those displaced by a large burst.
    const drop=live.length+n-maxMotes
    if(drop>0)free.push(...live.splice(0,drop))
    for(let j=0;j<n;j++){
      const a=roll(0,TAU),v=speed*roll(.16,1.3),life=roll(.19,.58),size=roll(1,3)
      if(j<n-maxMotes)continue
      const spark=free.pop()||{}
      spark.x=p.x;spark.y=p.y;spark.vx=v*Math.cos(a);spark.vy=v*Math.sin(a)
      spark.life=life;spark.age=0;spark.color=color;spark.size=size
      live.push(spark)
    }
  }
  spawnGroup(count,angle,range,lastType=1){
    // Aim the whole group back into the arena instead of scattering individual spawns at the rim.
    const edge=point(this.hero,angle,range+60)
    if(Math.hypot(edge.x,edge.y)>RADIUS-90){
      angle=direction(this.hero,{x:0,y:0})+roll(-.86,.86)
    }
    const front=Math.ceil(count/2)
    for(let i=0;i<count;i++){
      const back=i>=front
      const row=back?count-front:front
      const offset=(i%front-(row-1)/2)*60
      const reach=range+(back?60:0)
      this.spawn(i===count-1?lastType:i%2?1:3,angle+offset/reach,reach)
    }
  }
  spawn(type,angle,range){
    const h=this.hero
    let pos=point(h,angle??roll(0,TAU),range??roll(450,595))
    if(Math.hypot(pos.x,pos.y)>RADIUS+45){
      const a=Math.atan2(-h.y,-h.x)+roll(-1.38,1.38)
      pos=point(h,a,roll(425,585))
    }
    confineUnit(this,pos,RADIUS+10)
    const [hp,baseSpeed,r,size,damage]=this.region.foes[type-1]
    const maxhp=enemyHealth(this,type,hp)
    const mob=isMob(this,type)
    const speed=mob?baseSpeed*mobSpeedScale:baseSpeed
    const speedScale=type>=4?this.difficulty.eliteSpeed/100:mob?this.difficulty.mobSpeed/100:1
    const e={...pos,type,mob,skin:this.region.art+type,hp:maxhp,maxhp,speed:speed*roll(.9,1.09)*[1,1.08,1.15,1][this.wave]*speedScale,r,size,damage,
      born:this.time,cold:0,frozen:0,seed:roll(0,TAU),timer:roll(1.05,2.6),ward:0,salvo:0}
    e.motion=motionFor(e,pos.x<h.x?1:-1)
    this.foes.push(e)
    this.fxAt('portal',e,.72,type===5?this.region.aura:this.region.portal,size*.61)
    if(type>=4)e.warningScale=(type===5?this.difficulty.bossWindup:this.difficulty.eliteWarning)/100
    if(type===5)this.boss=e
    return e
  }
  // A hidden wind-up still locks its target and resolves on the same combat clock.
  // Only attacks tied to a living source (e.g. a charge) need the separate source field.
  markDanger(caster,kind,p,delay,r,extra={}){
    const fromBoss=caster?.type===5
    const hideWarning=fromBoss&&!!this.difficulty.hideBossWarnings
    const mark={...pos(p),kind,delay,duration:delay,r,damage:15,fromBoss,fromMob:!!caster?.mob,hideWarning,...extra}
    this.marks.push(mark)
    return mark
  }
  cast(action, input={x:0,y:0}){
    if(this.mode!=='play'||this.gathering)return
    const h=this.hero
    if(action==='dash' && this.time>=this.dashUntil&&this.spend('dash',this.dashCost)){
      let a=Math.atan2(input.y,input.x)
      if(!input.x&&!input.y) {
        const e=this.closest()
        a=e?direction(e,h):(h.face>0?0:Math.PI)
      }
      h.dx=Math.cos(a);h.dy=Math.sin(a)
      h.invincible=Math.max(h.invincible,.48);this.dashUntil=this.time+.6;this.startRecall()
      h.motion.dashAt=this.time
      if(this.school==='body')this.landAt=this.time+.15
      if(this.school==='phoenix'&&this.threat&&!this.threat.optional&&!this.threat.pulse&&this.threat.delay<=.5+1e-7&&inDanger(this.threat,h)){
        this.threat.counter=true
      }
      this.burst(h,this.ultSkill.color,15,180)
      this.emit('dash')
    }
    if(action==='ult' && this.ultTime<=0&&this.spend('ult',this.ultSkill.cooldown)){
      const {id,color,radius}=this.ultSkill
      if(this.swordPath&&this.lv[13]||id==='phoenix'&&this.realmStage>=4){
        const hp=h.hp
        h.hp=Math.max(1,Math.ceil(h.hp*.9))
        if(hp>h.hp)this.feedback((this.swordPath?'焚心':'血祭')+' · 气血 −'+(hp-h.hp),'#ff9d76')
      }
      if(this.realmStage>=6)this.manifest()
      h.invincible=Math.max(h.invincible,ultimateDuration);this.ultTime=ultimateDuration
      h.ultGuard=true
      h.motion.ultAt=this.time
      this.ultAt=id==='phoenix'||id==='body'?h:pos(h)
      this.pulseTimer=0;this.finale=false
      if(id==='swords')this.fxAt('heaven',h,2.45,color,radius)
      if(id==='frost')this.zones.push({kind:'frost',x:h.x,y:h.y,r:radius,age:0,life:5})
      onUltimate(this)
      destiny(this)
      this.burst(h,color,68,440)
      this.emit('ult')
    }
  }
  // Single-target casts and homing shots only need the first live target.
  // Strict comparison keeps spawn order on ties and excludes the range boundary.
  closest(origin=this.hero,range=670,skip){
    let best,limit=range*range
    for(const e of this.foes){
      if(e.hp<=0||skip?.includes(e))continue
      const d=dist2(e,origin)
      if(d<limit){best=e;limit=d}
    }
    return best
  }
  nearest(){
    const h=this.hero
    return this.foes.filter(e=>e.hp>0&&dist2(e,h)<670**2).sort((a,b)=>dist2(a,h)-dist2(b,h))
  }
  volley(targets){
    const h=this.hero
    h.motion.castAt=Number.isFinite(h.motion.readyAt)?Math.max(h.motion.readyAt,this.time):this.time
    h.motion.readyAt=Infinity
    const n=this.swordCount
    for(let i=0;i<n;i++){
      const target=i===0&&this.quarry?this.quarry:targets[Math.floor(i/2)%targets.length]
      const a=direction(h,target)
      const sign=i%2===0?-1:1
      const pos=point(h,a+sign*1.98,roll(46,69))
      this.shots.push({...pos,kind:'sword',target,a:a+sign*.98,life:1.5,age:-i*.065,
        speed:880,trail:[],damage:14+5*this.lv[0],first:i===0,charged:i===0&&this.lv[1]>=2})
    }
    this.emit('sword')
  }
  chain(first){
    const nodes=[first]
    let last=first
    for(let i=0;i<3;i++){
      const next=this.closest(last,308,nodes)
      if(!next){
        if(this.lv[1]===3&&first.hp>0){
          this.bolt(first)
          for(let j=i;j<3;j++)this.hit(first,10,'#ad71ff')
        }
        break
      }
      nodes.push(next)
      last=next
    }
    this.fxAt('arc',first,.34,'#dd88ff',1,{nodes:[this.hero,...nodes].map(({x,y})=>({x,y}))})
    for(const target of nodes)this.hit(target,17+this.lv[1]*3,'#ad71ff')
    this.emit('arc')
  }
  ice(p,a,damage,extra={}){
    this.shots.push({kind:'ice',x:p.x,y:p.y,a,life:1.07,speed:566,trail:[],damage,age:0,seen:new Set(),...extra})
  }
  // Delayed volleys can start away from the caster. Scale by the original caster's rank.
  orb(source,a,element,speed,damage,{origin=source,life=4}={}){
    if(source.type>=4)speed*=this.difficulty.eliteShotSpeed/100
    this.shots.push({...pos(origin),kind:'orb',source,a,element,speed,damage,age:0,life,trail:[]})
  }
  get dashCost(){return this.school==='phoenix'&&this.lv[12]?2.45*.75:2.45}
  spells(dt){
    if(!this.swordPath)return practice(this,dt)
    const h=this.hero,lv=this.lv
    const target=this.closest()
    if(target && this.cooldown[0]<=.18 && h.motion.readyAt===Infinity){
      h.motion.readyAt=this.time+Math.max(.14,this.cooldown[0]-dt)
      h.motion.variant=1-h.motion.variant
      if(h.motion.speed<.2 && Math.abs(h.x-target.x)>10)h.face=target.x<h.x?-1:1
    }
    if(!target)h.motion.readyAt=Infinity
    let targets
    for(let i=0;i<6;i++){
      this.cooldown[i]-=dt
      if(i===4||!lv[i] || !target || this.cooldown[i]>0)continue
      targets??=this.nearest()
      const rank=lv[i]
      this.cooldown[i]=[.86,3.3,3.6,2.46,.1,5.35][i]/(this.lv[12]&&this.running>=1.2?1.15:1)
      if(i===0)this.volley(targets)
      else this.castElement(i,rank,targets)
    }
  }
  get swordCount(){return this.lv[0]+2+Number(this.school==='swords')}
  get spellScale(){return this.school==='frost'&&this.realmStage>=2?1.2:1}
  inFrost(e){return this.school==='frost'&&this.zones.some(z=>z.kind==='frost'&&dist(e,z)<=z.r)}
  castElement(i,rank,targets){
      const h=this.hero,e=targets[0]
      if(i===1){
        if(this.linked('guard'))this.charged=true
        if(this.linked('shatter'))targets.sort((a,b)=>Number(b.cold>0)-Number(a.cold>0))
        for(let j=0;j<rank+1;j++){
          const t=targets[j%targets.length]
          this.marks.push({kind:'bolt',target:t,x:t.x,y:t.y,delay:.16+j*.14,r:(79+rank*9)*this.spellScale})
        }
      }
      if(i===2||i===5){
        const t=targets[Math.min(i===2?2:4,targets.length-1)]
        this.zone(i===2?'lotus':'vortex',t)
        this.emit(i===2?'fire':'whirl')
      }
      if(i===3){
        const count=rank+1
        const angle=direction(h,e)
        for(let j=0;j<count;j++){
          const a=angle+(j-(count-1)*.5)*.48
          this.ice(h,a,26+rank*11,{back:rank===3?h:null,moon:true})
        }
        this.emit('ice')
      }
  }
  hit(e,damage,color,{critical=false,exact=false,gust=false,power}={}){
    if(!damage||e.hp<=0||this.mode!=='play')return
    if(this.gateTrial&&e===this.boss)return
    const crit=!exact&&(critical||Math.random()<.06)
    const h=this.hero
    const bonus=power??healthBonus(this,e)
    if(!exact&&e.type>=4&&dist(e,h)<155+e.r)this.drain()
    let total=exact?Math.round(damage):Math.round(damage*(crit?2:1)*bonus*roll(.94,1.07))
    if(this.run)total=chapterDamage(this,e,total)
    if(total&&!exact)onImpact(this,e)
    e.hp-=total;e.motion.hitAt=this.time
    const cut={a:roll(-1.7,1.7)}
    if(gust)cut.frost=this.linked('winter')
    if(this.school==='body')this.fxAt('martial',e,.22,color,crit?68:44,{kind:'spark',a:direction(h,e)})
    else if(this.school==='frost')this.fxAt('magic',e,.24,color,crit?102:69,{kind:'strike',a:cut.a})
    else if(this.school==='phoenix')this.fxAt('blood',e,.22,color,crit?75:49,{kind:'scar',a:cut.a})
    else this.fxAt(gust?'windCut':'cut',e,gust?.27:.2,color,roll(28,56),cut)
    if(e.label && e.label.age<.23){
      e.label.text+=total
      if(crit){e.label.color='#ffda67';e.label.r=25}
    }else{
      this.fxAt('number',e,.59,crit?'#ffda67':'#fff6d6',crit?25:18,{text:total,offset:roll(-21,21)})
      e.label=this.fx.at(-1)
    }
    if(critical)e.label.keen=true
    this.burst(e,color,crit?10:5,225)
    if(e.hp>0)return
    this.kills++
    onKill(this,e)
    if(this.hasFortune('伏魔')&&e.type<5)this.heal(5)
    this.reduce('ult',.13)
    if(e.demon)finishDemon(this,true)
    this.fxAt('death',e,.35,color,e.size,{actor:e,poseTime:this.time})
    this.burst(e,color,e.type>=4?34:11,275)
    if(!e.spirit){
      // Price the drop against the crowd at death, then credit it on contact.
      const amount=this.stage<8&&e.type<5?killXp(this,e.type):0
      this.gems.push({x:e.x,y:e.y,age:0,amount,heal:e.type===4?15:(Math.random()<.034?8:0)})
    }
    if(e.type===5){
      e.combo=null
      this.shake=16;this.flash=.62;this.mode='won'
      if(this.run)clearWave(this)
      this.emit('win')
      this.fxAt('explosion',e,1.1,'#ffb31a',465)
      this.fxAt('seal',this.hero,1.25,'#ffcf5d',310)
      this.burst(e,'#ffce6c',154,1000)
    }
  }

  get swordScars(){
    return this.scarEnd>this.time+1e-7?this.scarCount:0
  }
  hurt(amount,source=null,thunder=false,attack=null,impactAngle){
    const h=this.hero
    this.blocked=false
    if(h.invincible>0||this.mode!=='play')return 0
    if(this.mirrorEnd>this.time){this.parry(source);return 0}
    const body=this.school==='body',protectedBefore=this.armor
    const gateBoss=this.region.id==='gate'&&this.boss
    // Ground attacks can retain their caster type without keeping the caster alive.
    let damagePercent=this.difficulty.damage
    if(source?.type===5||attack?.fromBoss){
      damagePercent*=bossDamageScale*(this.difficulty.bossDamage/100)
      if(gateBoss)damagePercent*=gateDamageScale
    }else if(source?.mob||attack?.fromMob)damagePercent*=mobDamageScale
    amount=scaleStat(amount,damagePercent)
    if(body)amount=Math.max(1,Math.round(amount*.9)-this.lv[16]*2)
    for(const shield of h.shields){
      const absorbed=Math.min(amount,shield.value)
      amount-=absorbed;shield.value-=absorbed
    }
    if(amount&&thunder&&this.heart){this.heart=false;amount=0;this.tell('护心 · 免劫')}
    h.invincible=.72
    if(protectedBefore){
      // Projectiles may have outlived their caster. Ground effects can be source-less.
      const from=source??attack
      impactAngle??=Number.isFinite(from?.x)&&Number.isFinite(from.y)?direction(h,from):-Math.PI/2
      const left=this.armor
      if(!body&&left<protectedBefore)this.fxAt('shieldHit',h,.38,this.ultSkill.color,66,{kind:left?'block':'shards',a:impactAngle})
    }
    if(body)blockStrike(this,protectedBefore,impactAngle)
    if(!amount){this.emit('chime');return 0}
    // Any damage to HP restarts the safe interval. Only skills benefit from and add scars.
    if(gateBoss){
      const stacks=this.swordScars
      const skill=attack?.fromBoss||attack==='orb'&&source===gateBoss
      if(skill){
        amount=scaleStat(amount,100+stacks*swordScar.percent)
        this.scarCount=Math.min(stacks+1,swordScar.limit)
      }
      if(skill||stacks)this.scarEnd=this.time+this.difficulty.scarDuration
    }
    h.hp=Math.max(0,h.hp-amount);h.motion.hitAt=this.time
    this.shake=7;this.emit('hurt')
    this.fxAt('number',h,.74,'#ff644d',27,{text:'−'+amount,offset:0})
    this.burst(h,'#ff705c',20,190)
    if(!h.hp&&(body&&!this.endured&&this.realmStage>=5||this.school==='phoenix'&&this.realmStage>=7&&this.enduredWave!==this.wave)){
      if(body)this.endured=true
      else this.enduredWave=this.wave
      h.hp=body?1:Math.ceil(h.maxhp*.3)
      h.invincible=2
      if(body)this.shield(24,6)
      else this.demonEnd=this.time+6
      this.tell(body?'不坏 · 金身护命':'万魔归宗 · 魔化')
      if(body)this.fxAt('seal',h,1.6,this.ultSkill.color,315)
      else this.fxAt('blood',h,1.6,this.ultSkill.color,315,{kind:'rebirth',floor:true})
    }else if(!h.hp&&this.soul==='life'&&!this.revived){
      this.revived=true;this.heal(Math.ceil(h.maxhp*.3));h.invincible=2
      this.tell('元婴不灭 · 重塑肉身')
      this.fxAt('seal',h,1.6,'#ffcf5d',315)
    }
    if(!h.hp){
      this.defeatTip=defeatTip(this,source,attack)
      this.mode='lost';this.emit('lose')
      this.fxAt('explosion',h,.86,'#ff3626',194)
      this.burst(h,'#ffc881',66,525)
    }
    return amount
  }
  heal(amount,source=''){
    const h=this.hero
    const recover=Math.min(amount,h.maxhp-h.hp)
    if(!recover)return
    h.hp+=recover
    // A single strike can trigger the mark, realm and kill heals together.
    const recent=this.school==='phoenix'&&this.fx.findLast(f=>f.heal&&f.age<.18)
    if(recent){
      recent.amount+=recover
      recent.text='+'+recent.amount
    }else this.fxAt('number',h,.94,'#70ffba',26,{text:(source?source+' ':'')+'+'+recover,offset:0,heal:true,amount:recover})
  }
  move(dt,input){
    const h=this.hero
    const d=Math.max(1,Math.hypot(input.x,input.y))
    const dash=this.time-h.motion.dashAt<.15
    h.chill=Math.max(0,h.chill-dt)
    const speed=222*(this.hasFortune('乘风')?1.18:1)*(1+(this.swordPath?this.lv[12]*.1:0)+(this.speedEnd>this.time?(this.swordPath?.25:.3):0))*(h.chill>0?.68:1)/d
    const vx=dash?h.dx*1290:input.x*speed
    const vy=dash?h.dy*1290:input.y*speed
    if(dash&&this.time>=this.traceAt){
      this.traceAt=this.time+.045
      this.fxAt('trace',h,.32,this.ultSkill.color,99,{actor:{x:h.x,y:h.y,motion:{...h.motion,face:Math.sign(h.dx)||h.face}},poseTime:this.time})
    }
    h.x+=vx*dt; h.y+=vy*dt
    confineUnit(this,h,RADIUS)
    if(Math.abs(vx)>12)h.face=Math.sign(vx)
    h.invincible=Math.max(0,h.invincible-dt)
    // The body school's finale can extend protection beyond the cast.
    if(!h.invincible)h.ultGuard=false
    h.shields=h.shields.filter(s=>s.end>this.time&&s.value>0)
    this.reduce('dash',dt);this.reduce('ult',dt)
    followMotion(h,dt,this.time,h.face)
    return dash
  }
  enemies(dt){
    const h=this.hero
    if(this.retreating){
      for(const e of this.foes){
        const a=direction(h,e)
        if(e.frozen>0)e.frozen-=dt
        else Object.assign(e,point(e,a,e.speed*dt*1.3))
        followMotion(e,dt,this.time,Math.cos(a)>0?1:-1)
      }
      return
    }
    for(let i=0;i<this.foes.length;i++){
      const e=this.foes[i]
      if(e.hp<=0)continue
      const decoy=this.swordPath&&e.type<4&&this.lv[6]>=2&&this.shadows.find(s=>this.time-s.born<1.2&&dist(e,s)<310)
      const d=dist(e,h),a=direction(e,decoy||h)
      e.ward-=dt;e.cold-=dt
      if(e.stun>0){e.stun-=dt;continue}
      if(e.frozen>0){
        e.frozen=Math.max(0,e.frozen-dt)
        continue
      }
      e.timer-=dt
      const t=e.type,elite=t>=4
      if(t===5){
        advanceBossCombo(this,e)
        if(e.restUntil>this.time)continue
      }
      let v=e.speed*(e.cold>0?.42:1)
      if(t===2 && d<290)v=d<205?-v*.45:0
      if(elite && d<e.r+30)v=0
      if((t===1||t===3) && d<e.r+14+v*.19 && this.time-e.motion.leapAt>.69){
        e.motion.leapAt=this.time
      }
      if(e.timer<=0&&!e.combo){
        e.motion.castAt=this.time
        // Only repeat casts get faster. Keep entry, phase changes and stun recovery intact.
        const cooldown=e.demon?castDemon(this,e,a):castEnemy(this,e,a,d)??roll(2.6,3.65)
        e.timer=elite?cooldown*(this.difficulty.eliteCooldown/100):cooldown
      }
      moveEnemy(this,e,dt,a,d,v)
      // During a sword pattern only the marked paths hit, including the
      // frame when a teleport puts the swordsman on top of the hero.
      if(!e.combo?.gate&&!this.gateTrial&&d<e.r+14&&this.hurt(e.damage,e,false,'contact')){
        this.fxAt('enemyHit',h,.29,this.region.aura,52,{a:direction(e,h),melee:true})
      }
      for(let j=0;j<i;j++){
        const o=this.foes[j],x=e.x-o.x,y=e.y-o.y,min=(e.r+o.r)*.91
        if(Math.abs(x)>=min||Math.abs(y)>=min)continue
        const len=Math.sqrt(x*x+y*y)||.01
        if(len>=min)continue
        const nudge=(min-len)/len*.4
        if(!e.brace&&!e.charge){e.x+=x*nudge;e.y+=y*nudge}
        if(!o.brace&&!o.charge&&!o.frozen){o.x-=x*nudge;o.y-=y*nudge}
      }
      confineUnit(this,e,RADIUS+35)
    }
    for(const e of this.foes){
      const locked=(e.skin===20||e.skin===50)&&(e.brace>0||e.charge)
      const face=locked||Math.abs(h.x-e.x)<12?e.motion.face:Math.sign(h.x-e.x)
      followMotion(e,dt,this.time,face)
      if(e.type===5||e.demon)advanceGuardianPose(e,this.time,dt)
    }
  }
  projectiles(dt){
    const h=this.hero
    for(const s of this.shots){
      s.age+=dt
      if(s.age<0)continue
      s.life-=dt
      const sword=s.kind==='sword'
      if(sword) {
        if(s.target.hp<=0)s.target=this.closest()??s.target
        if(s.target.hp>0){
          const delta=direction(s,s.target)-s.a
          s.a+=Math.atan2(Math.sin(delta),Math.cos(delta))*Math.min(1,dt*(8+s.age*58))
        }
      }
      // Only ribbons need a history. Other shots interpolate from the last point.
      const trail=s.trail,limit=sword||s.kind==='ice'&&this.school!=='frost'?12:1
      const prev=trail.length===limit?trail.shift():{}
      prev.x=s.x;prev.y=s.y
      trail.push(prev)
      const slowed=this.swordPath&&s.kind==='orb'&&this.lv[5]>=2&&this.zones.some(z=>z.kind==='vortex'&&dist(s,z)<z.r)
      if(s.kind==='orb')s.slowed=slowed
      if(s.back&&s.age>=.72){
        s.a=direction(s,s.back)
        if(!s.returning){
          s.returning=true;s.seen.clear();s.life=1.45
          this.fxAt('iceTurn',s,.33,'#adf5ff',32,{a:s.a})
        }
        if(dist(s,s.back)<13)s.life=0
      }
      const step=dt*s.speed*(slowed?.5:1)*(sword?Math.min(1,.44+s.age*3):1)
      s.x+=Math.cos(s.a)*step;s.y+=Math.sin(s.a)*step
      if(s.kind==='orb'){
        if(this.intercept(s,prev)){s.life=0;continue}
        if(dist(h,s)<23){
          const damage=this.hurt(s.damage,s.source,false,'orb',s.a+Math.PI)
          if(damage)this.fxAt('enemyHit',s,.33,this.region.aura,58,{a:s.a,element:s.element,skin:s.source?.skin})
          if(s.element==='ice' && damage&&!this.hasFortune('暖玉'))h.chill=.65
          s.life=0
        }
      }else if(sword){
        if(dist(s,s.target)<s.target.r+13 && s.target.hp>0){
          this.swordHit(s,s.target)
          s.life=0
        }
      }else{
        for(const e of this.foes)if(dist2(e,s)<(e.r+39)**2&&!s.seen.has(e)){
          if(s.hits){
            const count=s.hits.get(e)||0
            if(count>=2)continue
            s.hits.set(e,count+1)
          }
          e.cold=Math.max(e.cold,this.lv[3]>1?3:2);s.seen.add(e)
          this.hit(e,s.damage,'#6ddaff')
          if(s.primary||s.moon)onElement(this,e)
          if(s.moon){
            if(this.inFrost(e)&&!this.frostProcs.moon){
              this.frostProcs.moon=true
              const from=point(e,s.a,-80),to=point(e,s.a,360)
              this.after(.6,()=>moonEcho(this,from,to))
            }
          }
        }
      }
    }
    this.shots=this.shots.filter(s=>s.life>0)
    stepFields(this,dt)
  }
  ultimate(dt){
    if(this.ultTime<=0)return
    this.ultTime-=dt
    this.pulseTimer-=dt
    const p=this.ultAt
    const {id,color,radius,damage}=this.ultSkill
    const pulse=this.ultTime<1.84&&this.ultTime>.51&&this.pulseTimer<=0
    if(pulse && id==='swords'){
      if(this.rainCharged){
        this.rainCharged=false
        for(const e of this.foes.filter(e=>e.hp>0&&dist(p,e)<550).sort((a,b)=>b.type-a.type).slice(0,3)){
          this.bolt(e);this.hit(e,36,'#b59aff')
        }
      }
      this.pulseTimer=.134
      for(let k=0;k<7;k++){
        const e=this.foes[Math.floor(Math.random()*this.foes.length)]
        const pos=e&&k<3&&dist(e,p)<550?e:point(p,roll(0,TAU),roll(60,478))
        this.fxAt('rain',pos,.44,'#ffcc51',roll(95,185))
      }
      for(const e of this.foes)if(dist(p,e)<550)this.hit(e,12,'#ffb324')
      this.shake=3; this.emit('rain')
    }else if(pulse && id==='phoenix'){
      this.pulseTimer=.24
      this.fxAt('blood',p,.46,color,radius,{kind:'pulse',floor:true})
      for(const e of this.foes)if(dist(p,e)<radius)this.hit(e,32,color,{power:this.bloodPower})
    }else if(pulse&&id==='body'){
      this.pulseTimer=.51
      groundStrike(this,p,215,38,'pulse')
      this.emit('heavyFist')
      this.shake=Math.max(this.shake,3)
    }
    if(this.ultTime<.48&&!this.finale){
      if(this.hasFortune('浴火'))this.heal(18)
      this.finale=true;this.shake=15;this.flash=.64
      this.emit(id==='frost'?'shatter':id==='phoenix'?'blast':'impact')
      if(id==='body')groundStrike(this,p,radius,damage,'finale')
      else if(id==='frost')this.fxAt('magic',p,.88,color,radius,{kind:'shatter',floor:true})
      else if(id==='phoenix')this.fxAt('blood',p,.88,color,radius,{kind:'finale',floor:true})
      else this.fxAt('explosion',p,.83,color,radius)
      this.burst(p,color,115,770)
      onFinale(this,p)
      if(id==='swords'&&this.quarry&&dist(p,this.quarry)<radius){
        this.fxAt('rain',this.quarry,.45,color,210)
        this.swordHit({damage:117},this.quarry)
      }
      if(id==='swords')this.shots=this.shots.filter(s=>s.kind!=='orb')
      if(id!=='body')for(const e of this.foes)if(dist(p,e)<radius)this.hit(e,damage,color,{power:this.bloodPower})
    }
  }
  advanceEffects(dt){
    this.shake=Math.max(this.shake-32*dt,0);this.flash=Math.max(this.flash-1.6*dt,0)
    let kept=0
    for(const p of this.motes){
      p.age+=dt;p.x+=p.vx*dt;p.y+=p.vy*dt
      p.vx*=.94;p.vy*=.94;p.vy+=dt*95
      if(p.age<p.life)this.motes[kept++]=p
      else this.freeMotes.push(p)
    }
    this.motes.length=kept
    kept=0
    for(const f of this.fx){
      f.age+=dt
      if(f.age<f.life)this.fx[kept++]=f
    }
    this.fx.length=kept
  }

  collectGems(dt){
    for(const g of this.gems){
      g.age+=dt
      if(!this.gathering&&g.age<.24)continue
      const d=dist(g,this.hero)
      const speed=this.gathering?3600:g.age*760+160
      const a=direction(g,this.hero),step=Math.min(d,speed*dt)
      g.x+=Math.cos(a)*step;g.y+=Math.sin(a)*step
      if(d-step<=26){
        if(g.heal)this.heal(g.heal)
        if(g.amount)this.gain(g.amount)
        g.taken=true
        this.emit('xp')
      }
    }
    this.gems=this.gems.filter(g=>!g.taken)
  }
  tick(dt,input={x:0,y:0}){
    if(this.mode!=='play')return
    if(!this.gathering)this.time+=dt
    this.advanceEffects(dt)
    rememberLocation(this.hero)
    for(const e of this.foes)rememberLocation(e)
    if(!this.gathering){
      const before=pos(this.hero)
      if(this.run)chapterField(this,dt)
      const dash=this.move(dt,input)
      this.stepArts(before,dt,dash)
      this.spells(dt)
      this.projectiles(dt)
    }
    this.ultimate(dt)
    if(this.mode==='play'&&!this.gathering)this.enemies(dt)
    this.foes=this.foes.filter(e=>e.hp>0)
    if(this.mode!=='play')return
    this.collectGems(dt)
    this.progress()
    advanceJourney(this,this.gathering?0:dt)
    this.offer()
  }
}
