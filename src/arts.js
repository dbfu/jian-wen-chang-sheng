import {mastery,travel} from './rituals.js'
import {TAU,pos,dist,dist2,point,direction,roll,onLine,side,crosses,RADIUS,WIND_RADIUS,WIND_LIFE} from './geometry.js'
import {Cultivation} from './cultivation.js'
import {confineUnit} from './encounters.js'
import {finishDemon} from './journey.js'
import {motionFor} from './motion.js'
import {onRecall,schoolStep} from './school-combat.js'

const gold='#ffcb61',ice='#81deff',fire='#ff8044',wind='#75ffdb',thunder='#c48aff'
const alive=e=>e?.hp>0
export class Arts extends Cultivation {
  constructor(){
    super()
    this.tasks=[];this.flags=[];this.lines=[];this.paths=[];this.wind=[]
    this.markedAt=-1
    this.shadows=[];this.recalls=[];this.wards=[]
    this.still=0;this.running=0;this.windDistance=0
    this.mirrorEnd=0;this.mirrorReady=0;this.retryEnd=0
    this.formEnd=0;this.recoverAt=0;this.soulAt=0;this.wardAngle=0
    this.focusUntil=0;this.dashUntil=0
  }
  after(seconds,run,source){this.tasks.push({at:this.time+seconds,run,source})}
  feedback(text,color,life=.85){
    this.benefit={text,color,born:this.time,life}
  }
  quicken(key,amount){
    const h=this.hero,before=h[key]+h[key+'Extra']
    this.reduce(key,amount)
    const saved=before-h[key]-h[key+'Extra']
    if(saved>=.05)this.feedback((key==='dash'?'瞬步':'绝技')+'冷却 −'+saved.toFixed(1)+' 秒',wind)
  }
  bolt(p,r=70){
    this.fxAt('bolt',p,.41,thunder,r,{seed:roll(1,5000)})
  }
  area(p,r,damage,color){
    const list=this.foes.filter(e=>alive(e)&&dist(e,p)<=r+e.r)
    for(const e of list)this.hit(e,damage,color)
    this.fxAt('explosion',p,.38,color,r)
    return list
  }
  cutLine(a,b,r,damage,color,style='blade'){
    const list=this.foes.filter(e=>alive(e)&&onLine(e,a,b,e.r+r))
    if(style==='recall'){
      this.fxAt('recall',a,.8,color,r,{to:pos(b),hits:list.map(pos)})
    }else this.fxAt('line',a,style==='chain'?.43:.29,color,r,{to:pos(b),style})
    for(const e of list)this.hit(e,damage,color)
    return list
  }
  // Extra attacks never call link(). Only a base skill can start a new reward.
  link(id,target){
    if(this.mode!=='play'||(id!=='return'&&!this.linked(id)))return false
    const t=this.time,h=this.hero
    if(this.swordPath&&id!=='return'&&this.lv[17]&&t>=this.recoverAt&&this.ultTime<=0){
      this.quicken('ult',.6);this.recoverAt=t+1.5
    }
    if(this.realmStage<1||!this.isMain(id)||t<this.linkReady[id])return false
    this.firstLink=!this.linkReady[id]
    this.linkReady[id]=t+4;this.stats.links++;this.focusUntil=t+.7
    this.lastTarget=target
    const p=pos(target||h)
    this.aim=direction(h,p)
    this.emit('resonate')
    if(this.demon&&++this.proofs===2)finishDemon(this,true)
    if(this.boss&&this.trial?.saved&&!(t<this.thunderReady)){
      this.trial.saved--;this.stats.thunder++
      this.thunderReady=t+4
      this.bolt(this.boss,165);this.emit('bolt')
      this.hit(this.boss,this.boss.maxhp*.04,gold,{exact:true})
    }
    if(!this.swordPath){mastery(this,target);return this.realmStage>=4}
    const dest=alive(target)?target:this.closest()
    const power=this.dan==='steel'?.65:1
    this.cutLine(h,point(h,this.aim,dist(h,p)+85),17,44*power,gold)
    if(this.realmStage>=4){
      for(let i=0;i<3;i++)this.after(.15*(1+i),()=>{
        const at=alive(dest)?dest:p
        this.fxAt('rain',at,.45,gold,125)
        this.area(at,85,28,gold)
      })
    }
    this.danStrike(dest,p,1)
    if(this.fate==='pure')this.danStrike(dest,p,1)
    if(this.soul==='echo')this.after(.8,()=>this.danStrike(dest,p,this.formEnd>this.time?1:.5))
    return this.realmStage>=4
  }
  danStrike(target,p,mult){
    if(!this.dan)return
    const h=this.hero,q=alive(target)?target:p
    if(this.dan==='blood')this.heal(Math.round(h.maxhp*.04*mult))
    if(this.dan==='storm'){
      this.bolt(q,105)
      const list=this.area(q,105,32*mult,thunder)
      if(list.length>=3||list.some(e=>e.type>=4))this.quicken('ult',mult)
    }
    if(this.dan==='steel'){
      const a=direction(h,q)
      for(const sign of [-1,1])this.cutLine(point(h,a+sign*Math.PI/2,42),point(q,a,141),24,29*mult,gold)
    }
  }
  manifest(){
    this.timers.avatar=0
    this.formEnd=this.time+6
    this.formShot=this.time
    this.formCount=0
    if(this.soul==='life')this.shield(18,6)
  }
  clearOrbs(p,r){this.shots=this.shots.filter(s=>s.kind!=='orb'||dist(s,p)>r)}
  spirit(){
    const t=this.time,h=this.hero
    if(this.soul==='spirit'){
      const e=alive(this.lastTarget)?this.lastTarget:this.closest()
      if(e&&t>=this.soulAt){
        this.soulAt=t+2
        this.cutLine({x:h.x-50,y:h.y-63},e,12,35,gold)
      }
      if(this.formEnd>t&&e&&this.formCount<3&&t>=this.formShot){
        const a=this.aim??direction(h,e)
        this.cutLine(h,point(h,a,670),124,74,gold,'wave')
        this.formShot=t+.75;this.formCount++
      }
    }
    if(this.formEnd&&this.formEnd<=t){
      if(this.soul==='life')this.clearOrbs(h,245)
      this.formEnd=0
    }
  }
  drain(){
    if(this.swordPath&&this.lv[15]&&!(this.time<this.drainAt)){
      this.drainAt=this.time+2
      this.heal(3,'饮血')
    }
  }
  shadow(p,mirror=false){
    if(!this.lv[6])return
    const s={...pos(p),born:this.time,shots:0,motion:motionFor(p,this.hero.face),
      block:mirror&&this.realmStage>=4&&this.isMain('reflection')}
    s.motion.readyAt=this.time+.22
    this.shadows.push(s)
    if(this.shadows.length>(this.lv[6]===3?2:1))this.shadows.shift()
    if(this.linked('path'))this.zone('lotus',p,true)
    if(mirror)this.after(.5,()=>this.area(s,145,48,ice))
  }
  startRecall(){
    if(!this.swordPath)return travel(this)
    const start=pos(this.hero)
    this.shadow(start)
    this.recalls.push({...start,born:this.time,at:this.time+.9})
  }
  // The moving preview and the strike share both the width and rank-three extension.
  recallPath(p,h=this.hero){
    const to=this.lv[0]===3?point(h,direction(p,h),270):pos(h)
    return {to,r:this.lv[0]>=2?47:32}
  }
  recall(p){
    const h=pos(this.hero),{to:end,r}=this.recallPath(p,h)
    const list=this.cutLine(p,end,r,(40+10*this.lv[0])*(this.school==='swords'?1.2:1),wind,'recall')
    onRecall(this,p,end,r,list)
    const strong=list.some(e=>e.type>=4)
    this.stats.longest=Math.max(this.stats.longest,list.length)
    if(this.lv[6]===3)this.shadow(h)
    if(list.length>=3)this.drain()
    if((list.length>=3||strong)&&this.lv[16])this.quicken('dash',.6)
    if(strong&&this.lv[0]===3)this.after(.24,()=>this.cutLine(end,p,r,47,wind))
    if(list.length&&this.link('return',list[0]))this.cutLine(end,p,r,46,ice)
    for(const e of list)this.detonate(e)
    if(this.linked('path'))this.paths.push({a:p,b:end,end:this.time+2,tick:0,initial:list[0]})
    this.emit('return')
  }
  detonate(e){
    if(e.seal>this.time){
      e.seal=0
      this.area(e,127,89,thunder)
    }
  }
  shadowStep(){
    const h=this.hero,t=this.time
    this.shadows=this.shadows.filter(s=>t-s.born<2.4)
    for(const s of this.shadows){
      const e=alive(this.quarry)?this.quarry:this.closest()
      const m=s.motion
      if(!e){m.readyAt=Infinity;continue}
      if(s.shots<2){
        const when=s.born+.22+s.shots*.91
        m.readyAt=when
        if(t-m.castAt>.32&&Math.abs(e.x-s.x)>6)m.face=Math.sign(e.x-s.x)
        if(t>when){
          m.castAt=t;m.variant=s.shots;m.readyAt=Infinity
          this.cutLine(s,e,13,25,'#bcacff','shadow');s.shots++
        }
      }
      if(!s.pierced&&this.linked('pincer')&&e===this.quarry&&
        (h.x-e.x)*(s.x-e.x)+(h.y-e.y)*(s.y-e.y)<0&&onLine(e,h,s,49+e.r)){
        const end=pos(h)
        s.pierced=true
        if(this.link('pincer',e))this.after(1,()=>this.cutLine(s,end,52,85,gold))
        this.cutLine(s,end,50,71,'#bcaaff','pincer')
      }
    }
    this.paths=this.paths.filter(p=>p.end>t)
    for(const p of this.paths)if(t>=p.tick){
      p.tick=t+.29
      const hit=this.foes.filter(e=>alive(e)&&onLine(e,p.a,p.b,40+e.r))
      if((hit.length||p.initial)&&this.link('path',hit[0]||p.initial)){
        const a=direction(p.a,p.b)
        for(const k of [-1,1]){
          const angle=a+k*Math.PI/2
          this.cutLine(point(p.a,angle,72),point(p.b,angle,72),60,50,fire,'wave')
        }
      }
      p.initial=null
      for(const e of hit)this.hit(e,21,fire)
    }
  }
  markTarget(){
    if(!this.lv[7])return
    const old=this.quarry
    const score=e=>e.type>=4?e.type:e.type===2?2:1
    if(!alive(this.quarry))this.quarry=null
    for(const e of this.foes)if(alive(e)&&(!this.quarry||score(e)>score(this.quarry)))this.quarry=e
    if(old!==this.quarry)this.markedAt=this.time
  }
  swordHit(s,e){
    if(s.first){
      this.streak=this.focus===e?this.streak+1:1;this.focus=e
    }
    this.hit(e,s.damage,wind,{critical:s.first&&this.lv[14]&&this.streak%3===0})
    if(s.first&&this.school==='swords'&&this.realmStage>=2){
      const a=direction(this.hero,e)
      this.cutLine(point(e,a,e.r+18),point(e,a,272),15,s.damage,wind)
    }
    if(s.charged)this.chain(e)
    if(this.quarry===e&&this.lv[7]>=2){
      e.swordHits=(e.swordHits||0)+1
      if(e.swordHits%3===0){
        const big=this.lv[7]===3&&e.swordHits%9===0
        this.area(e,big?165:75,big?98:30,gold)
        this.fxAt('sealBurst',e,.46,gold,big?165:75,{big})
      }
    }
    if(this.crystal?.end>this.time&&dist(e,this.crystal)<142){
      this.area(this.crystal,145,65,ice);this.crystal=null
    }
  }
  mirrorStep(moving,dt){
    const t=this.time
    if(moving){
      if(this.lv[12]&&this.running<1.2&&this.running+dt>=1.2)this.feedback('踏风 · 施法加快',wind)
      this.running+=dt;this.still=0;this.arm=true
      if(this.mirrorEnd>t){this.mirrorEnd=0;this.mirrorReady=t+2}
    }else{
      this.running=0;this.still+=dt
      if(this.lv[9]&&this.arm&&this.still>=.2){
        this.arm=false
        if(t>=this.mirrorReady||t<this.retryEnd){
          this.secondBlock=t<this.retryEnd
          this.retryEnd=0;this.mirrorEnd=t+.8
          this.mirrorReady=this.mirrorEnd+2
          this.emit('mirror')
        }
      }
    }
  }
  parry(source){
    const t=this.time,h=this.hero
    this.mirrorEnd=0;this.mirrorReady=t+6
    if(this.lv[9]===3&&!this.secondBlock)this.retryEnd=t+2
    h.invincible=.2;this.blocked=true
    this.stats.blocks++
    this.fxAt('parry',h,.55,ice,140,{label:'格挡反震'})
    this.emit('chime')
    if(this.lv[9]>=2)this.clearOrbs(h,150)
    const e=alive(source)?source:this.boss||this.demon||this.closest()
    if(this.linked('reflection')){
      this.link('reflection',e)
      this.shadow(h,true)
    }
    if(this.linked('barrier')){
      const awake=this.link('barrier',e)
      for(const l of this.lines)this.cutLine(l.a,l.b,34,54,ice)
      if(awake&&e)for(const f of this.flags)this.cutLine(f,e,26,49,ice)
    }
    if(this.linked('punish')){
      const awake=this.link('punish',e)
      for(let j=0;j<3;j++)this.after(.15*j,()=>{
        const target=alive(e)?e:this.closest()
        if(!target)return
        this.bolt(target,80);this.area(target,83,53,thunder)
        if(awake&&j===2)target.seal=this.time+2
      })
    }
    this.area(h,140,47,ice)
  }
  intercept(s,prev){
    const h=this.hero
    if(this.mirrorEnd>this.time&&this.linked('barrier')&&h.invincible<=0&&this.lines.some(l=>crosses(l.a,l.b,prev,s))){
      this.fxAt('parry',s,.34,ice,60)
      this.parry(s.source)
      return true
    }
    if(this.charged&&this.wards.some(b=>dist(s,b)<36)){
      this.discharge(s,s.source);return true
    }
    for(const shadow of this.shadows)if(shadow.block&&dist(s,shadow)<41){
      shadow.block=false
      this.fxAt('parry',s,.34,ice,60)
      if(alive(s.source))this.cutLine(shadow,s.source,14,48,ice)
      return true
    }
    return false
  }
  plant(){
    const p=pos(this.hero)
    if(this.flags.some(f=>dist(p,f)<63))this.area(p,145,80,gold)
    else this.area(p,112,36,wind)
    if(this.flags.length>=(this.lv[10]===3?3:2))this.flags.shift()
    const order=[0,1,2].find(i=>!this.flags.some(f=>f.order===i))
    this.flags.push({...p,order})
    this.lines=[]
    for(let i=0;i<this.flags.length;i++)for(let j=i+1;j<this.flags.length;j++){
      const a=this.flags[i],b=this.flags[j]
      if(dist(a,b)<63)continue
      this.lines.push({a,b,next:0})
      if(this.lv[10]>=2)this.cutLine(a,b,36,42,gold,'wave')
    }
    this.nextFlag=this.time+4
  }
  flagStep(prev,dash){
    const h=this.hero,t=this.time
    if(t>=this.nextFlag)this.plant()
    for(const l of this.lines){
      if(this.linked('cross')&&!dash&&t>=l.next&&crosses(l.a,l.b,prev,h)){
        l.next=t+2
        const a=direction(prev,h)
        const hit=this.cutLine(h,point(h,a,460),81,70,wind,'wave')
        if(hit.length&&this.link('cross',hit[0]))for(const f of [l.a,l.b])
          this.cutLine(f,point(f,a,460),64,44,wind,'wave')
      }
    }
    if(t<this.flagTick)return
    this.flagTick=t+.33
    for(const e of this.foes){
      if(this.lines.some(l=>onLine(e,l.a,l.b,e.r+13)))this.hit(e,22,wind)
      if(this.lines.length===3&&!(t<e.flagAt)){
        const [a,b,c]=this.flags
        const d=side(a,b,c)
        if(d&&side(a,b,e)*d>=0&&side(b,c,e)*d>=0&&side(c,a,e)*d>=0){
          this.bolt(e,48);this.hit(e,62,thunder);e.flagAt=t+1
        }
      }
    }
  }
  windStep(prev,dt,dash){
    const h=this.hero,t=this.time,frost=this.linked('winter')
    this.wind=this.wind.filter(p=>p.end>t)
    if(dash)this.windBreak=true
    if(!dash&&dist(h,prev)>.01){
      const before=this.windDistance
      this.windDistance+=dist(h,prev)
      if(!this.wind.length||dist(this.wind.at(-1),h)>13){
        this.wind.push({...pos(h),end:t+WIND_LIFE,angle:direction(prev,h),distance:this.windDistance,gap:!!this.windBreak})
        this.windBreak=false
      }
      if(this.lv[8]>=2&&this.wind.some(p=>p.end<t+1&&dist(p,h)<33))this.speedEnd=t+.82
      if(this.lv[8]===3&&Math.floor(before/180)!==Math.floor(this.windDistance/180)){
        const path=this.wind.slice(-15)
        for(const e of this.foes)if(path.some(p=>dist2(e,p)<(54+e.r)**2))this.hit(e,44,frost?ice:wind,{gust:true})
        this.fxAt('reverseWind',h,.39,frost?ice:wind,54,{nodes:path,frost})
      }
      if(this.quarry&&Math.floor(before/360)!==Math.floor(this.windDistance/360)){
        const f=this.wind[0],q=this.quarry
        const end=point(q,direction(f,q),70)
        const awake=this.link('chase',q)
        this.cutLine(f,end,38,78,wind,'wave')
        if(awake)for(const e of this.cutLine(end,f,42,35,wind))if(e.type!==5)Object.assign(e,point(e,direction(h,e),66))
      }
    }
    for(const e of this.foes){
      if(!this.wind.some(p=>dist2(e,p)<(e.r+WIND_RADIUS)**2)){e.windTime=0;continue}
      if(frost){
        e.cold=Math.max(1,e.cold)
        e.windTime=(e.windTime||0)+dt
        if(e.windTime>=1&&!(t<e.icedAt)){
          e.icedAt=t+3
          if(e.type===5)this.hit(e,39,ice)
          else e.frozen=.6
          if(this.link('winter',e))for(const p of this.wind.filter((_,i)=>i%6===0)){
            const a=direction(p,h)+Math.PI/2
            this.ice(p,a,21);this.ice(p,a+Math.PI,21)
          }
        }
      }
      if(!(t<e.gustAt)){e.gustAt=t+.33;this.hit(e,19,frost?ice:wind,{gust:true})}
    }
  }
  discharge(p,e){
    this.charged=false
    if(this.link('guard',e))this.zones.push({...pos(p),kind:'electric',r:104,age:0,life:2,tick:0})
    if(alive(e)){this.bolt(e);this.area(e,103,47,thunder)}
    else this.area(p,103,47,thunder)
  }
  orbit(dt){
    const h=this.hero,rank=this.lv[4],t=this.time
    if(!rank)return
    const before=this.wardAngle
    this.wardAngle+=dt*(rank>1&&!this.running?3.4:2.28)
    if(this.quarry&&Math.floor(before/TAU)!==Math.floor(this.wardAngle/TAU)){
      const q=this.quarry
      this.away=t+.62
      const p=point(q,direction(h,q),64)
      this.cutLine(h,p,24,50,gold,'hunt')
      this.fxAt('returnPoint',p,.62,gold,34,{a:direction(h,p)})
      this.after(.62,()=>{
        const hit=this.cutLine(p,h,24,50,gold,'hunt')
        if(hit.includes(q)&&this.link('hunt',q))this.cutLine(h,point(h,direction(h,q),570),38,65,gold)
      })
    }
    const rings=rank===3?[82,-151]:[rank===2&&this.running?150:104]
    this.wards=[]
    const count=rank+2+Number(this.school==='swords')
    for(const r of rings)for(let i=0;i<count;i++){
      if(i===0&&r>0&&this.away>t)continue
      const a=this.wardAngle*Math.sign(r)+TAU*i/count
      this.wards.push({...point(h,a,Math.abs(r)),a,r})
    }
    if(t<this.wardAt)return
    this.wardAt=t+.085
    for(const e of this.foes)if(e.ward<=0&&dist2(h,e)<(230+e.r)**2&&this.wards.some(p=>dist2(p,e)<(e.r+42)**2)){
      e.ward=.32
      if(this.charged)this.discharge(e,e)
      this.detonate(e)
      this.hit(e,17+rank*8,gold)
    }
    if(this.linked('prison'))for(const z of this.zones)if(z.kind==='vortex'&&!z.minor&&(z.stock||0)<3){
      if(this.wards.some(p=>dist(p,z)<z.r)){
        z.stock=(z.stock||0)+1
        if(z.stock===1&&this.link('prison',z))this.cutLine(z,h,73,76,gold,'wave')
      }
    }
  }
  stepArts(prev,dt,dash){
    const ready=this.tasks.filter(job=>job.at<=this.time)
    this.tasks=this.tasks.filter(job=>job.at>this.time)
    for(const job of ready)job.run()
    if(this.swordPath){
      this.markTarget()
      this.mirrorStep(dist(prev,this.hero)>.01&&!dash,dt)
      for(const p of this.recalls)if(p.at<=this.time)this.recall(p)
      this.recalls=this.recalls.filter(p=>p.at>this.time)
      this.shadowStep()
      if(this.lv[8])this.windStep(prev,dt,dash)
      if(this.lv[10])this.flagStep(prev,dash)
      this.orbit(dt)
      this.spirit()
    }else{
      this.still=dist(prev,this.hero)>.01?0:this.still+dt
      if(this.formEnd<=this.time)this.formEnd=0
    }
    schoolStep(this)
    for(const e of this.foes){
      if(e.burn>this.time&&!(this.time<e.burnTick)){
        e.burnTick=this.time+.4;this.hit(e,14,fire)
      }
      if(e.type!==5)confineUnit(this,e,RADIUS+35)
    }
  }
}
