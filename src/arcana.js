import {TAU,dist,onLine,point,direction,pos} from './geometry.js'
import {onElement} from './school-combat.js'

const blue='#83dfff',violet='#c299ff',gold='#ffb55c'
const chill=e=>{e.cold=Math.max(e.cold,2)}
const immobilize=e=>{if(e.type!==5)e.frozen=Math.max(e.frozen,.82)}
const fx=(w,kind,p,life,r,extra)=>w.fxAt('magic',p,life,blue,r,{kind,...extra})

function ground(w,kind,p,r,power,color=blue){
  const hits=w.foes.filter(e=>e.hp>0&&dist(e,p)<=r+e.r)
  for(const e of hits)w.hit(e,power,color)
  fx(w,kind,p,.53,r,{floor:true})
  return hits
}
function field(w,kind,p,r,life,power){
  w.zones.push({...pos(p),kind,r,life,power,tick:0,age:0})
}
function meteor(w,p,power,enhanced,land){
  const to=pos(p)
  fx(w,'meteor',to,.43,137,{fall:.28})
  w.after(.28,()=>{
    const hits=ground(w,'fire',to,137,98*power,gold)
    w.emit('comet')
    w.shake=Math.max(w.shake,3)
    if(enhanced)field(w,'snowField',to,116,1.3,power)
    land?.(hits[0])
  })
}
// Star rays and the delayed moon echo use the same continuous sweep.
// The moving tip is also the renderer's anchor. A ray only hits each unit once.
function ray(w,kind,from,to,r,power,cold){
  const a=direction(from,to),reach=dist(from,to)
  fx(w,kind,from,reach/1860+.13,r,{tip:pos(from),reach,a,power,cold,seen:new Set()})
}
export function moonEcho(w,from,to){
  ray(w,'echo',from,to,38,44,false)
  w.emit('lunar')
}
export function stepMagic(w){
  for(const f of w.fx){
    if(f.type!=='magic'||!f.tip||f.done)continue
    const d=Math.min(f.age*1860,f.reach),tip=point(f,f.a,d)
    for(const e of w.foes){
      if(e.hp<=0||f.seen.has(e)||!onLine(e,f.tip,tip,e.r+f.r))continue
      f.seen.add(e)
      w.hit(e,f.power,blue)
      if(f.cold)chill(e)
    }
    f.tip=tip
    f.done=d===f.reach
  }
}
function prism(w,p,k,enhanced,reflect,land){
  const h=w.hero,a=direction(h,p)
  const lines=(enhanced?[-1,0,1]:[-1,1]).map(i=>({
    from:point(h,a+Math.PI/2,i*86),to:point(p,a,i?85:113),i
  }))
  fx(w,'prism',h,.49,1,{lines,reflect,floor:true})
  w.emit('refract')
  w.after(.13,()=>{
    let first
    for(const {from,to,i} of lines)for(const e of w.foes){
      if(e.hp<=0||!onLine(e,from,to,e.r+(i?29:26)))continue
      first??=e
      w.hit(e,(i?42:35)*k,blue)
    }
    if(reflect)w.clearOrbs(h,205)
    land(first)
  })
}

// A field is cast as soon as it is placed. Targeted spells wait until the
// first impact. Echoes and rewards have no primary callback to repeat a link.
export function conjure(w,key,target,k=1,enhanced=false,onCast){
  const h=w.hero,p=pos(target||h),a=direction(h,p),lv=w.lv
  let fired=false
  function land(e){
    if(!e||fired||!onCast||w.mode!=='play')return
    fired=true
    if(['rain','meteor','prism'].includes(key))onElement(w,e)
    onCast(e)
  }
  switch(key){
    case 'star':{
      const range=Math.min(720,dist(h,p)+100)
      ray(w,key,h,point(h,a,range),16,62*k,enhanced)
      break
    }
    case 'thunder':
      for(const [j,e] of w.nearest().sort((x,y)=>Number(y.cold>0)-Number(x.cold>0)).slice(0,enhanced?3:2).entries()){
        w.marks.push({...pos(e),target:e,kind:'bolt',delay:.16+j*.14,
          r:88*w.spellScale*(lv[14]?1.35:1),power:k,land})
      }
      break
    case 'lotus':case 'vortex':{
      w.zone(key,p)
      const z=w.zones.at(-1)
      z.power=k
      if(enhanced&&key==='vortex')z.life++
      w.emit(key==='lotus'?'fire':'whirl')
      land(target)
      break
    }
    case 'moon':
      for(const j of enhanced?[-2,-1,0,1,2]:[-1,0,1])w.ice(h,a+j*.36,38*k,{moon:true})
      w.emit('lunar')
      land(target)
      break
    case 'shards':{
      const hits=new Map()
      for(let j=0;j<8;j++)w.ice(p,j*TAU/8,25*k,{hits})
      fx(w,'frost',p,.34,126,{floor:true})
      w.emit('ice')
      break
    }
    case 'snow':{
      if(enhanced)w.shield(Math.round(5*k),4)
      for(let j=0;j<9;j++)w.ice(h,j*TAU/9+w.time,38*k,{snow:true,primary:!!onCast})
      const hits=ground(w,'ward',h,153,22*k)
      hits.forEach(chill)
      if(hits.length&&onCast)onElement(w,hits[0])
      w.emit('frostcall')
      land(target)
      break
    }
    case 'meteor':meteor(w,p,k,enhanced,land);break
    case 'stars':
      for(let i=0;i<3;i++)w.after(.18*i,()=>meteor(w,point(p,i*TAU/3,74),k*.63))
      break
    case 'rain':
      for(const [i,e] of w.nearest().slice(0,enhanced?5:3).entries()){
        const fall=.18+i*.062
        fx(w,'rain',e,fall+.14,73,{follow:e,fall})
        w.after(fall,()=>{
          if(e.hp<=0)return
          chill(e);w.hit(e,63*k,blue)
          fx(w,'freeze',e,.36,76,{floor:true})
          land(e)
        })
      }
      w.emit('sleet')
      break
    case 'trail':{
      const life=w.inFrost(h)?3:1.5
      const m=h.motion,angle=m.fromX===h.x&&m.fromY===h.y?a:direction({x:m.fromX,y:m.fromY},h)
      field(w,'snowField',h,122,life,k)
      if(enhanced)field(w,'snowField',point(h,angle,150),122,life,k)
      w.emit('glide')
      land(target)
      break
    }
    case 'prism':case 'mirror':prism(w,p,k,enhanced,key==='mirror',land);break
    case 'circle':
      field(w,'runeField',p,enhanced?182:148,enhanced?3.4:2.4,k)
      w.emit('sigil')
      land(target)
      break
    case 'chain':{
      const list=w.nearest().slice(0,3)
      if(list.length)w.fxAt('arc',h,.36,violet,1,{nodes:[h,...list].map(pos)})
      for(const e of list)w.hit(e,49*k,violet)
      w.emit('arc')
      break
    }
    case 'freeze':case 'frost':
      for(const e of ground(w,key,key==='freeze'?h:p,196,42*k)){
        chill(e)
        if(key==='freeze')immobilize(e)
      }
      w.emit('frostcall')
      break
    case 'burn':
      for(const e of ground(w,'fire',p,175,59*k,gold))e.burn=Math.max(w.time+2,e.burn||0)
      w.emit('fire')
      break
    case 'ward':
      w.clearOrbs(h,160);w.shield(Math.round(6*k),4)
      fx(w,key,h,.62,136,{floor:true,follow:h})
      w.emit('sigil')
      break
    case 'nova':ground(w,key,p,196,71*k,violet);w.emit('arc');break
    default:throw new Error('Unknown spell '+key)
  }
}
export function snowDash(w){
  const h=w.hero,from=pos(h)
  if(w.lv[12])w.speedEnd=w.time+2
  if(w.lv[16])for(const e of ground(w,'freeze',h,136,27))if(e.type!==5)e.frozen=Math.max(1,e.frozen)
  const end=pos(from)
  fx(w,'dash',from,.54,43,{target:h,end,floor:true})
  w.emit('glide')
  w.after(.16,()=>{
    Object.assign(end,pos(h))
    const list=w.foes.filter(e=>e.hp>0&&onLine(e,from,h,43+e.r))
    for(const e of list)w.hit(e,39,blue)
    if(list.length&&!w.links.length&&w.link('return',list[0]))conjure(w,'frost',list[0])
  })
}
