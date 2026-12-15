import {TAU,dist,dist2,pos,direction,point,roll} from './geometry.js'
import {resolveDanger} from './encounters.js'
import {onElement} from './school-combat.js'

export function placeZone(w,kind,p,minor=false){
  const fire=kind==='lotus',rank=w.lv[fire?2:5]
  const z={...pos(p),kind,minor,rank,age:0,tick:0,
    life:minor?1.65:fire?2.3:3.6,r:minor?89:fire?102+rank*19:142+rank*18}
  z.r*=w.spellScale
  w.zones.push(z)
  if(minor)return
  if(!fire&&w.linked('chain')){
    let triggered=false
    for(const f of w.flags.slice(-2)){
      const list=w.cutLine(f,z,44,34,'#62ffe4','chain')
      if(!triggered&&list.length){
        triggered=true
        if(w.link('chain',list[0]))w.after(.28,()=>{
          for(const flag of w.flags.slice(-2))w.cutLine(z,flag,44,43,'#ffcc61','chain')
        })
      }
      for(const e of list)if(e.type!==5&&!e.frozen&&!e.charge)Object.assign(e,point(z,direction(z,e),39))
    }
  }
  if(!w.linked('furnace'))return
  const other=w.zones.find(o=>!o.minor&&o.kind===(fire?'vortex':'lotus')&&!o.pair)
  if(!other)return
  const [lotus,vortex]=fire?[z,other]:[other,z]
  Object.assign(lotus,pos(vortex),{pair:vortex,heat:new Map()})
  vortex.pair=lotus
  for(const field of [lotus,vortex])field.life=Math.max(field.life,field.age+1.81)
  // Measure overlap on the lotus clock so zone iteration order cannot cost a frame.
  lotus.heatEnd=Math.min(lotus.life,lotus.age+vortex.life-vortex.age)
}
function furnace(w,z,dt){
  for(const e of w.foes){
    const value=z.heat.get(e)||0
    if(value<0||e.hp<=0)continue
    if(dist2(e,z)<=(z.r+e.r)**2&&z.age<z.heatEnd){
      const next=value+dt
      z.heat.set(e,next)
      if(value<1.8&&next>=1.8-1e-7&&!z.wall){
        z.wall=true
        if(w.link('furnace',e)){
          w.fxAt('wall',z,.65,'#ff7925',z.r+104)
          for(const foe of w.foes)if(dist(foe,z)<z.r+100)foe.burn=w.time+2
        }
      }
    }else if(value){
      const heat=Math.min(3,Math.floor((value+.001)/.6))
      if(heat)w.hit(e,heat*31,'#ff6336')
      z.heat.set(e,-1)
    }
  }
}
function bloom(w,z,e){
  z.bloomed=true
  const count=e?8:4,p=pos(e||z)
  const awake=e&&w.link('lotus',e)
  const hits=new Map()
  if(w.school==='frost')w.fxAt('magic',p,.46,'#ff872b',z.r,{kind:'fire',floor:true})
  else w.fxAt('explosion',p,.46,'#ff872b',z.r)
  for(let j=0;j<count;j++){
    w.ice(p,TAU*j/count+z.x,19+w.lv[3]*4,{hits,back:awake?p:null})
  }
  w.emit('ice')
}
function expire(w,z,fire){
  if(fire){
    if(w.linked('lotus')&&!z.bloomed)bloom(w,z)
    if(w.swordPath&&w.lv[2]===3)for(const target of w.nearest().slice(0,2))w.zone('lotus',target,true)
  }else{
    if(w.linked('prison')){
      for(let j=0;j<12;j++)w.fxAt('rain',point(z,j*TAU/12,z.r*.5),.48,'#ffcc61',155)
      w.area(z,z.r,87+25*(z.stock||0),'#ffcc61')
      w.emit('impact');w.shake=4
    }
    if(w.swordPath&&w.lv[5]===3)w.zone('vortex',w.hero,true)
  }
}
function stepZone(w,z,dt){
  z.age+=dt
  z.tick-=dt
  const fire=z.kind==='lotus'
  if(z.kind==='runeField')w.clearOrbs(z,z.r)
  if(z.heat)furnace(w,z,dt)
  for(const e of w.foes){
    if(e.hp<=0||dist2(e,z)>(z.r+(z.kind==='frost'?0:e.r))**2)continue
    if(z.kind==='frost'){
      e.cold=Math.max(e.cold,z.life-z.age)
      if(e.type!==5)e.frozen=Math.max(0,z.life-z.age)
      continue
    }
    if(z.kind.endsWith('Field')&&z.power){
      if(z.kind==='snowField'){
        e.cold=Math.max(e.cold,1.5)
        if(e.type!==5)e.frozen=Math.max(e.frozen,.2)
      }
      if(z.kind==='emberField')e.burn=w.time+2
      if(z.kind==='poisonField')e.poison=w.time+.85
      if(z.tick<=0)w.hit(e,18*z.power,w.ultSkill.color)
      continue
    }
    if(z.kind==='electric'||z.kind==='swordField'||z.kind==='bloodField'){
      if(z.tick<=0)w.hit(e,24,z.kind==='electric'?'#cd7fff':w.ultSkill.color)
      continue
    }
    if(!fire&&e.type!==5&&!e.frozen){
      Object.assign(e,point(e,direction(e,z),Math.min(dist(e,z),(125+z.rank*28)*dt)))
    }
    if(fire){
      if(w.lv[2]>=2)e.burn=w.time+2
      if(!z.minor&&!z.bloomed&&w.linked('lotus')&&e.cold>0)bloom(w,z,e)
      if(!z.minor&&!z.bloomed&&!w.linked('lotus')&&!w.lv[3]&&w.inFrost(e)&&!w.frostProcs.lotus){
        w.frostProcs.lotus=true
        bloom(w,z)
      }
    }
    if(z.tick<=0){
      w.hit(e,(fire?14+z.rank*6:7+z.rank*4)*(z.power||1),fire?'#ff5f16':'#38dfff')
      if(fire&&!z.minor)onElement(w,e)
    }
  }
  if(z.tick<=0)z.tick=.39
  if(z.age>=z.life&&!z.minor&&(fire||z.kind==='vortex'))expire(w,z,fire)
}
function thunder(w,m){
  if(w.school==='frost')w.fxAt('magic',m,.52,'#cd7fff',m.r,{kind:'bolt'})
  else w.bolt(m,m.r)
  w.burst(m,'#d592ff',23,375)
  w.shake=3;w.emit('bolt')
  const list=w.foes.filter(e=>e.hp>0&&dist(e,m)<m.r+e.r)
  const cold=list.find(e=>e.cold>0)
  if(list.length)onElement(w,list[0])
  const frozen=list.find(e=>w.inFrost(e))
  if(frozen&&!w.linked('shatter')&&!w.frostProcs.thunder){
    w.frostProcs.thunder=true
    const others=w.foes.filter(e=>e!==frozen&&e.hp>0&&dist(e,frozen)<255).slice(0,2)
    w.fxAt('magic',frozen,.38,'#82dbff',122,{kind:'freeze',floor:true})
    if(others.length)for(const e of others)w.ice(frozen,direction(frozen,e),18,{seen:new Set([frozen])})
    else w.hit(frozen,24,'#82dbff')
  }
  if(cold&&w.linked('shatter')){
    if(w.link('shatter',cold))w.crystal={...pos(cold),end:w.time+4}
    const others=w.foes.filter(e=>e!==cold&&e.hp>0&&dist(e,cold)<255).slice(0,5)
    if(others.length)for(const e of others)w.ice(cold,direction(cold,e),21,{seen:new Set([cold])})
    else w.hit(cold,36,'#82dbff')
  }
  for(const e of list)w.hit(e,(36+5*w.lv[1])*(m.power||1),'#cd7fff')
  m.land?.(list[0])
}
export function stepFields(w,dt){
  for(const z of [...w.zones])stepZone(w,z,dt)
  w.zones=w.zones.filter(z=>z.age<z.life)
  for(const m of w.marks){
    m.delay-=dt
    if(m.target?.hp>0)Object.assign(m,pos(m.target))
    if(m.delay>0)continue
    if(m.kind==='bolt')thunder(w,m)
    else resolveDanger(w,m)
  }
  w.marks=w.marks.filter(m=>m.delay>0)
}
