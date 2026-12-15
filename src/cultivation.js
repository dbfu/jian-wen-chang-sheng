import {spells,picks} from './catalog.js'
import {tradition} from './traditions.js'
import {rankTitle,realmName,stageAt,rankAt,boonLevels} from './schools.js'
import {WAVE} from './geometry.js'
import {xpMarks} from './tides.js'

const random=list=>list[Math.floor(Math.random()*list.length)]
export class Cultivation {
  constructor(){
    this.lv=this.kit.skills.map((_,i)=>Number(i===0))
    this.order=[]
    this.choicesMade=0
    this.rerolls=3
    this.level=1
    this.xp=0
    this.gained=0
    this.stage=0
    this.options=[]
    this.links=[]
    this.linkReady={}
    this.stats={links:0,blocks:0,longest:0,omens:0,thunder:0}
    this.dan=this.soul=this.fate=null
  }
  get elapsed(){return this.run?this.time:Math.max(0,this.time-this.stage*WAVE)}
  get realmStage(){return stageAt(this.level)}
  get xpNeeded(){
    if(this.stage>=8||this.run?.replay||this.realmStage!==this.stage)return 0
    const step=this.level-rankAt(this.stage)
    return step<xpMarks.length-1?xpMarks[step+1]-xpMarks[step]:0
  }
  get waveShield(){return this.gained>=300?15:0}
  get studying(){return this.order.filter(i=>i<=10)}
  get kit(){return tradition(this.school)}
  get swordPath(){return !this.school||this.school==='swords'}
  get dual(){return this.swordPath&&this.lv[18]}
  get primary(){return this.links.find(c=>c.id===this.main)||this.kit.fallback}
  linked(id){return this.links.some(c=>c.id===id)}
  isMain(id){return id===this.primary.id || this.fate==='both'&&this.linked(id)}
  setMain(id){
    if(this.linked(id)&&this.fate!=='both'){
      this.linkReady[id]=Math.max(this.linkReady[this.main]||0,this.linkReady[id]||0)
      this.main=id
    }
  }
  get spare(){return 8-this.choicesMade}
  get dualCost(){return this.studying.reduce((n,i)=>n+3-this.lv[i],0)}
  legal(i){
    const {partners}=this.kit
    const arts=this.studying,lv=this.lv
    if(i>10){
      if(lv[i]||this.order.length-arts.length>=2)return false
      return !this.swordPath||i!==18||arts.length===2&&this.links.length===1&&!lv.includes(3)&&this.spare>this.dualCost
    }
    if(!lv[i])return arts.length<(this.dual?2:3)&&(arts.length<2||this.links.length>0||partners(i).some(j=>lv[j]))
    return lv[i]<2||lv[i]===2&&(this.dual?i!==0:!lv.includes(3))
  }
  choicePool(refresh){
    const {partners,skills}=this.kit
    const arts=this.studying
    let pool
    if(!arts.length)pool=spells
    else if(arts.length===1){
      // The campaign's second offer already lists all three combo partners.
      const direct=partners(arts[0])
      pool=refresh&&!this.run?spells.filter(i=>!this.lv[i]&&!direct.includes(i)):direct
    }else pool=skills.map((_,i)=>i)
    return pool.filter(i=>this.legal(i))
  }
  get canReroll(){
    return this.mode==='choose'&&!this.special&&this.rerolls>0&&
      this.choicePool(true).some(i=>!this.options.includes(i))
  }
  rollChoices(refresh=false){
    if(refresh&&!this.canReroll)return
    const {partners}=this.kit
    const arts=this.studying,lv=this.lv,prior=refresh?this.options:[]
    const all=this.choicePool(refresh)
    const chosen=[]
    const take=(ids,n=1)=>{
      for(let k=0;k<n&&chosen.length<3;k++){
        const pool=ids.filter(i=>all.includes(i)&&!chosen.includes(i))
        if(!pool.length)break
        const fresh=pool.filter(i=>!prior.includes(i))
        chosen.push(random(fresh.length?fresh:pool))
      }
    }
    if(!arts.length){
      const field=[2,3,5,10]
      take(spells.filter(i=>this.ultSkill?.affinity[i]))
      take(field.includes(chosen[0])?[4,6,8,9]:field)
      take(spells)
    }else if(arts.length===1){
      take(all,3)
    }else{
      const attached=spells.filter(i=>!lv[i]&&partners(i).some(j=>lv[j]))
      const bridge=attached.filter(i=>arts.every(j=>partners(i).includes(j)))
      if(!this.links.length&&!refresh)take(bridge)
      if(this.dual)take(arts)
      else if(this.spare===1&&!lv.includes(3))take(all.filter(i=>lv[i]===2))
      if(chosen.length===0||!lv[chosen[0]])take(all.filter(i=>lv[i]))
      if(chosen.length<2)take(attached)
      take(all.filter(i=>i>10))
      take(all,3)
    }
    if(!chosen.length){this.shield(15,12);return}
    if(refresh){
      // Keep the guaranteed first pick, but never charge for a mere shuffle.
      if(chosen.every(i=>prior.includes(i)))chosen[chosen.length-1]=random(all.filter(i=>!prior.includes(i)))
      this.rerolls--
    }
    this.options=chosen
    this.mode='choose'
  }
  offer(){
    const l=this.pending
    if(!l||this.mode!=='play'||this.ultTime>0)return
    this.pending=null
    const {boons,pure}=this.kit
    this.special=boons[l]?l:null
    if(this.special){
      this.boons=boons[l].map(o=>o[0]==='both'&&this.links.length<2?pure:o)
      this.options=[0,1,2]
      this.mode='choose'
    }else this.rollChoices()
    if(this.mode==='choose')this.emit('level')
  }
  learn(i){
    const {skills,combos}=this.kit
    if(!this.lv[i])this.order.push(i)
    this.lv[i]++
    if(i===11&&this.swordPath){this.hero.maxhp+=25;this.heal(40)}
    if(i===11&&this.school==='body'){this.hero.maxhp+=35;this.heal(35)}
    if(i===13&&this.school==='phoenix'){
      this.hero.maxhp=Math.round(this.hero.maxhp*.85)
      this.hero.hp=Math.min(this.hero.hp,this.hero.maxhp)
    }
    if(this.swordPath&&i===10&&this.lv[i]===1)this.plant()
    if(i<=10)this.cooldown[i]=0
    const old=this.links
    this.links=combos.filter(c=>this.lv[c.a]&&this.lv[c.b])
    const added=this.links.filter(c=>!old.includes(c))
    if(!this.main&&added.length){
      const first=this.studying[0]
      this.setMain((added.find(c=>c.a===first||c.b===first)||added[0]).id)
    }
    if(added.length)this.tell(added.map(c=>c.name).join(' · '))
    else if(this.lv[i]===3)this.tell(skills[i].title)
  }
  choose(i){
    if(this.mode!=='choose'||!this.options.includes(i))return false
    const h=this.hero
    if(this.special){
      const [id,name]=this.boons[i]
      if(this.special===boonLevels.dan){
        this.dan=id
        if(id==='blood'){
          h.hp=Math.max(1,Math.round(h.hp*.8))
          h.maxhp=Math.round(h.maxhp*.8)
        }
      }else if(this.special===boonLevels.soul)this.soul=id
      else this.fate=id
      this.tell(name)
    }else{
      this.learn(i)
      if(this.run)this.cards.push(i)
      this.choicesMade++
    }
    this.special=null
    this.options=[]
    this.mode='play'
    h.invincible=Math.max(h.invincible,.7)
    this.emit('learn')
    this.burst(h,'#ffdb83',30,230)
    this.fxAt('seal',h,.92,'#ffcf5d',145)
    return true
  }
  gain(n){
    if(this.stage>=8)return
    // The shield is earned per wave. Realm XP spans the entire chapter.
    this.gained+=n*this.tide.legs
    if(!this.xpNeeded)return
    this.xp+=n
    this.progress()
  }
  progress(){
    // A multi-kill may fund several levels. Keep the remainder while an
    // ultimate finishes or the player chooses a card, then resume in order.
    while(!this.pending){
      const cost=this.xpNeeded
      if(!cost)return
      // Standalone survival has guaranteed ranks. Campaign XP only comes from pickups.
      const guaranteed=!this.run&&this.elapsed+1e-7>=[12,24,32][this.level-rankAt(this.stage)]
      if(!guaranteed&&this.xp+1e-7<cost)return
      this.xp=Math.max(0,this.xp-cost)
      this.level++
      if(!this.xpNeeded)this.xp=0
      if(picks.includes(this.level)){
        this.pending=this.level
        return
      }
      let note=realmName(this.level,this.school)
      if(this.run)this.heal(8)
      else if(this.level===rankAt(7)+2){
        this.hero.dash=this.hero.ult=0
        this.hero.dashExtra=this.hero.ultExtra=0
        note+=' · 瞬步与绝技已恢复'
      }else if(this.level===rankAt(7)+1)this.heal(10)
      else if(this.hero.hp<this.hero.maxhp)this.heal(4)
      else this.reduce('ult',2)
      this.fxAt('seal',this.hero,.92,'#ffcf5d',145)
      this.emit('chime')
      this.tell(note)
    }
  }
  breakthrough(stage){
    if(this.waveShield)this.shield(this.waveShield,12)
    this.xp=this.gained=0
    this.level=rankAt(stage)
    if(this.kit.boons[this.level])this.pending=this.level
    const name=rankTitle(this.school,stage)
    this.fxAt('seal',this.hero,1.3,'#ffcf5d',260)
    this.emit('phase')
    if(stage===6)this.manifest()
    const note={1:this.primary.name,4:this.primary.name,5:'心魔现身',6:this.ultSkill.form,8:'九重天劫'}[stage]
    this.tell(name+(note?' · '+note:''))
  }
  shield(value,seconds){
    // Adding a layer to an existing shield must not restart its entrance.
    if(!this.armor)this.hero.motion.shieldAt=this.time
    this.hero.shields.push({value,end:this.time+seconds})
  }
  get armor(){return this.hero.shields.reduce((a,b)=>a+b.value,0)}
  capacity(key){return this.fate===(key==='ult'?'double':'step')?2:1}
  charges(key){
    const h=this.hero
    return this.capacity(key)-Number(h[key]>0)-Number(h[key+'Extra']>0)
  }
  reduce(key,dt){
    const h=this.hero,extra=key+'Extra'
    if(h[key]<=0)return
    h[key]-=dt
    if(h[key]<=0){
      h[key]=Math.max(0,h[extra]+h[key]);h[extra]=0
    }
  }
  spend(key,cost){
    const h=this.hero
    if(!this.charges(key))return false
    h[h[key]>0?key+'Extra':key]=cost
    return true
  }
}
