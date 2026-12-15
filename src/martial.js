import {ease} from './motion.js'
import {direction,dist,onLine,point,pos} from './geometry.js'
import {bodyStats} from './schools.js'

const gold='#ffcb61'
const stun=e=>{if(e.type!==5)e.stun=Math.max(e.stun||0,.65)}
const movable=e=>e.type!==5&&!e.charge&&!e.frozen
const fx=(w,kind,p,life,r,extra)=>w.fxAt('martial',p,life,gold,r,{kind,...extra})

// Ordinary techniques and 锻骨 can only top up a low shield. A larger
// shield from an ultimate, trial or wave reward keeps its value and expiry.
export function martialShield(w,value){
  const gain=Math.min(value,bodyStats.shieldLimit-w.armor)
  if(gain>0)w.shield(gain,4)
}

// Impact locations stay fixed after contact, even when the caster moves away.
export function groundStrike(w,p,r,damage,kind='quake',details){
  const list=w.foes.filter(e=>e.hp>0&&dist(e,p)<=(kind==='finale'?r:r+e.r))
  for(const e of list)w.hit(e,damage,gold)
  const life=kind==='finale'?.86:kind==='sweep'?.34:kind==='quake'?.61:.48
  fx(w,kind,p,life,r,{floor:true,...details})
  if(kind==='quake'||kind==='finale'){
    w.shake=Math.max(w.shake,kind==='finale'?15:4)
    w.emit('rock')
  }
  return list
}

export function blockStrike(w,protectedBefore,angle){
  const broken=protectedBefore>0&&!w.armor
  if(protectedBefore){
    w.fistPower=2
    fx(w,broken?'shards':'block',w.hero,.38,66,{a:angle})
    w.emit('brass')
  }
  if(w.realmStage>=2){
    w.after(.05,()=>groundStrike(w,w.hero,180,36,'counter'))
    if(broken&&w.realmStage>=3)w.after(.27,()=>groundStrike(w,w.hero,235,48))
  }
}

// The head of a strike is shared by the painter and the collision sweep.
// Its tail can linger, but can never deal damage a second time.
function launch(w,kind,a,reach,width,damage,contact,heavy=false){
  const h=w.hero,origin=pos(h)
  const flight=reach/(kind==='tiger'?1230:kind==='palm'?1370:1680)
  fx(w,kind,h,flight+.12,width,{origin,tip:origin,a,flight,reach,damage,contact,heavy,seen:new Set()})
  w.emit(kind==='tiger'?'tiger':kind==='fist'?'impactFist':'palm')
}
function advanceStrike(w,f){
  const end=f.kind==='dash'?pos(w.hero):point(f.origin,f.a,f.reach*Math.min(1,f.age/f.flight))
  const start=f.tip
  f.tip=end
  for(const e of w.foes){
    if(e.hp<=0||f.seen.has(e)||!onLine(e,start,end,e.r+f.r))continue
    f.seen.add(e)
    w.hit(e,f.damage,gold)
    f.contact?.(e,f.seen.size)
  }
  if(f.age>=f.flight)f.done=true
}
export function stepMartial(w){
  // Contact can itself add new strikes. They begin on the next tick.
  for(let i=w.fx.length-1;i>=0;i--){
    const f=w.fx[i]
    if(f.type!=='martial'||f.done)continue
    if(f.flight)advanceStrike(w,f)
    else if(f.kind==='dragon')reel(w,f)
  }
}
export function bodyDash(w){
  const h=w.hero,from=pos(h)
  fx(w,'dash',h,.39,43,{origin:from,tip:from,a:Math.atan2(h.dy,h.dx),flight:.15,
    damage:39,seen:new Set(),floor:true,contact(e,n){
      if(n!==1)return
      w.fistPower=2
      w.emit('knuckle')
      if(!w.links.length&&w.link('return',e))groundStrike(w,h,263,100)
    }})
  if(w.lv[17])w.after(.16,()=>martial(w,'tiger',w.closest(),.72))
}

function punch(w,target,k,enhanced){
  const h=w.hero,a=direction(h,target),d=dist(h,target)
  const close=d<200+(target.r||0),heavy=w.fistPower===2
  const damage=(close?62*(w.lv[14]?1.5:1):46)*k
  launch(w,'fist',a,close?295:d+32,close?65:32,damage,(e,n)=>{
    if(n!==1)return
    w.emit(heavy?'heavyFist':'knuckle')
    if(close&&w.lv[12])w.reduce('dash',.3)
    if(close&&enhanced)groundStrike(w,point(e,a,96),119,25*k,'counter')
    if(heavy){
      w.fistPower=0
      groundStrike(w,e,134,damage*.35)
      w.burst(e,gold,18,265)
    }else w.fistPower=Math.min(2,w.fistPower+1)
  },heavy)
}

// Pull in over several frames. An immovable boss still takes the impact,
// but never slides out of its intended attack or arena position.
function reel(w,f){
  const e=f.target,h=w.hero
  if(e.hp<=0||f.age<.15)return
  if(!f.caught){
    f.caught=pos(e)
    w.hit(e,f.damage,gold)
    if(f.enhanced)stun(e)
    f.contact(e)
  }
  const u=ease((f.age-.15)/.18)
  if(movable(e)&&dist(h,e)>108){
    const cap=108+Math.max(0,dist(h,f.caught)-108)*(1-u)
    if(dist(h,e)>cap)Object.assign(e,point(h,direction(h,e),cap))
  }
  if(u>=1)f.done=true
}
function seize(w,k,enhanced,contact){
  const h=w.hero
  w.emit('tiger')
  const targets=w.nearest().slice(0,enhanced?5:3)
  fx(w,'coil',h,.68,209,{floor:true,follow:h})
  for(const [i,e] of targets.entries()){
    fx(w,'dragon',h,.43,85,{follow:h,target:e,floor:true,sign:i%2?1:-1,damage:23*k,enhanced,contact})
  }
}

// Only the originating card supplies a callback. A combo, mastery or blessing
// uses the same attack but cannot spend another link or prime a second combo.
export function martial(w,key,target,k=1,enhanced=false,onContact){
  const h=w.hero,p=pos(target||h),a=target?direction(h,p):h.face>0?0:Math.PI
  const shield=value=>martialShield(w,Math.round(value*k))
  let fired=false
  function contact(e){
    if(!e||fired||!onContact)return
    fired=true
    onContact(e)
  }
  const area=(radius,power,kind)=>groundStrike(w,h,radius,power*k,kind)
  const wear=(kind,r,life)=>fx(w,kind,h,life,r,{follow:h,floor:true})
  switch(key){
    case 'fist':if(target)punch(w,target,k,enhanced);break
    case 'tiger':{
      let guarded=false
      launch(w,key,a,580,enhanced?112:78,94*k,e=>{
        if(!guarded&&e.type>=4){shield(enhanced?8:4);guarded=true}
        contact(e)
      })
      break
    }
    case 'palm':
      launch(w,key,a,dist(h,p)+155,77,93*k,(e,n)=>{
        if(enhanced&&n===1)w.clearOrbs(e,180)
        contact(e)
      })
      break
    case 'barrage':
      for(const j of [-1,0,1])w.after((j+1)*.15,()=>launch(w,'palm',a+j*.23,558,62,49*k))
      break
    case 'pull':seize(w,k,enhanced,contact);break
    case 'hammer':
      fx(w,'hammer',p,.48,172)
      w.after(.24,()=>{
        const hits=groundStrike(w,p,138,83*k)
        hits.forEach(stun)
        contact(hits[0])
        if(enhanced)w.after(.22,()=>groundStrike(w,p,178,44*k,'counter'))
      })
      break
    case 'quake':
      w.after(.15,()=>{
        const hits=area(263,100,'quake')
        if(enhanced)hits.forEach(stun)
        contact(hits[0])
      })
      break
    case 'kick':case 'spin':
      for(let i=0;i<(key==='kick'&&!enhanced?2:3);i++)w.after(.08+.18*i,()=>{
        w.emit('kickSweep')
        const r=184+58*i
        const hits=groundStrike(w,h,r,48*k,'sweep',{index:i,a})
        contact(hits[0])
      })
      break
    case 'roar':case 'stun':{
      wear('lion',key==='roar'?174:132,.56)
      w.emit('lion')
      if(enhanced)w.clearOrbs(h,323)
      const hits=key==='roar'?area(323,76,'roar'):area(284,46,'roar')
      for(const e of hits){
        if(key==='stun')stun(e)
        else if(movable(e))Object.assign(e,point(e,direction(h,e),65))
      }
      contact(hits[0])
      break
    }
    case 'bell':
      if(enhanced)w.clearOrbs(h,226)
      shield(9);wear('bell',179,.75)
      w.emit('bell')
      area(228,70,'counter')
      contact(target||h)
      break
    case 'iron':
      shield(5);wear('iron',132,.48)
      area(202,55+w.armor*(enhanced?1.16:.58),'counter')
      w.emit('brass')
      contact(target||h)
      break
    case 'post':
      if(enhanced)for(const n of [1,2])w.after(n,()=>shield(3))
      w.zones.push({...pos(h),kind:'earthField',age:0,tick:0,r:188,life:2.12,power:k})
      shield(5);w.emit('rock')
      contact(target||h)
      break
    case 'guard':case 'shell':
      if(key==='guard')w.clearOrbs(h,160)
      shield(key==='shell'?12:6)
      wear('iron',143,.5)
      w.emit('brass')
      break
    default:throw new Error('Unknown body technique '+key)
  }
}
