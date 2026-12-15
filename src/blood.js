import {direction,dist,onLine,point,pos} from './geometry.js'

const red='#ff5964',ivory='#ffe7ca'
const alive=e=>e&&e.hp>0
const fire=(w,e)=>{e.burn=Math.max(w.time+2,e.burn||0)}
function fx(w,kind,p,r,life,extra={}){
  w.fxAt('blood',p,life,red,r,{kind,floor:true,...extra})
}
function zone(w,kind,p,r,life,power){
  w.zones.push({...pos(p),kind,age:0,tick:0,r,life,power})
}
function pay(w,amount){
  w.hero.hp=Math.max(1,w.hero.hp-amount)
  if(w.lv[18])w.reduce('ult',2)
}
export function leech(w,source,amount,name=''){
  if(!amount||w.hero.hp>=w.hero.maxhp)return
  w.heal(amount,name)
  if(source&&dist(source,w.hero)>12){
    const curve=(source.y>w.hero.y?-1:1)*Math.min(90,dist(source,w.hero)*.36)
    fx(w,'leech',source,amount,.42,{to:w.hero,curve,floor:false})
  }
}
function strike(w,targets,power,color=red){
  for(const q of targets)w.hit(q,power,color)
  return targets
}
function area(w,p,r,power){
  return strike(w,w.foes.filter(q=>alive(q)&&dist(p,q)<=r+q.r),power)
}
export function bloodBurst(w,p,r,power,kind='burst'){
  fx(w,kind,p,r,.59)
  return area(w,p,r,power)
}
// Advance damage and art from the same leading edge. Each ray has its own
// contacts, while the whole fan shares one callback for the first hit.
function ray(w,kind,p,a,reach,width,power,land,clear=false){
  const speed=kind==='specter'?1850:2200
  fx(w,kind,p,width,.05+reach/speed+(kind==='bones'?.37:.26),
    {a,reach,speed,power,land,clear,tip:pos(p),length:0,seen:new Set()})
}
export function stepBlood(w){
  if(w.fireDash&&w.time>w.fireUntil)w.fireDash=false
  for(const f of w.fx){
    if(f.type!=='blood'||!f.seen||f.age<=.05||f.length>=f.reach)continue
    const old=f.tip,ring=f.kind==='wheel'
    f.length=Math.min(f.reach,(f.age-.05)*f.speed)
    if(!ring)f.tip=point(f,f.a,f.length)
    if(f.clear)w.shots=w.shots.filter(s=>s.kind!=='orb'||!onLine(s,old,f.tip,52))
    for(const q of w.foes){
      if(!alive(q)||f.seen.has(q))continue
      const touches=ring?dist(f,q)<=f.length+q.r:onLine(q,old,f.tip,q.r+f.r)
      if(!touches)continue
      f.seen.add(q)
      w.hit(q,f.power,f.kind==='bones'?ivory:red)
      if(f.kind==='river')fire(w,q)
      if(f.seen.size===1){
        if(ring)leech(w,q,f.heal,'幽轮')
        f.land(q)
      }
    }
  }
}
export function bloodArt(w,key,e,k=1,enhanced=false,onHit){
  const h=w.hero,t=w.time,p=pos(e||h),a=direction(h,p)
  function land(q){
    if(!q||!onHit)return
    const fn=onHit
    onHit=null
    fn(q)
  }
  switch(key){
    case 'claw':{
      const count=enhanced&&e?.branded>t?3:2
      for(let j=0;j<count;j++){
        const skew=[-.48,.48,0][j],from=point(p,a+skew,-98),to=point(p,a,90)
        w.after(.05+j*.065,()=>{
          fx(w,'talon',p,105,.31,{a:direction(from,to),flip:j===1,floor:false})
          strike(w,w.foes.filter(q=>alive(q)&&onLine(q,from,to,q.r+30)),25*k)
        })
      }
      break
    }
    case 'river':
      ray(w,'river',h,a,680,43,70*k,land,enhanced)
      w.emit('river')
      break
    case 'bones':
      for(const j of enhanced?[-2,-1,0,1,2]:[-1,0,1])ray(w,'bones',h,a+j*.29,662,31,52*k,land)
      w.emit('bone')
      break
    case 'specter':case 'shade':
      for(const angle of key==='shade'?[a-.54,a+.54]:[a]){
        const start=point(p,angle,161)
        if(enhanced)zone(w,'emberField',start,122,2,k)
        ray(w,'specter',start,angle+Math.PI,161+dist(h,p),43,69*k,land)
      }
      w.emit('phantom')
      break
    case 'wheel':{
      const r=enhanced?253:212
      fx(w,key,h,r,.68,{reach:r,speed:850,length:0,seen:new Set(),land,power:93*k,heal:enhanced?5:3})
      w.emit('wheel')
      break
    }
    case 'flame':{
      const extra=t<w.fireLotusUntil
      if(extra)w.fireLotusUntil=0
      fx(w,key,p,148,.84,{extra})
      w.emit('lycoris')
      w.after(.17,()=>{
        if(enhanced)zone(w,'emberField',p,116,2,k)
        if(extra)bloodBurst(w,p,213,40*k)
        const hits=area(w,p,148,71*k)
        for(const q of hits)fire(w,q)
        land(hits[0])
      })
      break
    }
    case 'prison':
      fx(w,key,p,127,enhanced?1.59:.94)
      w.emit('bone')
      w.after(.14,()=>{
        const hits=area(w,p,127,67*k)
        for(const q of hits)if(q.type!==5)q.stun=Math.max(q.stun||0,enhanced?1.3:.65)
        land(hits[0])
      })
      break
    case 'venom':
      zone(w,'poisonField',p,enhanced?211:172,enhanced?3.35:2.35,k)
      w.emit('moth')
      land(e)
      break
    case 'curse':{
      const foes=w.nearest(),q=foes.find(o=>o.type===5)||foes.find(o=>o.type===4)||foes[0]
      if(!q)break
      w.quarry=q;q.branded=t+(enhanced?9:6);w.markedAt=t
      if(enhanced)fire(w,q)
      fx(w,key,q,102,.62)
      w.emit('phantom')
      w.hit(q,58*k,red)
      land(q)
      break
    }
    case 'embers':
      if(enhanced)zone(w,'emberField',p,132,2,k)
      zone(w,'emberField',h,178,t<w.fireUntil?3:2,k)
      w.emit('river')
      land(e)
      break
    case 'sacrifice':{
      pay(w,enhanced?1:3)
      const r=enhanced?235:198
      fx(w,key,p,r,.83,{from:pos(h)})
      w.emit('sacrifice')
      w.after(.16,()=>area(w,p,r,124*k))
      land(e)
      break
    }
    case 'burn':
      for(const q of bloodBurst(w,p,175,59*k))fire(w,q)
      break
    case 'drain':{
      const marked=alive(w.quarry)&&w.quarry.branded>t?w.quarry:null
      const hits=bloodBurst(w,marked||p,119,(marked?97:51)*k,'curse')
      leech(w,marked||hits[0]||p,4,'夺魂')
      break
    }
    case 'detonate':
      for(const q of w.nearest().filter(q=>q.burn>t||q.poison>t).slice(0,4))bloodBurst(w,q,84,48*k,'toxin')
      bloodBurst(w,p,106,39*k)
      break
    case 'siphon':{
      const hits=bloodBurst(w,h,300,49*k,'siphon')
      leech(w,hits[0],Math.min(5,hits.length*2),'噬魂')
      break
    }
    case 'execute':{
      const q=w.nearest().sort((x,y)=>x.hp/x.maxhp-y.hp/y.maxhp)[0]
      if(q){
        fx(w,key,q,102,.46)
        w.hit(q,(63+95*(1-q.hp/q.maxhp))*k,red)
      }
      break
    }
    default:throw new Error('Unknown school action '+key)
  }
}
export function soulAttack(w,e){
  const h=w.hero
  ray(w,'specter',h,direction(h,e),dist(h,e),32,61,q=>leech(w,q,4,'魔神'))
}
export function bloodDash(w){
  const h=w.hero,lv=w.lv,from=pos(h)
  const ignite=w.fireDash&&w.time<=w.fireUntil
  w.fireDash=false
  if(lv[16]){pay(w,2);bloodBurst(w,h,150,57)}
  const target=alive(w.quarry)?w.quarry:w.closest()
  if(w.realmStage>=3&&target)ray(w,'specter',from,direction(h,target),dist(h,target)+85,43,69*.72,()=>{})
  if(lv[6])w.fxAt('trace',from,.86,red,100,{actor:{motion:{...h.motion}},poseTime:w.time})
  const to=pos(h)
  fx(w,'dash',from,43,.49,{to,ignite,follow:h})
  w.after(.16,()=>{
    Object.assign(to,pos(h))
    const hits=strike(w,w.foes.filter(q=>alive(q)&&onLine(q,from,to,q.r+43)),39)
    if(hits.length&&!w.links.length&&w.link('return',hits[0]))bloodArt(w,w.kit.skills[0].master,hits[0])
    if(ignite){
      zone(w,'emberField',h,140,3,1)
      if(lv[6])bloodBurst(w,from,125,48)
      for(const q of hits)fire(w,q)
      if(lv[7]&&hits.includes(w.quarry))w.hit(w.quarry,60,red)
    }
  })
}
