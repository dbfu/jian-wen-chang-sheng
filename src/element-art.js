import {circle,halo,path} from './brush.js'
import {burning} from './ink-art.js'
import {TAU,clamp} from './geometry.js'

const {sin,cos,PI}=Math
const ivory='#fff4b0',frost='#a8f9ff'
function flame(c,x,y,scale,a){
  c.save();c.translate(x,y);c.rotate(a);c.scale(scale,scale)
  path(c,'M0 2Q-18 -3 -11 -22L-6 -15Q-1 -20 -6 -39Q9 -31 7 -15L12 -21Q18 -3 0 2','#fa4916','#ffa32a',1.6)
  path(c,'M0 1Q-8 -2 -2 -14L0 -8L4 -19Q10 -2 0 1','#ffe671')
  c.restore()
}

function snow(c,x,y,r){
  c.save();c.translate(x,y);c.scale(r/12,r/12)
  for(let i=0;i<6;i++){
    c.rotate(TAU/6)
    path(c,'M0 0V-12M-4 -9L0 -6L4 -9',null,'#153362',4)
    path(c,'M0 0V-12M-4 -9L0 -6L4 -9',null,'#d3ffff',2)
  }
  c.restore()
}

export function elementalStatus(c,e,t,arcana){
  if(e.cold>0&&!(e.frozen>0)){
    c.save()
    c.translate(e.x,e.y+e.size*.27)
    c.globalAlpha=clamp(e.cold*3,0,1)
    c.beginPath();c.ellipse(0,0,e.r+6,(e.r+6)*.32,0,0,TAU)
    c.strokeStyle='#5adbff';c.lineWidth=2;c.stroke()
    snow(c,e.r*.91,0,12)
    c.restore()
  }
  if(e.burn>t){
    c.save()
    c.globalAlpha=clamp((e.burn-t)*3,0,1)
    const y=e.y+e.size*.33
    if(arcana)burning(c,arcana,e,t)
    else{
      halo(c,e.x,y,Math.min(80,e.r*2),'#ff4c00',.72)
      for(let i=-1;i<=1;i++){
        const phase=t*11+i*8+e.seed
        flame(c,e.x+i*e.r*.69,y+cos(phase)*2,.59+.14*sin(phase)+.14*Math.abs(i),sin(phase)*.26)
      }
    }
    c.restore()
  }
  if(e.seal>t){
    c.save();c.translate(e.x,e.y)
    const r=e.r+14
    circle(c,0,0,r,'#bc70ff',2)
    for(let i=0;i<3;i++){
      c.rotate(TAU/3)
      c.save();c.translate(0,-r)
      path(c,'M2 -13L-9 1H-2L-5 13L9 -2H1L5 -13Z','#bb52ff','#ffe4ff',1.7)
      c.restore()
    }
    c.restore()
  }
}

export function fireLotus(c,z,t,r,dual){
  c.globalCompositeOperation='source-over'
  const paired=z.pair&&z.age<z.heatEnd
  // Leave the throat of a combined vortex visible regardless of cast order.
  c.save()
  if(paired)c.globalAlpha*=.61
  const g=c.createRadialGradient(0,0,0,0,0,r)
  g.addColorStop(0,paired?'#da421100':'#ffe668ed')
  g.addColorStop(.53,'#ff441799');g.addColorStop(1,'#6d0a10a5')
  circle(c,0,0,r,g)
  circle(c,0,0,r,'#ffb644',2.2)
  for(let j=0;j<2;j++){
    c.save()
    c.rotate(j?PI/8-t*.43:t*.25)
    const scale=r*(j?.7+.046*sin(t*7):.99)/100
    c.scale(scale,scale)
    const petal=c.createLinearGradient(0,0,0,-100)
    petal.addColorStop(0,'#ffef8c98');petal.addColorStop(.65,j?'#ff6400ad':'#e019199f')
    petal.addColorStop(1,j?'#ffcc39d1':'#ff5b08cf')
    for(let i=0;i<8;i++){
      c.rotate(TAU/8)
      const icy=dual&&i%2===1&&!j
      path(c,'M0 -5Q-31 -41 -13 -72L0 -99L13 -72Q31 -41 0 -5',icy?'#3488e5b5':petal,icy?frost:j?'#ffe774':'#ffb94e',1.6)
      path(c,'M0 -89Q-15 -65 -11 -42Q-10 -62 0 -89',icy?'#cffaff':'#ffd757')
    }
    c.restore()
  }
  c.restore()
  for(let i=0;i<12;i++){
    const a=i*TAU/12+t*.25,d=r*.89
    const x=d*cos(a),y=d*sin(a)
    const v=(i*.38+t*1.22)%1
    if(i%2===0)flame(c,x,y,(z.minor?.51:.8)+.19*sin(i+t*11),sin(i+t*5)*.32)
    circle(c,x+6*sin(i+t*3),y-56*v,2.9*(1-v),ivory)
  }
  if(!paired)halo(c,0,0,r*.72,'#ffbe20',.7)
}

export function vortex(c,z,t,r){
  c.globalCompositeOperation='source-over'
  const paired=z.pair&&z.pair.age<z.pair.life
  const tint=paired?'#ff9a41':'#51d9ff'
  const g=c.createRadialGradient(0,0,0,0,0,r)
  g.addColorStop(0,'#060319fa');g.addColorStop(.32,'#121053ed')
  g.addColorStop(.72,paired?'#83232a45':'#046cca73')
  g.addColorStop(1,'#00deff05')
  circle(c,0,0,r,g);circle(c,0,0,r,tint+'a9',1.6)
  c.save();c.rotate(t*1.65)
  c.scale(r/100,r/100)
  for(let i=0;i<6;i++){
    c.rotate(TAU/6)
    path(c,'M99 0C57 -5 16 -60 -27 -20Q-47 4 -14 19Q-57 -16 -3 -23Q14 -25 54 -6Q80 4 99 0',i%2?'#417dffc6':tint+'aa')
    path(c,'M98 0C48 0 19 -63 -30 -16',null,i%2?'#a3bfff':tint,1)
  }
  c.restore()
  for(let i=0;i<15;i++){
    const u=(t*1.14+i*.233)%1,a=i*2.4+u*3.6
    const d=r*(1-.8*u)
    c.save();c.translate(d*cos(a),d*sin(a));c.rotate(a+1.95)
    c.globalAlpha*=sin(u*PI)
    path(c,'M-30 -1Q-15 -3 1 -3L9 0L1 3Q-12 1 -30 -1',i%2?tint:'#d9fcff')
    c.restore()
  }
  circle(c,0,0,r*.18,'#07091f')
  circle(c,0,0,r*.19,tint,3)
}

// A real charge is shown only when a sword is stored or a heat tick has accrued.
export function fieldCharge(c,z,{cam,w,h}){
  const burning=!!z.heat
  const dx=z.x-cam.x,dy=z.y-cam.y
  if(Math.abs(dx)>w/2+z.r*.68||Math.abs(dy)>h/2+z.r*.68)return
  const x=cam.x+clamp(dx,56-w/2,w/2-56)
  const y=cam.y+clamp(dy+z.r*(!burning&&z.pair?-.78:.78),30-h/2,h/2-30)
  let count=z.stock||0
  if(burning){
    for(const heat of z.heat.values())if(heat>0)count=Math.max(count,Math.min(3,Math.floor((heat+.001)/.6)))
  }
  c.save()
  c.translate(x,y)
  c.globalAlpha=clamp((z.life-z.age)*4,0,1)
  for(let i=0;i<3;i++){
    const x=(i-1)*30
    circle(c,x,0,13,'#0b1423de')
    circle(c,x,0,13,burning?'#ff9944':'#ffde89',1.6)
    if(i>=count)continue
    if(burning)flame(c,x,8,.56,0)
    else{
      c.save();c.translate(x,0);c.rotate(.57)
      path(c,'M-3 -4L0 -11L3 -4V3H6V5H1V10H-1V5H-6V3H-3Z',ivory)
      c.restore()
    }
  }
  c.restore()
}

export function moonBlade(c,s,t){
  c.globalCompositeOperation='source-over'
  const edge=s.returning?'#ffefa3':'#ccffff'
  halo(c,0,0,68,'#269bff',.83)
  path(c,'M-30 -60Q56 0 -30 60Q16 0 -30 -60Z','#347bda',edge,2.3)
  path(c,'M-23 -53L5 -16L-4 0L5 16L-23 53Q50 0 -23 -53','#82ebff')
  path(c,'M-10 -47Q38 0 -10 47Q27 0 -10 -47',edge)
  path(c,'M-25 0L-8 -8L7 0L-8 8Z','#3975bf',edge,2)
  for(const sign of [-1,1]){
    c.save();c.scale(1,sign);c.translate(-20+sin(t*14)*3,29)
    path(c,'M-12 0L0 -4L11 0L0 4Z',edge)
    c.restore()
  }
}

export function thunderMark(c,m,t){
  c.save();c.translate(m.x,m.y)
  c.rotate(t*2.2)
  const r=m.r
  circle(c,0,0,r,'#753cff24')
  for(let i=0;i<3;i++){
    c.rotate(TAU/3)
    c.beginPath();c.arc(0,0,r,-.84,.84)
    c.strokeStyle='#d295ff';c.lineWidth=2;c.stroke()
    c.save();c.translate(r,0)
    path(c,'M-11 3L-3 -7V-2L9 -6L0 6V1Z','#f6d6ff','#7834c3',1.2)
    c.restore()
  }
  c.restore()
}

export function electricRing(c,r,t){
  c.save()
  c.globalCompositeOperation='source-over'
  circle(c,0,0,r,'#7621cf46')
  c.beginPath()
  for(let i=0;i<=48;i++){
    const a=TAU*i/48,d=r*(.94+.06*sin(i*31+Math.floor(t*12)))
    c.lineTo(cos(a)*d,sin(a)*d)
  }
  c.closePath();c.lineWidth=7;c.strokeStyle='#9535ff8a';c.stroke()
  c.lineWidth=2.3;c.strokeStyle='#f3d6ff';c.stroke()
  c.restore()
}

export function fireRoad(c,p,t){
  const dx=p.b.x-p.a.x,dy=p.b.y-p.a.y
  const steps=Math.max(1,Math.ceil(Math.hypot(dx,dy)/31))
  c.save()
  c.globalAlpha=clamp((p.end-t)*3,0,1)
  c.lineCap='round'
  c.beginPath();c.moveTo(p.a.x,p.a.y);c.lineTo(p.b.x,p.b.y)
  c.strokeStyle='#ff682a52';c.lineWidth=80;c.stroke()
  c.strokeStyle='#ffaf51b2';c.lineWidth=5;c.stroke()
  c.globalCompositeOperation='source-over'
  for(let i=0;i<=steps;i++){
    const u=i/steps,x=p.a.x+dx*u,y=p.a.y+dy*u
    const a=i*5.3+t*10
    halo(c,x,y,38,'#ff5316',.52)
    flame(c,x,y+9,.83+.22*sin(a),.35*sin(a*.8))
    circle(c,x+cos(a)*12,y-42*((i*.73+t*2)%1),2,'#ffd176')
  }
  c.restore()
}

export function iceTurn(c,f,u){
  c.rotate(f.a)
  c.translate(18*u,0)
  for(const x of [-11,5]){
    c.beginPath();c.moveTo(x-11,-22);c.lineTo(x+4,0);c.lineTo(x-11,22)
    c.strokeStyle='#9cefff';c.lineWidth=4;c.stroke()
  }
  halo(c,0,0,36,f.color,.6)
}
