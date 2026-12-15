import {buffer,circle,halo} from './brush.js'
import {direction,dist,TAU,clamp} from './geometry.js'
import {ease,pulse} from './motion.js'

const {cos,sin,PI}=Math
const ivory='#fff2c4',gold='#ffbd59',jade='#6de4d8',lilac='#a79dff'
const pieces={
  dragon:[0,0,412,407],wave:[425,48,392,320],paper:[988,0,125,416],
  petal:[83,425,254,406],flame:[474,418,290,422],stone:[885,462,315,333],
  cloud:[0,912,416,257],silk:[426,928,405,206],ink:[841,845,399,392]
}
// The ink and the lit edges have different jobs. Preserve the dark pigment
// over pale maps, then add a small amount of light only where energy flows.
function paint(c,art,key,x,y,w,h,a=0,alpha=1){
  if(alpha<=0||w<.5||h<.5)return
  c.save();c.translate(x,y);c.rotate(a)
  c.globalAlpha*=alpha
  c.drawImage(art.ink,...pieces[key],-w/2,-h/2,w,h)
  c.restore()
}
function stroke(c,path,color,width){
  c.lineWidth=width;c.strokeStyle=color;c.stroke(path)
}
function glint(c,x,y,r,color){
  halo(c,x,y,r*2.5,color,.73)
  c.beginPath()
  c.moveTo(x-r,y);c.lineTo(x-r*.13,y-r*.14);c.lineTo(x,y-r*1.32)
  c.lineTo(x+r*.13,y-r*.14);c.lineTo(x+r,y);c.lineTo(x+r*.13,y+r*.14)
  c.lineTo(x,y+r*1.32);c.lineTo(x-r*.13,y+r*.14);c.closePath()
  c.fillStyle='#fffce5';c.fill()
}
function ground(c,art,r,t,color){
  halo(c,0,0,r*1.47,'#020a1a',.94)
  paint(c,art,'ink',0,0,r*2.13,r*2.13,-.27,.72)
  circle(c,0,0,r,color+'82',1)
  for(let i=0;i<3;i++){
    const a=i*TAU/3+t*.68
    c.beginPath();c.arc(0,0,r-2,a-.56,a+.26)
    c.strokeStyle=color;c.lineWidth=1.65;c.stroke()
    glint(c,(r-2)*cos(a+.26),(r-2)*sin(a+.26),5.4,color)
  }
}
function petals(c,art,t,r,count,delay,angle){
  for(let i=0;i<count;i++){
    const open=ease((t-delay-.042*(i%3))/.33)
    if(!open)continue
    const a=angle+TAU*i/count
    const h=r*(.24+.74*open+.044*sin(t*5+angle+i*.6))
    paint(c,art,'petal',cos(a)*h*.54,sin(a)*h*.54,h*.58,h,a+PI/2,.92*open)
  }
}
export function fireLotus(c,art,t,r,beat,hand=false){
  c.save()
  if(!hand)ground(c,art,r,t,'#ffa463')
  halo(c,0,0,r*1.33,'#c02810',.84)
  // Stagger the opening of the outer sepals and the inner corolla.
  const bloom=hand?t+1:t
  petals(c,art,bloom,r*.92,hand?7:10,.04,.06*sin(t*1.6))
  petals(c,art,bloom,r*(.68+.06*beat),hand?5:7,.15,.34-.11*sin(t*1.9))
  c.globalCompositeOperation='screen'
  halo(c,0,0,r*.98,'#ff5914',.94)
  halo(c,0,0,r*(.34+.31*beat),'#ffce6c')
  const count=hand?5:11
  for(let i=0;i<count;i++){
    const a=i*TAU/count,d=r*(.39+.22*cos(i*14))*ease(bloom/.45)
    const h=r*(.65+.17*sin(a*3+t*8))
    paint(c,art,'flame',d*cos(a),d*sin(a)-h*.3,h*.57,h,.3*cos(a+t*2.3),.86)
  }
  glint(c,0,0,r*(.17+.17*beat),gold)
  c.restore()
  if(hand)return
  for(let i=0;i<19;i++){
    const u=(t*(.46+i%4*.11)+i*.618)%1
    const a=i*2.4,d=r*(.36+.54*u)
    const x=d*cos(a)+sin(a+u*4)*15,y=d*sin(a)-u*r*.69
    const s=sin(PI*u)
    if(i%4===0)paint(c,art,'petal',x,y,5+7*Math.abs(sin(i+u*5)),23,a+3*u,s)
    else glint(c,x,y,(2+i%5)*s,gold)
  }
}
export function burning(c,art,e,t){
  const y=e.y+e.size*.32,h=Math.min(e.size*.59,52)
  halo(c,e.x,y,h,'#ff560a',.67)
  paint(c,art,'flame',e.x,y-h*.25,h*.77,h,.14*sin(t*9+e.seed),.97)
  glint(c,e.x,y,h*.12,gold)
}
export function whirlpool(c,art,t,r){
  const grow=.42+.58*ease(t/.38),turn=t*1.43
  ground(c,art,r,t,jade)
  c.save();c.scale(grow,grow)
  halo(c,0,0,r*1.2,'#016a83')
  for(let j=0;j<3;j++){
    const d=r*(1.83-.39*j)
    paint(c,art,'wave',0,0,d,d*.87,turn*(1+j*.43)+j*2.4,.72-j*.11)
  }
  halo(c,0,0,r*.63,'#000b20')
  // Spiralling threads tighten and speed up toward the eye.
  c.save();c.globalCompositeOperation='screen'
  const alpha=c.globalAlpha
  for(let j=0;j<14;j++){
    const u=(t*.79+j*.618)%1
    const line=new Path2D()
    let x,y
    for(let k=0;k<=12;k++){
      const p=u+.012*(k-12),a=turn+j*2.4+4*p*p,d=r*(1-.88*p)
      x=d*cos(a);y=d*sin(a)
      line.lineTo(x,y)
    }
    c.globalAlpha=sin(u*PI)*.86*alpha
    stroke(c,line,j%3?jade:ivory,1+j%2)
    glint(c,x,y,4+j%3,jade)
  }
  c.restore()
  const size=(1.94+.06*cos(t*4.3))*r
  const angle=turn*.74-.52+.13*sin(t*4.1)
  paint(c,art,'dragon',0,0,size,size,angle,ease(t/.37)*.91)
  paint(c,art,'wave',0,0,2*r,2*r,angle+2.29+.2*sin(t*5),.43)
  glint(c,r*(.35*cos(angle)+.54*sin(angle)),r*(.35*sin(angle)-.54*cos(angle)),9,gold)
  c.restore()
}

// Cache the etched gold geometry. Only the moving light, seals and inner
// yin-yang need repainting per frame.
let engraving
function trigrams(art){
  if(engraving)return engraving
  const b=buffer(768);b.translate(384,384)
  const gradient=b.createLinearGradient(-220,-300,150,300)
  for(const [p,col] of [[0,'#c1894d'],[.28,ivory],[.54,'#dd9949'],[.8,'#ffea9d'],[1,'#b47f45']])gradient.addColorStop(p,col)
  for(const r of [155,163,190,212,292,304,341,349])circle(b,0,0,r,gradient,r===304?5:2.4)
  b.fillStyle=gradient
  for(let i=0;i<96;i++){
    b.fillRect(-1.3,-341,2.6,i%4?10:22)
    b.rotate(TAU/96)
  }
  const sequence=[7,3,5,1,0,4,2,6]
  for(const trigram of sequence){
    for(let j=0;j<3;j++){
      const y=-235-j*23
      if(trigram&(1<<j))b.fillRect(-50,y,100,10)
      else{b.fillRect(-50,y,40,10);b.fillRect(10,y,40,10)}
    }
    b.beginPath();b.moveTo(0,-307);b.lineTo(136,-136);b.lineTo(0,-155)
    b.lineWidth=1.6;b.strokeStyle='#ffe8b28a';b.stroke()
    b.rotate(PI/8)
    b.fillRect(-1,-296,2,87)
    b.beginPath();b.moveTo(0,-349);b.lineTo(11,-319);b.lineTo(0,-298);b.lineTo(-11,-319)
    b.fill();b.rotate(PI/8)
  }
  b.globalCompositeOperation='source-atop'
  paint(b,art,'ink',0,0,635,635,.5,.49)
  paint(b,art,'ink',0,0,738,738,PI,.41)
  const plate=buffer(768)
  plate.shadowColor='#ff941a';plate.shadowBlur=12
  plate.drawImage(b.canvas,0,0)
  engraving=plate.canvas
  return engraving
}
export function runeField(c,art,t,r,beat){
  const size=2.11*r*ease(t/.32)
  ground(c,art,r,t,gold)
  circle(c,0,0,r*.96,'#08212a60')
  c.save();c.rotate(-t*.17)
  c.drawImage(trigrams(art),-size/2,-size/2,size,size)
  c.restore()
  const d=size*.179
  c.save();c.rotate(t*.78)
  circle(c,0,0,d,'#081f2bbb')
  paint(c,art,'wave',0,0,2*d,1.88*d,.2,.61)
  c.beginPath();c.arc(0,0,d,-PI/2,PI/2)
  c.arc(0,d/2,d/2,PI/2,-PI/2)
  c.arc(0,-d/2,d/2,PI/2,-PI/2,true)
  const g=c.createLinearGradient(-d,0,d,d)
  g.addColorStop(0,'#ffefadc4');g.addColorStop(.57,'#97602c9e');g.addColorStop(1,'#f6cc6ca4')
  c.fillStyle=g;c.fill();c.strokeStyle='#ffeba98a';c.lineWidth=1;c.stroke()
  c.save();c.clip()
  paint(c,art,'silk',0,0,2*d,d,1.7,.87)
  paint(c,art,'ink',0,0,1.98*d,1.98*d,PI,.65)
  c.restore()
  glint(c,0,d/2,d*.22,gold);circle(c,0,-d/2,d*.12,'#163846')
  circle(c,0,-d/2,d*.12,ivory,1)
  c.restore()
  const surge=r*(1-.58*beat)
  circle(c,0,0,surge,'#eebc604e',2.1)
  for(let j=0;j<8;j++){
    const a=TAU*j/8-.17*t,x=cos(a)*r*.9,y=sin(a)*r*.9
    const rise=ease((t-j*.034)/.23),h=rise*(54+7*cos(t*4+j))
    c.save();c.translate(x,y);c.scale(.45,1.7)
    halo(c,0,-h*.26,50,gold,.32+.41*beat)
    c.restore()
    paint(c,art,'paper',x,y-h*.54,h*.34,h,.13*sin(t*4+j))
    glint(c,x,y,6+6*beat,gold)
  }
}

// Deterministic bends keep each lightning stroke stable between flickers.
// Rendering must not consume combat RNG or change targets on close calls.
export function fork(path,x,y,dx,dy,seed,steps,roughness){
  path.moveTo(x,y)
  for(let i=1;i<steps;i++){
    const u=i/steps
    const wobble=roughness*sin(u*PI)*(.63*sin(i*i*1.73+seed)+sin(i*.74+seed*3))
    path.lineTo(x+dx*u-dy*wobble,y+dy*u+dx*wobble)
  }
  path.lineTo(x+dx,y+dy)
}
export function electricLine(c,path,color,s){
  c.lineJoin='round';c.lineCap='round'
  stroke(c,path,color+'19',s*9)
  stroke(c,path,color+'36',s*4)
  stroke(c,path,color+'8a',s*2.2)
  stroke(c,path,'#eeeefe',s)
}
export function discharge(c,r,seed,alpha,color=lilac){
  c.save();c.globalAlpha*=alpha;c.globalCompositeOperation='screen'
  const branches=new Path2D()
  for(let i=0;i<8;i++){
    const a=seed+i*TAU/8+.19*sin(i*47+seed),d=r*(.85+.14*sin(i*13+seed))
    const x=cos(a)*d,y=sin(a)*d
    fork(branches,0,0,x,y,seed+i,11,.105)
    fork(branches,.55*x,.55*y,.29*x+.35*y,.29*y-.35*x,seed-i,6,.12)
  }
  electricLine(c,branches,color,Math.min(1.2,r*.019))
  halo(c,0,0,r*.92,color,.77)
  glint(c,0,0,r*.32,color)
  c.restore()
}
function stormCloud(c,art,seed,alpha){
  const y=-345-33*sin(seed),x=56*sin(seed*.74)
  paint(c,art,'cloud',x,y,275,117,.07*sin(seed),alpha*.93)
  halo(c,x,y+17,103,lilac,alpha*.9)
}
export function gatheringStorm(c,art,m,t){
  c.save();c.translate(m.x,m.y)
  const power=ease(1-m.delay/.43)
  stormCloud(c,art,m.x*.14+m.y*.097,power)
  halo(c,0,0,m.r*1.4,'#261243',.73)
  ground(c,art,m.r,t*2,lilac)
  halo(c,0,0,m.r*.92,lilac,.7*power)
  c.restore()
}
export function chainLightning(c,f){
  c.save();c.globalCompositeOperation='screen'
  c.globalAlpha*=1-ease(f.age/f.life)
  for(let i=1;i<f.nodes.length;i++){
    const p=f.nodes[i-1],q=f.nodes[i],branch=new Path2D()
    fork(branch,p.x,p.y,q.x-p.x,q.y-p.y,i*7+Math.floor(f.age*21),22,.068)
    electricLine(c,branch,lilac,2.2)
    glint(c,q.x,q.y,21,lilac)
  }
  c.restore()
}
export function thunder(c,art,f,u){
  const r=f.r,t=f.age,color=f.frozen?'#80ddff':lilac
  const seed=f.x*.14+f.y*.097,phase=seed+Math.floor(t*17)
  const fade=1-ease((u-.27)/.7),flash=(1-ease((u-.31)/.44))*(1-.27*pulse(u-.09,.09,.2))
  const height=345+33*sin(seed),offset=56*sin(seed*.74)
  paint(c,art,'ink',0,0,r*2.1,r*1.8,seed,.84*fade)
  halo(c,0,0,r*1.57,color,.49*flash)
  const spread=1-(1-u)**6
  circle(c,0,0,r*spread,color+'82',1.3)
  discharge(c,r*spread,phase,fade,color)
  if(!flash)return
  stormCloud(c,art,seed,fade)
  c.save();c.globalAlpha*=flash;c.globalCompositeOperation='lighter'
  const main=new Path2D(),branches=new Path2D(),tips=new Path2D()
  let x=0,y=0
  for(let j=1;j<=7;j++){
    const q=j/7,nx=offset*q+sin(q*PI)*(26*sin(j*4+seed)+18*sin(j+phase))
    const ny=-height*q
    fork(main,x,y,nx-x,ny-y,j+phase,9,.096)
    const side=j%2?1:-1
    const dx=side*(64+39*sin(phase+j)),dy=62+52*sin(j*4+phase)
    fork(branches,nx,ny,dx,dy,j+phase,16,.11)
    fork(tips,nx+dx,ny+dy,.54*dx,37,j*phase,12,.1)
    fork(tips,nx+dx,ny+dy,-.26*dx,19,j*phase,6,.14)
    fork(tips,nx,ny,-.66*dx,dy*.89,j*phase,14,.09)
    halo(c,nx,ny,63,color,.55)
    x=nx;y=ny
  }
  stroke(c,tips,color+'e0',.92)
  electricLine(c,branches,color,1.07)
  c.shadowColor='#8360fd';c.shadowBlur=12
  electricLine(c,main,color,2.6+.7*sin(t*35))
  c.shadowBlur=0;c.globalCompositeOperation='screen'
  glint(c,offset,-height,16,color)
  c.restore()
}
export function talisman(c,art,x,y,h,a,alpha){
  c.save();c.globalAlpha*=alpha
  halo(c,x,y,h*.76,gold,.64)
  paint(c,art,'paper',x,y,h*.32,h,a)
  glint(c,x+sin(a)*h*.29,y-cos(a)*h*.29,h*.09,ivory)
  c.restore()
}
export function ribbons(c,art,f){
  const t=f.age,k=ease((t-.056)/.074),fade=1-ease((t-.19)/.3)
  for(const {from,to,i} of f.lines){
    c.save();c.translate(from.x-f.x,from.y-f.y)
    c.globalAlpha*=fade
    const n=dist(from,to)*k
    if(n>0){
      c.save();c.rotate(direction(from,to))
      const wave=(f.reflect?-1:1)*(i||1)
      paint(c,art,'silk',n/2,0,n,42+12*sin(t*15),0,.88)
      c.globalCompositeOperation='screen'
      const beam=new Path2D()
      for(const sign of [-1,1]){
        for(let j=0;j<=24;j++){
          const v=j/24
          const y=sin(PI*v)*sin(TAU*v+t*18)*wave*sign*9
          if(!j)beam.moveTo(0,0)
          else beam.lineTo(n*v,y)
        }
      }
      stroke(c,beam,jade+'65',5);stroke(c,beam,'#dcfff6',1.36)
      for(let j=0;j<5;j++){
        const v=(t*2.4+j*.2)%1
        glint(c,n*v,11*sin(11*v+j),5+3*sin(j),gold)
      }
      glint(c,n,0,23,ivory)
      c.restore()
    }
    if(f.reflect)paint(c,art,'ink',0,0,114,114,t*3,.82)
    talisman(c,art,0,-8,82*ease(t/.096),i*.35+.13*sin(13*t),1)
    c.restore()
  }
}

export function meteor(c,art,f){
  const progress=clamp(f.age/f.fall,0,1),h=(1-progress**2)*439
  c.save();c.globalAlpha*=1-ease((f.age-f.fall)/.12)
  // Hold the shadow on the actual target while the rock accelerates.
  const size=2*f.r*ease(progress*2)
  paint(c,art,'ink',0,0,size,size,.48,.78)
  halo(c,0,0,f.r,'#c53e11',progress)
  for(let j=0;j<7;j++){
    const a=j*TAU/7+.46*progress,d=f.r*(1-.66*progress)
    glint(c,d*cos(a),d*sin(a),6+4*progress,gold)
  }
  c.translate(h*.55,-h);c.rotate(.505)
  const scale=.52+progress*.48
  c.scale(scale,scale)
  const tail=131+146*progress
  paint(c,art,'cloud',0,-tail*.67,tail*1.15,125,PI/2,.69)
  for(let j=-1;j<=1;j++){
    const length=tail*(1-.28*Math.abs(j))
    paint(c,art,'flame',j*26,-length*.45,119,length,.05*sin(progress*14+j)+.14*j,.88)
  }
  halo(c,0,0,104,'#ff6227',.87)
  paint(c,art,'stone',0,0,102,107,progress*2.61)
  c.globalCompositeOperation='screen'
  for(let j=0;j<15;j++){
    const u=(progress*1.74+j*.618)%1
    const x=sin(j*23.7)*(44+u*28),y=-tail*u
    c.beginPath();c.moveTo(x,y);c.lineTo(x*(1+.2*u),y-28*(1-u))
    c.strokeStyle='#ffd68fbc';c.lineWidth=1.7*(1-u);c.stroke()
  }
  halo(c,0,34,70,'#ff782a')
  glint(c,0,42,16,ivory)
  c.restore()
}
export function eruption(c,art,f,u){
  const r=f.r,travel=1-(1-u)**4
  const phase=f.x*.28+f.y*.14
  paint(c,art,'ink',0,0,r*2.23*travel,r*1.94*travel,phase,1-u)
  halo(c,0,0,r*1.27,'#e1320a',1-u)
  c.save();c.globalAlpha*=1-ease((u-.24)/.76)
  const lines=new Path2D()
  for(let j=0;j<12;j++){
    const a=j*TAU/12+phase,d=r*travel*(.93+.15*sin(j*11))
    const x=d*cos(a),y=d*sin(a)
    fork(lines,0,0,x,y,j+phase,9,.083)
    const lift=4*u*(1-u)*(34+42*sin(j*13)**2)
    const h=r*(.87+.38*sin(j*5.7))*(1-u)
    paint(c,art,'flame',x*.55,y*.55-h*.19,h*.47,h,a+PI/2,.87)
    const w=(11+13*sin(j)**2)*(1-.5*u)
    paint(c,art,'stone',x,y-lift,w,w,u*8+j,.93)
    glint(c,x*.83,y-lift,6,gold)
  }
  c.globalCompositeOperation='screen'
  stroke(c,lines,'#ff8426bc',5);stroke(c,lines,'#ffefa6',1.5)
  halo(c,0,0,r,'#ffb137',.96)
  glint(c,0,0,r*.48,ivory)
  c.restore()
}
export function sparks(c,color,size,angle,alpha){
  c.save();c.globalCompositeOperation='screen';c.rotate(angle);c.globalAlpha*=alpha
  const r=size*.5
  halo(c,0,0,r,color)
  for(let j=0;j<7;j++){
    const a=j*2.4,d=r*(.75+.21*cos(j))
    c.beginPath();c.moveTo(d*.33*cos(a),d*.33*sin(a));c.lineTo(d*cos(a),d*sin(a))
    c.lineWidth=1.7;c.strokeStyle=j%3?color:ivory;c.stroke()
  }
  glint(c,0,0,r*.38,color)
  c.restore()
}
