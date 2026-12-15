import {circle,halo} from './brush.js'
import {clamp,direction,dist,TAU} from './geometry.js'
import {ease,pulse,motionFor} from './motion.js'

const {cos,sin,PI}=Math,red='#ff333d',gold='#ffbd59',pale='#fff1ba',wine='#2a081c',jade='#53ffe0'
const sides=[-1,1],sat=n=>clamp(n,0,1)
const cells={
  bird:[0,0,424,445],wheel:[426,0,402,401],mask:[876,0,335,397],
  silk:[0,451,436,307],bone:[494,412,263,404],moth:[830,446,424,338],
  lily:[0,833,467,385],flame:[469,817,297,437],ink:[830,813,424,409]
}
function ink(c,art,key,x,y,w,h,alpha=1,a=0){
  if(alpha<=0||w<1||h<1)return
  c.save();c.translate(x,y);c.rotate(a)
  c.globalAlpha*=sat(alpha)
  c.drawImage(art.ink,...cells[key],-w/2,-h/2,w,h)
  c.restore()
}
function ember(c,x,y,r,color=red){
  c.save();c.globalCompositeOperation='lighter'
  halo(c,x,y,r,color,.87)
  circle(c,x,y,r*.102,pale)
  c.restore()
}
// Gold leaf drifts up through the smoke. Phase is deterministic so pausing
// and camera movement never re-roll the locations.
function ash(c,t,r,n,color=gold){
  c.save()
  const base=c.globalAlpha
  for(let i=0;i<n;i++){
    const u=(t*(.48+.12*(i%4))+i*.618+8)%1,a=2.4*i+.28*t
    const d=r*(.51+.052*(i%10))
    const x=d*cos(a)+9*sin(8*u+i),y=d*sin(a)*.82+r*(.26-.79*u)
    c.globalAlpha=base*sin(PI*u)
    c.fillStyle=i%3?color:pale
    c.fillRect(x,y,1.4+i%2,2+i%5)
    if(!(i%5))halo(c,x,y,11,color,.89)
  }
  c.restore()
}
function arc(c,r,start,end,color,line){
  c.beginPath();c.arc(0,0,r,start,end);c.strokeStyle=color;c.lineWidth=line;c.stroke()
}
function orbit(c,r,a,alpha=1,color=gold,n=3){
  if(r<1)return
  c.save();c.globalAlpha*=sat(alpha)
  c.rotate(a)
  for(let j=0;j<n;j++){
    c.rotate(TAU/n)
    const span=TAU/n
    arc(c,r,0,span*.8,wine+'96',3.2)
    arc(c,r,0,span*.8,color,1.35)
    arc(c,r*.964,.04,span*.35,pale,1.1)
    ember(c,r,0,13,color)
  }
  c.restore()
}
function eclipse(c,art,r,t){
  halo(c,0,0,r*1.48,red,.76)
  circle(c,0,0,r*.89,'#470a24')
  circle(c,0,0,r*.865,'#be1933')
  circle(c,r*.052,-r*.062,r*.79,'#250f21')
  ink(c,art,'ink',0,0,r*2.08,r*2.08,.88,t*.36)
  orbit(c,r*.9,-t*.36,.88)
}
export function bloodMoon(c,t,k,art){
  eclipse(c,art,137,t)
  ink(c,art,'mask',0,-5*sin(2*t),186,220,.96)
  ash(c,t,127,26)
}
function wisps(c,art,t,r,n,height,opacity=1){
  for(let i=0;i<n;i++){
    const a=i*TAU/n+t*.36,h=height*(.83+.21*sin(6*t+i*7))
    const x=r*cos(a),y=r*sin(a)
    ink(c,art,'flame',x,y-h*.32,h*.69,h,opacity,.21*sin(3*t+i*4))
    ember(c,x,y,h*.19)
  }
}
export function asura(c,art,x,y,size,t,alpha){
  if(alpha<=0)return
  c.save();c.translate(x,y);c.scale(size/500,size/500)
  c.globalAlpha*=sat(alpha)
  c.save();c.translate(0,-97);eclipse(c,art,167,t);c.restore()
  c.drawImage(art.avatar,-250,-250,500,500)
  for(const sign of sides){
    const k=sin(t*5+sign*.43),x=sign*172
    ember(c,sign*15,-120,12)
    halo(c,x,0,65,red,.77)
    ink(c,art,'flame',x,-16-4*k,66,103,.98,.23*sign*k)
    c.save();c.translate(x,2);c.scale(1,.63)
    orbit(c,34+3*k,sign*t*2.3,.83,gold,2)
    c.restore()
    ember(c,x,1,26+4*k)
  }
  ember(c,3,20,30+8*sin(t*6))
  ash(c,t,238,47)
  c.restore()
}
export function bloodAscension(c,art,t,wide,lift){
  c.save()
  c.globalAlpha*=sat(lift)
  const k=ease((t+.18)*1.9),r=208*wide
  for(const sign of sides){
    c.save();c.scale(sign,1)
    ink(c,art,'silk',r*.74,-12+12*sin(t*3),r*1.62,173,.84,-.47)
    c.translate(r+15*sin(t*2),-108+15*cos(t*1.8));c.scale(.64+.36*k,.64+.36*k)
    eclipse(c,art,85,t)
    ink(c,art,'mask',0,0,122,144,.97,.13)
    ash(c,t,121,22)
    c.restore()
  }
  c.restore()
}
export function demonForm(c,art,w,h,t){
  const age=t-w.hero.motion.ultAt,r=w.ultSkill.radius
  c.save();c.translate(h.x,h.y)
  if(age>=0&&age<2.24){
    const rise=ease(age/.41),lift=ease((age-1.22)/.58)
    const opacity=1-ease((age-1.78)/.46)
    c.save();c.globalAlpha*=opacity
    halo(c,0,0,r*1.4,wine,.92*rise)
    ink(c,art,'ink',0,0,r*2.04,r*2.04,.66*rise,t*.63)
    orbit(c,r,t*.84,rise*.95,'#ff9662',6)
    wisps(c,art,t,r*.92,11,104*rise,.84*rise)
    ash(c,t,r,51)
    c.restore()
    asura(c,art,0,-45-67*rise+6*sin(age*4),340+144*rise,age,rise*(1-lift)*.91)
    const fly=pulse(age-1.18,.51,1.04)
    if(fly>0){
      const size=r*(.68+1.23*lift),y=32-222*ease((age-1.27)/.96)
      halo(c,0,y,size*.67,red,.66*fly)
      ink(c,art,'bird',0,y,size,size*1.05,fly)
      ember(c,size*.088,y-size*.37,25*fly)
    }
  }
  if(w.formEnd>t&&age>1.78){
    asura(c,art,0,-107+5*sin(t*3),229,t,.64*ease((age-1.78)/.53)*ease((w.formEnd-t)/.48))
  }
  c.restore()
}
export function bloodAura(c,art,w,h,t){
  const fury=w.demonEnd>t,flame=w.fireDash&&w.fireUntil>=t
  const low=sat((.62-w.hero.hp/w.hero.maxhp)*4)
  c.save();c.translate(h.x,h.y)
  halo(c,0,-7,114,'#170619',.95)
  if(w.ultTime>0||w.formEnd>t)halo(c,0,-8,83,'#080417',.94)
  c.save();c.translate(0,26);c.scale(1,.48)
  ink(c,art,'ink',0,0,139,139,.81,t)
  orbit(c,57,-t,flame||fury?1:.69,flame?gold:'#ff6c61')
  c.restore()
  if(fury)ink(c,art,'mask',0,-64,97,115,.79)
  if(low||fury||flame){
    wisps(c,art,t*2,58,flame?5:3,fury?74:49,flame||fury?.95:low*.79)
    ash(c,t,56,12)
  }
  c.restore()
}
function butterfly(c,art,x,y,size,t){
  const [sx,sy,sw,sh]=cells.moth
  c.save();c.translate(x,y);c.rotate(.38*sin(t*3))
  halo(c,0,0,size*.88,jade,.55)
  const span=size*(.29+.71*Math.abs(sin(t*8)))*.5
  for(let i=0;i<2;i++)c.drawImage(art.ink,sx+i*sw/2,sy,sw/2,sh,(i-1)*span,-size*.4,span,size*.8)
  c.restore()
}
export function bloodZone(c,art,z){
  const t=z.age,r=z.r,poison=z.kind==='poisonField',domain=z.kind==='bloodField'
  c.save();c.translate(z.x,z.y);c.globalAlpha*=ease(t/.21)*ease((z.life-t)/.35)
  const color=poison?jade:domain?gold:'#ff654b'
  halo(c,0,0,r*1.33,poison?'#072d32':wine,.9)
  ink(c,art,'ink',0,0,r*2.06,r*2.06,.66,t*(poison?-.22:.33))
  orbit(c,r,t*(poison?.69:-.54),.69,color,5)
  if(poison){
    for(let j=0;j<6;j++){
      const a=j*2.4+.81*t,d=r*(.72+.16*sin(t*2+j))
      halo(c,d*.77*cos(a),d*.77*sin(a),r*.59,'#0cbb98',.31)
      butterfly(c,art,d*cos(a),d*sin(a)+10*sin(5*t+j),j%2?52:39,t+j)
    }
  }else{
    if(domain)ink(c,art,'lily',0,0,r*1.5,r*1.24,.73,.19*sin(t))
    wisps(c,art,t,r*.8,domain?9:6,domain?110:79,.83)
  }
  ash(c,t,r,23,color)
  c.restore()
}
export function bloodStatus(c,art,e,t){
  if(e.poison>t){
    const a=e.seed+3*t
    const x=e.x+e.r*cos(a),y=e.y+e.size*.29+e.r*.28*sin(a)
    ember(c,x,y,14,jade)
    halo(c,e.x,y,e.r*1.42,'#087f68',.54)
  }
  if(e.burn>t){
    const y=e.y+e.size*.29
    for(const sign of sides){
      const h=clamp(e.r*1.82,37,68)+6*sin(t*9+e.seed+sign)
      ink(c,art,'flame',e.x+sign*e.r*.67,y-h*.23,h*.69,h,sat((e.burn-t)*3),.24*sign)
    }
    ember(c,e.x,y,20)
  }
}
export function bloodMark(c,art,t,side,size){
  c.save();c.translate(0,side*(size*.58+34)+3*sin(t*4))
  halo(c,0,0,48,wine)
  ink(c,art,'mask',0,0,44,52)
  for(const sign of sides)ember(c,sign*6,3,8)
  c.restore()
}
// A taper with a dark lip for snowy terrain and a narrow hot core for lava.
function stroke(c,len,bend,width,color=red){
  c.beginPath();c.moveTo(0,0);c.quadraticCurveTo(len*.62,bend,len,0)
  c.quadraticCurveTo(len*.59,bend+width,0,0)
  c.fillStyle=color;c.fill()
}
// Two fine edges travel along the silk at different speeds. Keep the tail
// translucent and concentrate the light at the moving front.
function stream(c,art,d,t,w){
  if(d<2)return
  const sway=sin(t*14)
  const light=c.createLinearGradient(0,0,d,0)
  light.addColorStop(0,'#e50f2300')
  light.addColorStop(.39,'#ed1b43b5')
  light.addColorStop(.82,'#ff9665e6')
  light.addColorStop(1,'#fff6bd')
  for(const sign of sides){
    c.save();c.scale(1,sign)
    ink(c,art,'silk',d*.48,w*.18*sway,d*1.02,w*(2.84+.58*sign*sway),.92)
    c.restore()
  }
  c.save();c.globalCompositeOperation='lighter'
  for(let j=0;j<6;j++){
    const a=j*2.4-t*16,b=w*1.42*sin(a),e=w*1.16*cos(a)
    c.beginPath();c.moveTo(0,b*.28)
    c.bezierCurveTo(d*.34,b,d*.71,e,d,0)
    c.bezierCurveTo(d*.73,e+3+j,d*.34,b+2+j*.72,0,b*.28)
    c.fillStyle=light;c.fill()
    const phase=(j*.618+t*2.6)%1
    const y=(1-phase)**3*b*.28+3*phase*(1-phase)*((1-phase)*b+phase*e)
    halo(c,d*phase,y,w*.41,j%2?red:gold,.58)
    circle(c,d*phase,y,1.6,pale)
  }
  c.restore()
  ember(c,d,0,w*.93)
}
function spire(c,art,x,y,h,a){
  if(h<2)return
  c.save();c.translate(x,y);c.rotate(a)
  halo(c,0,0,h*.54,wine,.89)
  ink(c,art,'bone',0,-h*.39,h*.64,h)
  ember(c,-h*.16,-h*.87,h*.14,gold)
  c.restore()
}
function sweep(c,art,f,echo){
  const d=f.length,t=f.age,a=f.a,shade=f.kind==='specter'
  c.save();c.rotate(a)
  if(f.kind==='bones'){
    ink(c,art,'silk',d*.5,0,d,42,.71)
    for(let i=0,x=68;x<=d;i++,x+=63){
      const age=t-.05-x/f.speed
      const k=pulse(age,.065,.39)
      const phase=i*3.7+f.a*9
      spire(c,art,x,8*cos(phase),(96+17*sin(phase))*k,PI*.25+.19*sin(phase))
      if(k>.4)ember(c,x,0,18*k)
    }
  }else{
    const len=Math.min(d,shade?225:470)
    c.translate(d-len,0)
    stream(c,art,len,t,f.r)
    if(!shade){
      ink(c,art,'flame',len-42,0,68,113,.93,PI/2)
      ember(c,len-21,0,33,gold)
    }
  }
  c.restore()
  if(shade){
    c.save();c.translate(d*cos(a),d*sin(a))
    const face=Math.sign(cos(a))||1
    const motion={...motionFor(f,face),school:'phoenix',move:'river',moveAt:0,castFace:face,speed:.86}
    echo.figure(c,{motion},t,true)
    c.restore()
  }
}
function returnFlow(c,f,u){
  const d=dist(f,f.to),v=ease(u),b=f.curve
  c.rotate(direction(f,f.to))
  const x=d*v,y=b*4*v*(1-v),start=Math.max(v-.35,0)
  const xs=d*start,ys=b*4*start*(1-start)
  c.beginPath();c.moveTo(xs,ys)
  c.quadraticCurveTo((xs+x)/2,ys+2*b*(v-start)*(1-2*start),x,y)
  c.strokeStyle='#930e31';c.lineWidth=5;c.stroke()
  c.strokeStyle='#ffc276';c.lineWidth=1.7;c.stroke()
  ember(c,x,y,19+Math.min(9,f.r))
  halo(c,d,0,62,'#ffb271',pulse(u-.68,.19,.32))
}
function rake(c,art,f,u){
  c.rotate(f.a);c.scale(1,f.flip?-1:1)
  const k=ease(u/.43),len=(.58+.54*k)*f.r*2
  c.translate(-f.r+u*21,0)
  const edge=c.createLinearGradient(0,0,len,0)
  edge.addColorStop(0,'#46022100')
  edge.addColorStop(.27,'#a00b2a7a')
  edge.addColorStop(.64,'#fd294ac2')
  edge.addColorStop(.87,'#ffb581')
  edge.addColorStop(1,'#fff7d2')
  for(const sign of sides){
    c.save();c.translate(0,13*sign);c.rotate(sign*.053)
    const bend=-68+18*u+8*sign
    ink(c,art,'silk',len*.54,bend*.32,len,53,.87,.08-.19*k)
    stroke(c,len,bend,23,edge)
    c.globalCompositeOperation='lighter'
    stroke(c,len,bend+6,4,edge)
    stroke(c,len,bend+14,2,edge)
    for(let j=1;j<=5;j++){
      const v=(.127*j+.71*u)%1
      const x=len*(2*.62*v*(1-v)+v*v),y=2*v*(1-v)*bend
      circle(c,x,y+3*sin(7*j)+u*19*sign,1.6,pale)
      halo(c,x,y+4,17,red,.7)
    }
    ember(c,len,0,26)
    c.restore()
  }
}
function flower(c,art,f,t){
  const k=ease(t/.21),r=f.r
  halo(c,0,0,r*1.28,wine)
  ink(c,art,'ink',0,0,r*2,r*2,.78,-t*.9)
  orbit(c,r*k,t*2,.82,gold,5)
  for(let j=0;j<8;j++){
    const a=j*TAU/8+.47*t,d=r*(.33+.46*k)
    ink(c,art,'flame',d*cos(a),d*sin(a),68*k,116*k,.84,a+PI/2)
  }
  ink(c,art,'lily',0,-r*.09,r*2.04*k,r*1.69*k,1,.23-t*.57)
  ember(c,0,0,r*(.29+.44*pulse(t-.09,.1,.46)),gold)
  ash(c,t*1.75,r,32)
}
function shock(c,art,r,u,color=red,large=false){
  const d=r*(1-(1-u)**3)
  halo(c,0,0,d*1.25,wine,.74)
  ink(c,art,'ink',0,0,d*2.09,d*2.09,.86,u*1.25)
  orbit(c,d,-u*1.95,.9,color,5)
  for(let j=0;j<(large?20:11);j++){
    c.save();c.rotate(2.4*j+.31*u)
    const len=d*(.68+.27*cos(j*3.7))
    c.translate(len*.34,0)
    stroke(c,len*.86,36,11,color)
    stroke(c,len*.86,36,3,pale)
    if(large)ink(c,art,'flame',len,0,74,173,.85,PI/2)
    c.restore()
  }
  ash(c,u,r,large?55:21,color)
  ember(c,0,0,r*.75*(1-u),color)
}
export function bloodEffect(c,art,f,echo){
  const r=f.r,t=f.age,u=t/f.life
  c.save();c.translate(f.x,f.y);c.globalAlpha*=sat((1-u)*3.3)
  switch(f.kind){
    case 'scar':
      c.rotate(f.a);c.translate(-r*.68,0)
      stroke(c,r*1.58,13,10,red);stroke(c,r*1.58,13,3,pale)
      ember(c,r*.68,0,r*.48,gold)
      break
    case 'talon':rake(c,art,f,u);break
    case 'leech':returnFlow(c,f,u);break
    case 'dash':{
      const end=t<.16?f.follow:f.to
      c.rotate(direction(f,end));stream(c,art,dist(f,end),t,f.ignite?65:38)
      if(f.ignite)ink(c,art,'bird',0,0,137,144,.79,PI/2)
      break
    }
    case 'river':case 'specter':case 'bones':sweep(c,art,f,echo);break
    case 'wheel':{
      const d=f.length
      halo(c,0,0,d*1.25,wine,.73)
      ink(c,art,'wheel',0,0,d*2.08,d*2.08,1,5.7*t-2.14*u*u)
      orbit(c,d,-t*3,.88,gold,4)
      orbit(c,d*.79,t*2,.7,red,4)
      ash(c,t,d,23)
      break
    }
    case 'prison':{
      const rise=ease(t/.16)
      ink(c,art,'ink',0,0,r*2.14,r*2.14,.85,.6*t)
      orbit(c,r*rise,-t,.93,gold,4)
      for(let j=0;j<9;j++){
        const a=j*TAU/9
        spire(c,art,r*cos(a),r*sin(a),rise*(97+8*cos(4*j)),a-PI/2+.19)
      }
      ash(c,t,r,21)
      break
    }
    case 'flame':flower(c,art,f,t);break
    case 'curse':case 'execute':{
      const death=f.kind==='execute'
      const d=r*(death?1.35-.91*ease(u):.56+.55*ease(u/.52))
      eclipse(c,art,d,t*3)
      ink(c,art,'mask',0,-26*u,d*1.38,d*1.6,.95)
      if(death)for(const sign of sides){
        c.save();c.rotate(sign*.81);c.translate(-r*1.44,0)
        stroke(c,r*2.9,6,19,red);stroke(c,r*2.9,6,5,pale)
        c.restore()
      }
      break
    }
    case 'sacrifice':{
      const cast=ease(t/.16)
      c.save();c.translate(f.from.x-f.x,f.from.y-f.y);c.rotate(direction(f.from,f))
      stream(c,art,dist(f.from,f)*cast,t,31);c.restore()
      if(cast<1)orbit(c,r*(1-cast),-t*5,.92,red)
      if(t>.16)shock(c,art,r,(t-.16)/(f.life-.16),red,true)
      ink(c,art,'mask',0,-45*u,142*cast,163*cast,.9)
      break
    }
    case 'siphon':orbit(c,r*(1-ease(u)),u*3,.91);ash(c,t,r,31);break
    case 'toxin':shock(c,art,r,u,jade);break
    case 'burst':shock(c,art,r,u);break
    case 'pulse':orbit(c,r*(.61+.39*u),-t*2,.49*(1-u),'#ff8e5a',7);break
    case 'finale':case 'rebirth':
      shock(c,art,r,u,gold,true)
      if(f.kind==='rebirth')ink(c,art,'bird',0,-r*u,r*1.37,r*1.44,.85)
      break
  }
  c.restore()
}
