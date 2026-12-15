import {asura} from './blood-art.js'
import {celestial} from './arcana-art.js'
import {drawVajra} from './martial-art.js'
import {TAU,clamp} from './geometry.js'
import {buffer,circle,halo,path} from './brush.js'
import {Actors} from './actors.js'
import {ease,pulse} from './motion.js'

const {sin,cos,PI}=Math
const out=u=>1-(1-clamp(u,0,1))**3
const cream='#fff4c5'
const sides=[-1,1]

function glint(c,x,y,r,color){
  c.save();c.translate(x,y);c.scale(r,r)
  halo(c,0,0,3,color,.67)
  path(c,'M-1 0Q-.09 -.07 0 -1.3Q.1 -.07 1 0Q.1 .09 0 1.3Q-.1 .09 -1 0',cream)
  c.restore()
}

function stroke(c,line,color,width){
  c.lineWidth=width;c.strokeStyle=color;c.stroke(line)
}

function corona(c,r,color,t,n=48){
  c.save();c.rotate(t*.18)
  c.globalCompositeOperation='lighter'
  const ray=c.createLinearGradient(0,0,0,-r)
  ray.addColorStop(0,color+'10');ray.addColorStop(.35,color+'4b');ray.addColorStop(1,color+'00')
  c.fillStyle=ray
  for(let j=0;j<n;j++){
    c.rotate(TAU/n)
    c.save();c.scale(.62+.53*sin(17*j),.93+.26*cos(7*j+2*t))
    c.beginPath();c.moveTo(0,0);c.lineTo(-r*.038,-r);c.lineTo(r*.038,-r);c.fill()
    c.restore()
  }
  c.restore()
}

// The central pearl is also the intact shell at the beginning of the soul scene.
function pearl(c,t,r){
  c.save();c.scale(r/80,r/80)
  const g=c.createRadialGradient(-27,-36,3,0,0,81)
  for(const [k,v] of [[0,'#fffef4'],[.23,'#fff38e'],[.48,'#ffb51d'],[.76,'#b74709'],[.9,'#ed7915'],[1,'#ffed85']])g.addColorStop(k,v)
  circle(c,0,0,80,g)
  circle(c,0,0,80,cream,2)
  c.save();c.clip()
  c.rotate(-.36)
  for(let i=0;i<6;i++){
    const a=t*1.6+i*TAU/6
    if(cos(a)<0)continue
    c.save()
    c.translate(65*sin(a),0);c.scale(cos(a),1)
    c.globalAlpha*=.74
    path(c,'M0 -80Q-4 -52 -20 -22Q-27 -6 -13 -5Q-2 -6 -11 -16Q-8 -9 -15 -11M0 80Q0 53 20 22Q27 6 13 5Q2 6 11 16Q8 9 15 11M-22 0Q-5 0 0 -23Q5 0 22 0Q5 0 0 23Q-5 0 -22 0Z',null,'#fff6a8',2)
    path(c,'M0 -13L6 0L0 13L-6 0Z','#ffefa8')
    c.restore()
  }
  c.restore()
  circle(c,0,0,74,'#fff6ae99',1.5)
  glint(c,-34,-49,17+4*cos(t*8),'#fffeb2')
  c.restore()
}

export function elixir({c,t,lift,hero}){
  const gather=ease((t+.76)/.83)
  const rise=out((t+.08)/.68)
  const y=-59-98*rise+5*sin(t*4)
  c.save();c.translate(0,y);c.globalAlpha=lift
  halo(c,0,0,310,'#ff7616',.7)
  halo(c,0,0,166+148*pulse(t,.16,.72),'#ffcb2d',.96)
  corona(c,320,'#ffae19',t)
  // Nine strands contract into the core. Three orbital tracks pass alternately
  // behind and in front of it, with the bright point following the same ellipse.
  for(let i=0;i<9;i++){
    c.save();c.rotate(i*TAU/9+gather*2+t*.33)
    const trail=new Path2D()
    for(let k=0;k<=30;k++){
      const u=k/30,r=28+u*278+(1-gather)*120,a=u*1.84
      trail.lineTo(r*cos(a),r*sin(a))
    }
    c.globalAlpha*=1-ease(t/.55)
    stroke(c,trail,'#ff820537',15);stroke(c,trail,'#ffda69cc',2)
    const p=1-ease((t+.8-i*.016)/.72),d=28+p*278+(1-gather)*120
    glint(c,d*cos(p*1.84),d*sin(p*1.84),14,'#ff9f18')
    c.restore()
  }
  for(let layer=0;layer<2;layer++){
    if(layer)pearl(c,t,6+52*gather+20*rise+13*pulse(t,.13,.52))
    for(let i=-1;i<=1;i++){
      c.save();c.rotate(i*.56+sin(t*2)*.14)
      const r=187-96*gather+80*rise+20*i
      const a=t*(2.9+i*.46)+i*2
      const line=new Path2D()
      line.ellipse(0,0,r,r*.34,0,layer?0:PI,layer?PI:TAU)
      stroke(c,line,'#ff9b2844',7);stroke(c,line,'#ffe98ec9',1.6)
      if((sin(a)>0)===!!layer)glint(c,r*cos(a),r*.34*sin(a),12,'#ff8a15')
      c.restore()
    }
  }
  c.save();c.scale(1,.15)
  halo(c,0,0,530,'#ffed89',pulse(t,.11,.56))
  c.restore()
  c.restore()
  hero(0,85,165,t+.58)
}

function lotus(c,t){
  const bloom=out((t-.04)/.7)
  for(let i=5;i>=0;i--){
    for(const s of i?sides:[1]){
      const a=i*.274*(.12+.88*bloom)
      c.save();c.scale(s,1);c.rotate(a+.025*sin(t*4+i))
      const length=(94+i*14)*(.34+.66*bloom)
      c.scale(.82+i*.053,length/138)
      const petal=c.createLinearGradient(0,0,0,-138)
      petal.addColorStop(0,'#164eb6');petal.addColorStop(.46,'#509dffdd');petal.addColorStop(1,'#e7ffff')
      path(c,'M0 0Q-51 -46 -14 -105L0 -138Q2 -112 22 -81Q51 -27 0 0',petal,'#c5f8ff',2)
      path(c,'M0 0Q13 -85 0 -138Q-20 -32 0 0','#bbfdff7a')
      c.restore()
    }
  }
  halo(c,0,-12,98,'#75faff')
}

// The spirit sits cross-legged with its own hair knot and trailing sleeves.
function spirit(c,t){
  const ice='#c4fbff',blue='#3d89c9'
  c.save();c.translate(0,3*sin(4*t))
  for(const s of sides){
    c.save();c.scale(s,1)
    c.rotate(.08*sin(t*5+s))
    path(c,'M11 3Q38 -20 55 6Q73 22 84 -2Q80 37 49 19Q30 6 17 21','#5fb7ff99',ice,1.4)
    path(c,'M10 -4C46 1 25 -26 42 -34Q36 -21 45 -6Q49 6 29 12','#2d8cc9',ice,1.4)
    c.restore()
  }
  path(c,'M-13 1Q-38 8 -29 32C-66 39 -41 61 0 52C41 61 66 39 29 32Q38 8 13 1Z',blue,ice,2)
  path(c,'M-13 5L9 33L26 11L18 4L0 23Z M-28 32L23 49L-39 42Z',ice)
  for(const s of sides){
    c.save();c.scale(s,1)
    path(c,'M28 11Q41 31 16 35L3 27L9 20L22 22','#a2e9ff',ice,1.7)
    path(c,'M3 30Q-1 18 3 13L12 26Z','#fff9dd')
    c.restore()
  }
  circle(c,0,-55,13,'#17426e')
  circle(c,0,-55,13,ice,1.3)
  const face=c.createRadialGradient(0,-12,8,0,-18,27)
  face.addColorStop(0,'#fff8df');face.addColorStop(1,'#f7bc9b')
  circle(c,0,-18,27,face)
  path(c,'M-26 0Q-42 -45 -4 -46Q37 -49 26 0L19 -23L14 -19L7 -31Q-2 -18 -18 -20L-15 -24Z','#1d527f',ice,1.5)
  path(c,'M-14 -51L-5 -47L0 -54L5 -47L14 -51L11 -41H-11Z','#ffcb62',cream,1)
  path(c,'M-21 -31Q-16 -38 -6 -39M6 -39Q19 -36 23 -25',null,'#629fc2',2)
  path(c,'M-15 -15L-7 -16M15 -15L7 -16M-4 0Q0 2 4 0',null,'#a45c49',1)
  path(c,'M-17 -10Q-12 -6 -6 -10M6 -10Q12 -6 17 -10',null,'#285276',2.2)
  path(c,'M0 -22L3 -16L0 -13L-3 -16Z','#ec6937')
  glint(c,0,21,7,'#fcaa21')
  c.restore()
}

export function nascent({c,t,lift,hero,view,motion,time,w}){
  const hatch=out(t/.65),rise=out(t/.78)
  const y=-72-rise*97+sin(t*4)*6
  c.save();c.globalAlpha=lift
  halo(c,0,y,221,'#348aff',.86)
  c.save();c.translate(0,-68)
  if(hatch<1){
    for(const s of sides){
      c.save()
      c.translate(s*133*hatch,79*hatch*hatch);c.rotate(s*hatch*1.2)
      c.globalAlpha*=1-hatch
      const cut='M0 -54L-11 -34L6 -14L-4 12L12 34L0 53'
      c.clip(new Path2D(cut+'L'+s*80+' 70V-65Z'))
      pearl(c,0,52)
      path(c,cut,null,cream,3)
      c.restore()
    }
  }
  if(t>0){
    lotus(c,t)
    for(let j=0;j<24;j++){
      const u=(t*.64+j*.618)%1
      const x=sin(j*2.41+u*2)*((j%5)*32+84)
      c.save();c.translate(x,-u*232+40)
      c.globalAlpha*=sin(u*PI)*rise
      c.rotate(j+u*3)
      path(c,'M0 -13Q11 -2 0 13Q-8 -4 0 -13','#a1eeffbb','#f3fff3',1)
      c.restore()
    }
  }
  c.restore()
  if(t>0){
    c.globalAlpha*=rise
    c.translate(0,y)
    circle(c,0,0,78,'#0b4b81bd')
    circle(c,0,0,78,'#8af1ff',2)
    circle(c,0,0,84,'#ffecb0',1)
    for(let i=0;i<6;i++){
      const a=t*.86+i*TAU/6
      glint(c,84*cos(a),84*sin(a),8,'#57dfff')
    }
    c.scale(.16+.94*rise,.16+.94*rise)
    if(w.swordPath)spirit(c,t)
    else view.actors.draw({motion},0,0,134,time,0)
  }
  c.restore()
  hero(0,80,177,t+.78)
}

// Feathers unfold from a shared shoulder. The long primary feathers lag
// behind the shorter coverts at each change of direction.
export function awakening({c,t,lift,hero,wide}){
  const unfold=out((t+.14)/.57)
  const beat=sin(4*t-.5)
  c.save();c.globalAlpha=lift
  halo(c,0,-36,356,'#ff3205',.88)
  corona(c,309,'#ff671d',t,60)
  circle(c,0,-45,116+19*unfold,'#ff5e2355')
  circle(c,0,-45,116+19*unfold,'#ffdb78',2)
  for(const side of sides){
    c.save();c.scale(side*wide,1);c.translate(0,22)
    for(let layer=0;layer<2;layer++){
      for(let i=12;i>=0;i--){
        const f=i/12,spread=out((t+.21-f*.18)/.5)
        const wave=sin(t*4.5-1.8*f)*spread
        const x=55+spread*(218-123*f+41*sin(PI*f))
        const y=-140+f*246-spread*(93-105*f)+wave*(18+17*f)
        const bend=50+wave*12
        c.save()
        if(layer)c.scale(.69,.63)
        c.rotate(.5*(1-spread)+beat*.055)
        const feather=new Path2D()
        feather.moveTo(4,0)
        feather.bezierCurveTo(44,-bend-9,x*.66,y+53-78*f,x,y)
        feather.bezierCurveTo(x*.82,y+83-17*f,71,38,4,0)
        const g=c.createLinearGradient(30,0,x,y)
        g.addColorStop(0,'#7e1224');g.addColorStop(.5,layer?'#ff5a15':'#ed3012')
        g.addColorStop(.88,'#ffb82f');g.addColorStop(1,cream)
        c.fillStyle=g;c.fill(feather);stroke(c,feather,'#ffc553',1.5)
        c.beginPath();c.moveTo(31,-15);c.quadraticCurveTo(x*.71,y+72-57*f,x,y)
        c.strokeStyle=cream;c.lineWidth=1.4;c.stroke()
        c.restore()
      }
    }
    c.restore()
  }
  c.globalCompositeOperation='lighter'
  for(let i=0;i<48;i++){
    const v=(t*.65+i*.76+2)%1
    const x=(i*.618%1-.5)*804,y=150-v*410
    c.globalAlpha=lift*sin(PI*v)
    halo(c,x,y,22,'#ff6112',.86)
    c.fillStyle='#ffbf38';c.fillRect(x,y,3,10)
  }
  c.restore()
  hero(0,24*(1-unfold)-14*beat,242,t+.89)
}

export function rift({c,t,lift,hero,view,motion,time}){
  const split=pulse(t+.39,.54,1.04),open=out((t+.48)/.66)
  c.save();c.globalAlpha=lift
  c.translate(0,-33);c.rotate(-.25)
  halo(c,0,0,389,'#6c15d8',.88)
  c.scale(.36+.64*open,.06+.94*open)
  // The far edge of the accretion disc bends over the dark centre.
  const radius=138+14*split
  const voidSky=c.createRadialGradient(0,0,10,0,0,radius)
  voidSky.addColorStop(0,'#020219');voidSky.addColorStop(.8,'#190836');voidSky.addColorStop(1,'#6434ac')
  circle(c,0,0,radius,voidSky)
  for(let i=1;i<=40;i++){
    const a=i*2.4+t,r=radius*(i*.75488%1)
    c.fillStyle=i%4?'#883dda':'#f6ceff'
    c.fillRect(r*cos(a),r*sin(a),2,2)
  }
  for(let j=0;j<21;j++){
    const a=j*2.4+t*(1.45+j*.13),r=radius+3+j*2
    const arc=new Path2D()
    arc.arc(0,0,r,a,a+1.22+sin(j))
    stroke(c,arc,'#9733ff44',8);stroke(c,arc,j%4?'#c293ff99':'#fff1fb',1.6)
  }
  circle(c,0,0,radius,'#f2c8ff',3)
  c.globalCompositeOperation='lighter'
  for(let i=0;i<32;i++){
    const x=264+i*5
    c.beginPath();c.ellipse(0,0,x,8+i*1.55,0,0,PI)
    c.strokeStyle=i%4?'#7824fd66':'#f39bf8aa';c.lineWidth=1+sin(t*5+i)*.8;c.stroke()
  }
  c.restore()
  c.save();c.globalAlpha=lift
  for(let i=0;i<23;i++){
    const a=i*2.4+t*.5,d=184+sin(7*i)*41+split*102
    c.save();c.translate(d*cos(a)*1.28,d*sin(a)*.81-30)
    c.globalAlpha*=.5+.5*sin(i*13+t*3)**2
    c.rotate(a+t*1.7)
    const k=.48+.6*(1+cos(i*1.1+t))
    c.scale(k,k)
    path(c,'M-12 -12L18 -24L6 21L-9 9Z','#4318809f','#ca80ff',1)
    path(c,'M-12 -12L18 -24L-6 0L6 21Z','#e0b9ff80')
    c.restore()
  }
  if(split>0){
    for(const sign of sides){
      c.save();c.translate(sign*171*split,-32-44*split);c.scale(1.47,1.47)
      c.globalAlpha*=split*.88
      view.echo.figure(c,{motion:{...motion,face:sign}},time,false)
      c.restore()
    }
  }
  c.restore()
  c.save();c.globalAlpha=1-ease((split-.4)/.55)
  hero(0,2-29*split,233*(1-.42*split),t+.27)
  c.restore()
  if(split>0){
    c.save();c.globalCompositeOperation='lighter'
    c.scale(1,.45)
    halo(c,0,-45,176,'#a82aff',split)
    glint(c,0,-45,83*split**4,'#b783ff')
    c.restore()
  }
}

function apparition(view,fx,motion,time,color,size){
  // Composite the rig at native resolution before applying a translucent
  // spirit tint so overlapping body parts stay seamless.
  if(!fx.avatar){
    const layer=buffer(512)
    fx.avatar=new Actors(layer,view.art.rigs,halo)
  }
  const b=fx.avatar.c
  b.clearRect(0,0,512,512)
  fx.avatar.draw({motion},256,307,374,time,motion.pace)
  b.save()
  b.globalCompositeOperation='source-atop'
  b.fillStyle=color+'56';b.fillRect(0,0,512,512)
  b.globalCompositeOperation='destination-in'
  const mist=b.createLinearGradient(0,0,0,478)
  mist.addColorStop(0,'#fff0');mist.addColorStop(.08,'#fff')
  mist.addColorStop(.48,'#fff');mist.addColorStop(1,'#fff0')
  b.fillStyle=mist;b.fillRect(0,0,512,512)
  b.restore()
  view.c.drawImage(b.canvas,-size/2,-size*.54,size,size)
}

export function union({view,c,fx,t,lift,hero,w,motion,time}){
  const life=w.soul==='life',twin=w.soul==='echo'
  const color=!w.swordPath?w.ultSkill.color:life?'#48eeee':twin?'#c589ff':'#ffd470'
  const join=ease((t+.66)/.66),rise=out(t/.56)
  c.save();c.globalAlpha=lift
  halo(c,0,-80,360,color,.61)
  c.save();c.translate(0,-85)
  corona(c,316,color,t,36)
  circle(c,0,0,165+5*sin(3*t),color,1.6)
  circle(c,0,0,181,cream,1)
  if(life){
    for(let j=0;j<6;j++){
      c.save();c.rotate(j*TAU/6+t*.26);c.translate(0,-166)
      const panel=new Path2D()
      for(let i=0;i<6;i++)panel.lineTo(43*cos(TAU*i/6),43*sin(TAU*i/6))
      panel.closePath()
      c.fillStyle='#21839a88';c.fill(panel)
      stroke(c,panel,'#afffff',2)
      path(c,'M-24 0L-12 -21H12L24 0L12 21H-12Z',null,cream,2)
      c.restore()
    }
  }else if(w.swordPath&&!twin){
    for(const s of sides){
      c.save();c.globalAlpha*=rise;c.scale(s,1);c.translate(186*rise,38)
      c.rotate(1.94)
      c.drawImage(view.recallSword,-163,-37,326,74)
      c.restore()
    }
  }
  c.restore()
  // The two small spirits meet inside the hero. Their combined form rises
  // behind the body, keeping the same soul motif used during combat.
  for(const sign of sides){
    if(join<1){
      c.save();c.translate(sign*245*(1-join),-103+178*join)
      c.globalAlpha*=1-join
      view.echo.figure(c,{motion:{...motion,face:-sign}},time,!twin)
      c.restore()
    }
  }
  if(rise>0){
    for(const sign of twin?sides:[0]){
      c.save();c.translate(sign*111*rise,67-139*rise);c.scale(rise,rise)
      c.globalAlpha*=.9
      const pose={...motion,face:sign||motion.face,ultAt:time-t-.4}
      if(w.school==='body')drawVajra(c,view.art.martial,0,12,408,t,.97)
      else if(w.school==='phoenix')asura(c,view.art.asura,0,8,400,t,.98)
      else if(w.school==='frost')celestial(c,view.art.arcana,0,8,400,t,.98)
      else apparition(view,fx,pose,time,color,twin?362:447)
      c.restore()
    }
  }
  c.restore()
  halo(c,0,85,118,'#03243d',.83*lift)
  hero(0,88,158,t+.4)
}

function crane(c,x,y,size,t){
  c.save();c.translate(x,y);c.scale(size,size)
  const beat=sin(6*t)
  for(const side of sides){
    c.save();c.scale(side,1);c.rotate(beat*.36)
    path(c,'M-2 0Q18 -24 52 -28L40 -15L48 -16L28 -7L34 -8L0 6',cream,'#ffcb68',1)
    path(c,'M32 -17L52 -28L40 -15L48 -16L28 -7L34 -8L21 -5Z','#49262b')
    c.restore()
  }
  path(c,'M-5 4Q-6 -6 -1 -13L-4 -21Q0 -27 4 -22L1 -14L6 5L0 17Z','#fffce3')
  circle(c,0,-22,2.4,'#bc3420')
  c.restore()
}

// Each leaf rotates about its outer post. A foreshortened inner edge and
// progressively wider stairs give the gate depth as the light breaks through.
export function heaven({c,t,lift,hero,wide,view}){
  const rise=ease((t+.72)/.75),open=ease((t+.06)/.71)
  c.save();c.globalAlpha=lift
  c.translate(0,120*(1-rise))
  halo(c,0,-98,379,'#ffb829',.63)
  const sky=c.createLinearGradient(0,-194,0,32)
  c.drawImage(view.art.pilgrimage,1710,0,449,445,-110,-186,220,218)
  sky.addColorStop(0,'#ffaf3220');sky.addColorStop(.6,'#fffaea40');sky.addColorStop(1,'#ffdc95')
  c.fillStyle=sky;c.fillRect(-110,-186,220,218)
  for(let j=0;j<13;j++){
    const v=j/12,d=110+149*v*v,y=32+116*v*v
    c.fillStyle='#9e5831'
    c.fillRect(-d,y,d*2,21)
    c.fillStyle=cream;c.fillRect(-d,y,d*2,2+v*2)
  }
  for(const s of sides){
    c.save();c.scale(s,1)
    c.save();c.translate(110,0)
    const angle=1.48*open
    c.transform(cos(angle),-.34*sin(angle),0,1,0,0)
    c.fillStyle='#672426';c.fillRect(-111,-187,111,220)
    c.strokeStyle='#ffbd54';c.lineWidth=4;c.strokeRect(-109,-185,107,216)
    c.strokeRect(-98,-174,85,191)
    for(let i=0;i<4;i++)for(let j=0;j<7;j++)circle(c,-86+20*i,-161+27*j,2.8,cream)
    circle(c,-80,-82,11,'#edb34e',4)
    c.restore()
    for(const x of [122,183]){
      const y=x===122?-195:-146
      c.fillStyle='#5d2023';c.fillRect(x-10,y,20,40-y)
      c.fillStyle='#dd8533';c.fillRect(x-9,y,4,40-y)
      for(const v of [y,9]){
        c.fillStyle='#8b4520';c.fillRect(x-16,v,32,27)
        c.strokeStyle='#ffcc71';c.lineWidth=2;c.strokeRect(x-16,v,32,27)
        c.fillStyle=cream;c.fillRect(x-14,v+6,28,3)
      }
    }
    path(c,'M107 -174L139 -182Q178 -154 226 -186Q212 -165 198 -161L185 -143H116Z','#66312c','#ffd982',3)
    path(c,'M0 -253L42 -253Q120 -189 185 -239Q169 -206 141 -199L134 -178H0','#65302e','#ffc95b',3)
    path(c,'M0 -244L42 -244Q84 -209 148 -218L120 -206H0Z','#daa142')
    path(c,'M0 -198H139M0 -190H136M0 -178H133M130 -135H190',null,cream,3)
    path(c,'M112 22L281 147V171L240 151L109 39Z','#88411f','#fdda91',2)
    for(let i=0;i<4;i++){
      const v=i/3
      c.save();c.translate(119+144*v,27+109*v);c.scale(.55+v*.45,.55+v*.45)
      path(c,'M-10 4V-45H10V4Z M-15 -45V-51H15V-45Z','#b67a41',cream,2)
      circle(c,0,-60,9,'#ffdb8a')
      halo(c,0,-60,43,'#ffda6c',.68)
      c.restore()
    }
    c.save();c.translate(240,140);c.scale(2,.55)
    halo(c,0,0,133,'#ffe6b8',.56);c.restore()
    c.fillStyle='#efa738';c.fillRect(152,-164,3,39)
    halo(c,153,-119,42,'#ff7125');circle(c,153,-119,10,'#ffce62')
    c.restore()
  }
  path(c,'M0 -278L12 -250L0 -230L-12 -250Z','#eea33b',cream,2)
  c.save();c.globalAlpha*=open;c.globalCompositeOperation='lighter'
  c.translate(0,-75)
  corona(c,385,'#ffe486',t)
  halo(c,0,0,214,'#ffcd60',.26+.61*pulse(t,.49,.94))
  c.restore()
  for(const s of sides){
    const v=out((t-.13)/1.4)
    crane(c,s*(30+214*v)*wide,-44-152*v+15*s,v*.89,t+s)
    crane(c,s*(24+246*v)*wide,-40-89*v+11*s,v*.58,t+s*1.7)
  }
  c.restore()
  hero(0,91-61*open,186-28*open,t+.28)
}

// Keep the tip fixed while the upper channel forks. The branches share the
// parent path up to their point of separation, even on a slow frame.
function thunderbolt(c,x,y,dx,dy,phase,weight){
  const line=new Path2D(),forks=new Path2D()
  const noise=i=>sin(i*83.24+phase*7.4)*cos(i*9.1+phase)
  line.moveTo(x,y)
  for(let i=1;i<=25;i++){
    const u=i/25
    const px=x+dx*u+sin(u*PI)*(34*noise(i)+29*sin(u*10+phase))
    const py=y+dy*u
    line.lineTo(px,py)
    if(i%4===0){
      const dir=noise(i+10)>0?1:-1
      forks.moveTo(px,py)
      for(let j=1;j<9;j++)forks.lineTo(px+dir*j*10+10*noise(i+j),py-9*j+13*noise(i-j))
    }
  }
  for(const [width,color] of [[34,'#5920c83c'],[14,'#9454fe96'],[6,'#cfadff'],[2.7,'#ffffff']]){
    stroke(c,line,color,width*weight);stroke(c,forks,color,width*.33*weight)
  }
}

export function storm({c,t,lift,hero,motion,wide}){
  const impact=pulse(t+.04,.07,.44)
  const x=motion.face*26,y=-124+impact*22
  c.save();c.globalCompositeOperation='lighter'
  halo(c,0,-112,390,'#6008f3',lift*.68)
  c.save();c.translate(0,119);c.scale(1,.2)
  halo(c,0,0,358,'#6550ff',.72*lift)
  for(let i=0;i<3;i++){
    const age=t-.32*i
    if(age<0||age>1.34)continue
    const u=out(age/1.34)
    c.globalAlpha=lift*(1-u)
    circle(c,0,0,49+u*423,'#c3a1ff',11*(1-u)+.1)
  }
  c.restore()
  c.lineWidth=1
  c.strokeStyle='#d7b9ff'
  c.globalAlpha=lift*.4
  c.beginPath()
  for(let i=1;i<=96;i++){
    const rainX=(i*.75488%1-.5)*1550
    const rainY=(i*81+790+t*820)%760-514
    c.moveTo(rainX-rainY*.24,rainY);c.lineTo(rainX-rainY*.24-7,rainY+29)
  }
  c.stroke()
  for(const sign of sides){
    const strike=t-(sign===1?.7:.31)
    const charge=pulse(strike+.04,.07,.48)
    const phase=sign*2+Math.floor(t*11)*.31
    c.globalAlpha=lift*(.26+.45*charge+.24*cos(4*t+sign)**2)
    thunderbolt(c,sign*149,114,sign*153*wide,-549,phase,.48+.29*charge)
    if(t>0){
      thunderbolt(c,sign*149,114,-149*sign,-13,phase,.36)
      thunderbolt(c,sign*149,114,191*sign,-32,phase*.7,.27)
      glint(c,sign*149,114,17+19*charge,'#b98aff')
      c.save();c.translate(sign*149,114);c.scale(1,.26)
      halo(c,0,0,123,'#b599ff')
      c.restore()
    }
  }
  if(t>-.45){
    const channel=ease((t+.45)/.43)
    c.globalAlpha=channel*(1-.39*ease(t/.48))
    for(let i=-1;i<=1;i++){
      thunderbolt(c,x,y-520*(1-channel),i*164*wide,-541*channel,i*8+Math.floor(t*14)*.17,i?.58:1.09)
    }
  }
  c.restore()
  hero(0,impact*21,234,.62+clamp(t,0,1.3)*.46)
  c.save();c.globalCompositeOperation='lighter';c.globalAlpha=lift
  glint(c,x,y,19+27*impact,'#b592ff')
  halo(c,x,y,130+100*impact,'#9485ff',.37+impact*.52)
  c.restore()
}
