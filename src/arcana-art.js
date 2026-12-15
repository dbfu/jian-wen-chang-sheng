import {fireLotus,whirlpool,runeField,thunder,talisman,ribbons,meteor,eruption,sparks,discharge} from './ink-art.js'
import {atlasTiles,circle,halo} from './brush.js'
import {TAU,direction,dist,clamp} from './geometry.js'
import {ease,pulse} from './motion.js'

const {cos,sin,PI}=Math
const sat=x=>clamp(x,0,1)
const sides=[-1,1],blue='#5cc6ff',violet='#9747ff'
export const iceTiles={
  sigil:[18,1,395,384],moon:[419,5,393,378],peaks:[834,8,420,357],
  star:[1,479,413,190],bird:[422,392,410,386],icicle:[964,378,158,393],
  burst:[3,787,406,390],fracture:[421,791,402,382],frost:[835,780,416,402]
}
export function light(c,art,key,x,y,w,h,alpha=1,a=0){
  if(alpha<=0||w<1||h<1)return
  c.save();c.translate(x,y)
  if(a)c.rotate(a)
  // Layered ice and fire can share a pixel for several seconds. Screen keeps
  // highlights below clipping, while thin flying shards keep their bright edge.
  c.globalCompositeOperation=key==='icicle'?'lighter':'screen'
  c.globalAlpha*=alpha
  c.drawImage(art.iceTile(key),-w/2,-h/2,w,h)
  c.restore()
}
export function arcanaArt(images){
  const ice=images['glacier-light']
  return {ice,iceTile:atlasTiles(ice,iceTiles),ink:images['arcana-ink'],avatar:images.celestial}
}
function dust(c,t,r,n,color){
  c.save();c.globalCompositeOperation='lighter'
  const alpha=c.globalAlpha
  for(let j=0;j<n;j++){
    const u=(t*(.53+j%5*.12)+j*.618+3)%1
    const a=j*2.4+t*.36,d=r*(.44+.54*(j%9)/8)
    const x=d*cos(a),y=d*sin(a)-u*r*.51
    c.globalAlpha=alpha*sin(u*PI)
    c.fillStyle=j%3?color:'#ffffff'
    c.fillRect(x-1,y-1,2+j%2,2+j%3)
    if(!(j%4)){
      halo(c,x,y,13,color,.78)
      c.fillRect(x-5,y,10,1);c.fillRect(x,y-7,1,14)
    }
  }
  c.restore()
}
export function celestial(c,art,x,y,size,t,opacity){
  c.save();c.translate(x,y);c.scale(size/400,size/400)
  c.globalCompositeOperation='source-over'
  c.globalAlpha*=opacity
  halo(c,0,-56,264,'#3c56ed',.77)
  light(c,art,'sigil',0,-61,462,462,.77,t*.32)
  c.drawImage(art.avatar,-200,-200,400,400)
  // The hands hold a fire lotus and a thunder star. Their orbits are local to
  // the palms, even when the projection rises or follows the caster.
  for(const sign of sides){
    const px=sign*160,py=-88+7*sin(4*t+sign)
    halo(c,px,py,62,sign<0?'#ff643b':violet,.91)
    c.save();c.translate(px,py)
    if(sign<0)fireLotus(c,art,t,39,.5+.4*sin(t*6),true)
    else discharge(c,54,Math.floor(t*13),.97)
    c.restore()
    for(let j=0;j<3;j++){
      const a=t*3+j*TAU/3
      circle(c,px+cos(a)*41,py+sin(a)*15,2.2,'#fffcdc')
    }
  }
  c.globalCompositeOperation='lighter'
  for(const sign of sides)halo(c,sign*13,-98,9,blue,.86)
  dust(c,t,230,42,blue)
  c.restore()
}
export function frostSeal(c,t,k,art){
  // The picker uses a transparent canvas. Clip the atlas to the opaque disc.
  c.save()
  c.beginPath();c.arc(0,0,140,0,TAU);c.clip()
  light(c,art,'sigil',0,0,296,296,.97,t*.28)
  light(c,art,'frost',0,0,241,241,.46*k,-t*.4)
  c.restore()
}
export function frostAscension(c,art,t,wide,lift){
  c.save();c.globalAlpha*=lift
  const rise=ease(t/.55)
  light(c,art,'sigil',0,139,573,126,.88)
  for(const s of sides){
    const x=s*wide*(167+62*rise),y=-45+sin(t*3)*12
    light(c,art,'sigil',x,y,182,182,.71,s*t*.74)
    talisman(c,art,x,y,105,s*.14*cos(t*3),.96)
    for(let j=0;j<7;j++){
      const a=j*TAU/7+t*.62
      light(c,art,'icicle',x+s*cos(a)*122,y+sin(a)*122,17,48,.75,-PI/2+s*a)
    }
  }
  dust(c,t,309,44,blue)
  c.restore()
}
export function avatarField(c,art,w,h,t){
  const age=t-w.hero.motion.ultAt,remaining=Math.max(2.32-age,w.formEnd-t)
  if(age<0||remaining<=0)return
  const lift=ease(age/.34),rest=ease((age-1.67)/.6),start=w.ultAt
  const x=start.x+(h.x-start.x)*rest,y=start.y+(h.y-start.y)*rest
  const vanish=1-ease((age-1.21)/.45)
  const power=lift*ease(remaining/.48)*(.91*vanish+.42*rest)
  if(power>0)celestial(c,art,x,y-59-62*lift+rest*15+sin(t*4)*5,278+93*lift-149*rest,age,power)
  if(age>=1.18&&age<2.14){
    const u=(age-1.18)/.96,spread=ease(u/.51),rise=171*ease(u/.84)
    const size=184+386*spread
    const alpha=ease(u/.32)*(1-ease((u-.56)/.44))
    halo(c,start.x,start.y-14-rise,size*.73,'#031445',.91*alpha)
    light(c,art,'bird',start.x,start.y-14-rise,size,size*.89,alpha)
    light(c,art,'frost',start.x,start.y,620*spread,620*spread,.29*alpha,-u)
  }
}
function iceField(c,art,z,t){
  const r=z.r,grow=ease(t/.34),burst=pulse(t-1.35,.37,.91)
  const power=1-ease((t-1.8)/.64)
  const d=r*2.15
  circle(c,0,0,r,'#04265f54')
  circle(c,0,0,r,'#aaf1ffd4',2.4)
  light(c,art,'fracture',0,0,d*grow,d*grow,.17+.25*burst)
  light(c,art,'sigil',0,0,d,d,.22+.12*power,-t*.12)
  light(c,art,'frost',0,0,d*grow,d*grow,.34+.31*burst,t*.29)
  circle(c,0,0,r-11,'#78ccff91',1)
  for(let i=0;i<12;i++){
    const a=TAU*i/12,lift=ease((t-.038*i)/.28)
    const height=(79+12*sin(t*4+i)+burst*77)*lift
    const x=cos(a)*(r-8),y=sin(a)*(r-8)
    light(c,art,'icicle',x,y,height*.42,height,.62+.29*power,a-PI/2)
    halo(c,x,y,24,blue,lift*.85)
    c.beginPath();c.arc(0,0,r-6,a+.042,a+.24);c.strokeStyle='#cbf2ffd9';c.lineWidth=2;c.stroke()
  }
  dust(c,t,r,66,blue)
}
export function magicZone(c,art,z){
  const t=z.age,r=z.r,d=r*2.2
  c.save();c.translate(z.x,z.y)
  c.globalAlpha*=ease((z.life-t)/.31)
  const beat=sat(z.tick/.39)
  if(z.kind==='frost')iceField(c,art,z,t)
  else{
    const size=d*(.48+.52*ease(t/.21))
    if(z.kind==='lotus')fireLotus(c,art,t,r,beat)
    else if(z.kind==='vortex')whirlpool(c,art,t,r)
    else if(z.kind==='runeField')runeField(c,art,t,r,beat)
    else{
      light(c,art,'fracture',0,0,size,size,.62)
      light(c,art,'frost',0,0,size,size,.72,-t*.83)
      for(let i=0;i<5;i++){
        const a=i*TAU/5
        light(c,art,'peaks',r*.69*cos(a),r*.69*sin(a)-13,57,55,.58)
      }
    }
  }
  c.restore()
}
export function meteorGauge(c,w,h){
  if(!w.lv[18])return
  c.save();c.translate(h.x,h.y)
  // The fourth cast calls an additional meteor.
  for(let j=0;j<3;j++){
    const active=j<w.casts%4
    const x=17*(j-1)
    circle(c,x,48,5.5,'#0b183e');circle(c,x,48,5,'#bcdcff',1.3)
    if(active){halo(c,x,48,12,'#ffc037');circle(c,x,48,3,'#fff5b3')}
  }
  c.restore()
}
export function magicShot(c,art,s,x,y){
  if(s.moon){
    light(c,art,'moon',x,y,92,95,.92,s.a+PI)
    light(c,art,'moon',x-16*cos(s.a),y-16*sin(s.a),60,65,.53,s.a+PI)
  }else{
    light(c,art,'icicle',x-19*cos(s.a),y-19*sin(s.a),s.snow?36:29,92,1,s.a-PI/2)
  }
}
export function frozenUnit(c,art,x,y,size){
  halo(c,x,y+size*.21,size*.55,blue,.51)
  light(c,art,'peaks',x,y+size*.14,size*1.03,size*.86,.56)
}

function rain(c,art,f){
  const t=f.age,progress=sat(t/f.fall),remain=1-ease((t-f.fall)/.13)
  const height=(1-progress**2)*277
  light(c,art,'sigil',0,0,98,68,.67*remain,t*2)
  light(c,art,'icicle',0,-height-98,84,210,remain)
}
function shower(c,art,r,u){
  const reach=1-(1-u)**4
  light(c,art,'fracture',0,0,2*r*reach,2*r*reach,.53*(1-u))
  light(c,art,'frost',0,0,r*2.24*reach,r*2.24*reach,.72*(1-u),u)
  for(let j=0;j<16;j++){
    const a=TAU*j/16,d=r*(.43+.36*(j%2))*reach
    const h=(j%2?241:155)*pulse(u,.24,1)
    light(c,art,'peaks',d*cos(a),d*sin(a)-h*.36,h*.92,h,.86*(1-u))
  }
  for(let i=0;i<47;i++){
    const a=i*2.4,d=r*(.35+(i%8)*.11)*reach
    const x=cos(a)*d,y=sin(a)*d-u*(1-u)*(i%4)*150
    light(c,art,'icicle',x,y,15+i%3*6,63,1-u,a+u*6)
  }
}
export function magicEffect(c,art,f){
  const p=f.follow||f,t=f.age,u=sat(t/f.life),r=f.r
  const fade=1-ease((u-.13)/.87),expand=1-(1-u)**4
  c.save();c.translate(p.x,p.y)
  switch(f.kind){
    case 'star':case 'echo':{
      const d=dist(f.tip,f),alpha=sat((f.life-t)/.13)*ease(d/52)
      c.rotate(f.a)
      if(f.kind==='star'){
        light(c,art,'star',d-50,0,169,77,alpha)
        light(c,art,'star',d-117,0,206,46,alpha*.38)
      }else light(c,art,'moon',d,0,139,144,alpha,PI)
      break
    }
    case 'dash':{
      const end=t<.16?f.target:f.end
      c.rotate(direction(f,end))
      const n=dist(f,end)
      light(c,art,'star',n*.47,0,n*1.52,137,fade)
      for(let j=0;j<4;j++){
        const size=82+28*sin(t*5+j)
        light(c,art,'sigil',n*j/4,0,size,size*.68,.73*fade,t*2+j)
      }
      break
    }
    case 'prism':ribbons(c,art,f);break
    case 'rain':rain(c,art,f);break
    case 'meteor':meteor(c,art,f);break
    case 'bolt':
      thunder(c,art,f,u)
      if(f.frozen)light(c,art,'peaks',0,-31,r*1.46,r,.81*fade)
      break
    case 'shatter':shower(c,art,r,u);break
    case 'strike':{
      const size=r*(.72+expand*.8)
      if(['#ff5f16','#ffb55c','#ff6336','#cd7fff','#c299ff'].includes(f.color))sparks(c,f.color,size,f.a,.9*fade)
      else light(c,art,'burst',0,0,size,size,.64*fade,f.a)
      break
    }
    case 'fire':eruption(c,art,f,u);break
    case 'nova':case 'resonance':{
      const size=r*2.24*expand
      discharge(c,size*.49,Math.floor(t*17)+f.x*.12,fade)
      if(f.kind==='resonance')light(c,art,'burst',0,0,size*1.21,size*1.21,fade*.86,-u)
      break
    }
    case 'freeze':case 'ward':case 'frost':{
      const size=r*2.15*expand
      light(c,art,'frost',0,0,size,size,fade,t)
      if(f.kind==='freeze')light(c,art,'peaks',0,-r*.35,1.67*r,r*1.29*expand,fade)
      else light(c,art,'sigil',0,0,size*.87,size*.87,.9*fade,-u*1.14)
      break
    }
  }
  c.restore()
}
