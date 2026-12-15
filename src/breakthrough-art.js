import {rankTitle,realmName,schoolById} from './schools.js'
import {schoolAura,schoolSeal} from './school-art.js'
import {rewards} from './regions.js'
import {clamp,TAU} from './geometry.js'
import {ease,pulse} from './motion.js'
import {buffer,circle,halo,path} from './brush.js'
import {elixir,nascent,awakening,rift,union,heaven,storm} from './realm-scenes.js'

// Stage order follows the campaign. The burst is the moment of contact,
// shared by the choreography, the sound cue and the inscription.
const scenes=[
  {draw:foundation,burst:.97,color:'#29f6cd',sky:'#021322'},
  {draw:elixir,burst:1.14,color:'#ffbd44',sky:'#491707'},
  {draw:nascent,burst:.94,color:'#7dbbff',sky:'#071c56'},
  {draw:awakening,burst:.89,color:'#ff7650',sky:'#590d19'},
  {draw:rift,burst:1.03,color:'#b789ff',sky:'#1e053d'},
  {draw:union,burst:1.05,color:'#48efff',sky:'#00373f'},
  {draw:heaven,burst:1.08,color:'#ffbd54',sky:'#482132',map:9},
  {draw:storm,burst:1.1,color:'#b79cff',sky:'#180732',map:8}
]

// The ninth clear carries the stored lightning into the final duel.
export function promotionFor(w,firstClear,reduced=false){
  const school=schoolById(w.run?.skill||w.school)
  if(w.mode==='choose'){
    return {major:false,age:0,reduced,school,title:realmName(w.level,school?.id),duration:reduced?.32:.72}
  }
  if(!firstClear||w.mode!=='won')return null
  const stage=w.run.index+1
  const scene=stage===10&&school?scenes[6]:scenes[stage-1]
  if(!scene)return null
  return {major:true,age:0,delay:.4,reduced,stage,school,title:rankTitle(school?.id,stage),
    reward:school?(school.gifts[stage]||school.verse):rewards[stage-1].split(' · ')[1],
    burst:reduced?.45:scene.burst,duration:reduced?1.55:scene.burst+1.81}
}

// Let the boss defeat effects play before starting the scene and its audio cue.
export function advancePromotion(fx,dt){
  if(fx.delay>0){
    const wait=Math.min(dt,fx.delay)
    fx.delay-=wait
    dt-=wait
  }
  const before=fx.age
  fx.age+=dt
  return fx.major&&before<fx.burst&&fx.age>=fx.burst
}

const {sin,cos}=Math
const gold='#ffba44'
const out=u=>1-(1-clamp(u,0,1))**3

// Trails converge on the sword, then fly back out with a fast initial impulse.
// Use fixed seeds so that rotating a phone doesn't reshuffle the particles.
function sparks(c,t,color,count){
  c.save()
  c.globalCompositeOperation='lighter'
  for(let i=0;i<count;i++){
    const seed=i*.7548777%1,depth=i*.56984%1
    const u=t+seed*.08
    const v=u<0?clamp(-u*1.8,0,1):out(u/(.64+depth*1.4))
    const a=i*2.4+v*(u<0?1.5:.25)
    const r=22+v*(144+seed*590)
    const x=r*cos(a),y=r*sin(a)-Math.max(0,u)*98*depth
    const tail=(u<0?-1:1)*(1-v)*(v*90+15)
    c.globalAlpha=(u<0?1-v:clamp(1.53-u,0,1))*(.48+.52*depth)
    c.strokeStyle=i%3?'#ffe69a':color;c.lineWidth=.66+depth*2
    c.beginPath();c.moveTo(x,y);c.lineTo(x-cos(a)*tail,y-sin(a)*tail);c.stroke()
    if(i%3===0)halo(c,x,y,12,color)
  }
  c.restore()
}

function flash(c,t,color){
  const u=out(t/.65),light=pulse(t+.07,.11,.45)
  c.save()
  c.globalCompositeOperation='lighter'
  if(u>0&&u<1){
    c.globalAlpha=1-u
    circle(c,0,0,30+680*u,color,11*(1-u))
    circle(c,0,0,30+586*u,'#fff9c7',3)
  }
  c.globalAlpha=light*.79
  halo(c,0,0,330,gold)
  halo(c,0,0,176,'#fffbd0')
  c.scale(1,11)
  halo(c,0,0,125,color)
  halo(c,0,0,62,'#ffef91')
  c.scale(11,.009)
  halo(c,0,0,76,gold)
  halo(c,0,0,49,'#fffbdf')
  c.restore()
}

function minor(view,w,fx){
  const {c,cam,w:width,h:height}=view
  const {age,reduced,title}=fx,t=age-.18
  const x=width/2+w.hero.x-cam.x,y=height/2+w.hero.y-cam.y
  c.save()
  c.fillStyle='#031724'
  c.globalAlpha=.43*ease(age/.16);c.fillRect(0,0,width,height)
  c.translate(x,y)
  if(!reduced){
    c.globalAlpha=pulse(age,.19,.85)
    c.globalCompositeOperation='lighter'
    const u=out(t/.48)
    view.ring({x:0,y:0},(180-125*ease(age/.18))+u*181,age*2,true,.88)
    view.ring({x:0,y:0},84+u*81,-age*3,false,.66)
    c.save();c.scale(.67,.67);flash(c,t,fx.school?.color||'#26efd2');c.restore()
    sparks(c,t,fx.school?.color||'#2bead8',44)
    c.globalCompositeOperation='source-over'
  }
  const lift=reduced?1:out((t+.04)/.29)
  c.globalAlpha=(reduced?ease(age/.13):lift)*ease((fx.duration-age)/.13)
  c.translate(clamp(x,163,width-163)-x,(y<175?1:-1)*(102+38*lift))
  const g=c.createLinearGradient(-205,0,205,0)
  g.addColorStop(0,'#03161d00');g.addColorStop(.28,'#03161de8')
  g.addColorStop(.72,'#03161de8');g.addColorStop(1,'#03161d00')
  c.fillStyle=g;c.fillRect(-205,-37,410,74)
  c.textAlign='center';c.font='49px Brush,serif'
  c.fillStyle='#ffe397';c.fillText(title,0,16)
  c.restore()
}

function landscape(view,opacity,t,{sky,map}){
  const {c,w,h,art}=view,img=map===undefined?art.pilgrimage:art.maps[map]
  const scale=Math.max(w/img.width,h/img.height)*(1.08-.04*t)
  const width=img.width*scale,height=img.height*scale
  c.save()
  c.globalAlpha=opacity
  c.drawImage(img,(w-width)/2,map===undefined?(h-height)/2:0,width,height)
  const wash=c.createLinearGradient(0,0,0,h)
  wash.addColorStop(0,sky+(map===undefined?'ea':'60'));wash.addColorStop(.44,sky+'aa')
  wash.addColorStop(.71,'#011624de');wash.addColorStop(1,'#020f1bf5')
  c.fillStyle=wash;c.fillRect(0,0,w,h)
  c.restore()
}

// A pair of tapered streams follows the tilted plane of the floor seal.
// The tips rise as the outer swords unfold.
function currents(c,t,color,lift){
  c.save()
  c.globalCompositeOperation='lighter'
  const open=out(t/.63)
  for(let i=0;i<2;i++){
    c.save()
    c.scale(i?-1:1,1)
    const line=new Path2D()
    let x,y
    for(let j=0;j<=54;j++){
      const v=j/54,a=v*4.1+t*3.8+i*.58
      const r=120+v*(105+193*open)
      x=cos(a)*r;y=114+sin(a)*r*.16-v*v*(78+open*155)
      line.lineTo(x,y)
    }
    const ink=c.createLinearGradient(0,145,0,25-150*open)
    ink.addColorStop(0,color+'00');ink.addColorStop(.72,color+'b0');ink.addColorStop(1,'#fffbe3')
    c.strokeStyle=ink
    for(const size of [18,5,1.5]){
      c.globalAlpha=lift*(1-.4*open)/size
      c.lineWidth=size;c.stroke(line)
    }
    halo(c,x,y,31,color)
    circle(c,x,y,3,'#fffde5')
    c.restore()
  }
  c.restore()
}

function motes(c,t,lift,color){
  c.save()
  c.globalCompositeOperation='lighter'
  for(let i=1;i<=90;i++){
    const v=i*.56984%1,a=i*TAU*.618034
    const x=(i*.75488%1-.5)*1730+24*sin(a+t)
    const y=(900*v+950-t*(65+110*v))%900-419
    c.globalAlpha=lift*(.41+.36*cos(a+t*3))
    c.fillStyle=i%2?'#ffdc82':color;c.fillRect(x,y,1+2*v,2+4*v)
    if(i%3===0)halo(c,x,y,17,i%2?gold:color,.72)
  }
  c.restore()
}

function spiritSword(color){
  const c=buffer(160,520)
  c.translate(80,438);c.scale(2,2)
  c.lineJoin='round'
  const g=c.createLinearGradient(0,0,0,-200)
  g.addColorStop(0,'#112841');g.addColorStop(.57,color);g.addColorStop(1,'#ffffdd')
  const edge='M0 -204L9 -156L7 -14L0 5L-7 -14L-9 -156Z'
  path(c,edge,null,'#07223577',4)
  path(c,edge,g,'#fffcda',1.4)
  path(c,'M0 -204L-1 -22L-7 -9L-8 -157Z','#fffff798')
  path(c,'M0 -184V-26M-5 -41L0 -21L5 -41',null,'#ffffda',1.5)
  path(c,'M-3 20V-6H3V20L6 25L0 37L-6 25Z','#694321','#ffd680',1.5)
  path(c,'M-30 -27Q-23 -5 -9 0L0 10L9 0Q23 -5 30 -27L13 -15L17 -24L0 -12L-17 -24L-13 -15Z',
    '#bd7829','#ffeda9',1.8)
  path(c,'M0 -24L8 -7L0 6L-8 -7Z',color,'#fff6ca',2)
  return c.canvas
}

function fan(c,fx,color,t){
  fx.sword??=spiritSword(color)
  const pairs=4
  for(let i=-pairs;i<=pairs;i++){
    const v=Math.abs(i)/pairs
    const age=t-.16*v
    if(age<=0)continue
    const u=out(age/.41)
    const a=i/pairs*(1.32+.04*sin(2*t)-.4*(1-u))
    c.save()
    c.translate(0,86);c.rotate(a)
    c.globalAlpha=u
    c.translate(0,-(74+v*43)*u-5*sin(4*t+Math.abs(i)))
    const size=(i===0?1.25:i%2?.88:1.05)*(1-.25*v)*u
    c.scale(size,size)
    c.save()
    c.globalCompositeOperation='lighter'
    c.scale(.5,1.8)
    halo(c,0,-55,102,color,2.1/pairs)
    c.restore()
    c.drawImage(fx.sword,-40,-219,80,260)
    c.translate(0,-204)
    c.globalCompositeOperation='lighter'
    const shine=.5+.5*cos(age*8-v*4)
    halo(c,0,0,20+22*shine,color,.86)
    c.scale(.58+.68*shine,.58+.68*shine)
    path(c,'M-13 0Q0 -1 0 -15Q1 -1 13 0Q1 1 0 15Q-1 1 -13 0','#fffde1')
    c.restore()
  }
}

function formation(view,t,lift,color){
  const c=view.c
  const open=out(t/.43)
  c.save()
  c.globalCompositeOperation='lighter'
  c.globalAlpha=lift
  halo(c,0,0,390,color,.21)
  halo(c,0,0,155+94*open,gold,.54)
  const r=184-98*lift+123*open
  view.ring({x:0,y:-25*open},r,.32*t+1.6*(1-open),true,.59)
  view.ring({x:0,y:-25*open},r*.89,-.46*t,false,.21)
  c.translate(0,65+70*lift)
  c.scale(1,.2)
  const floor=169+119*open
  halo(c,0,0,400,color,.54)
  view.ring({x:0,y:0},floor,t*.85,true,.85)
  view.ring({x:0,y:0},floor*.76,-t*.8,false,.65)
  for(let i=0;i<5;i++){
    const v=(t*.82+i/5+1)%1
    c.globalAlpha=lift*(1-v)
    c.beginPath()
    c.arc(0,0,floor*(.76+v*.6),t*3+i*2,t*3+i*2+2.7)
    c.strokeStyle=i%2?color:'#ffde85';c.lineWidth=4*(1-v);c.stroke()
  }
  c.restore()
}

function foundation({view,c,fx,t,lift,color,hero}){
  formation(view,t,lift,color)
  currents(c,t,color,lift)
  if(!fx.school||fx.school.id==='swords')fan(c,fx,color,t)
  else schoolSeal(c,fx.school,0,-59,140+53*out(t/.4),t,lift,view.art)
  if(!fx.reduced)sparks(c,t,color,152)
  hero(0,0,222+34*out(t/.28),t+.54)
  if(!fx.reduced)flash(c,t,color)
}

function inscription(c,fx,t){
  const reveal=fx.reduced?1:out((t-.14)/.33)
  const fade=ease((fx.duration-fx.age)/.2)
  if(!reveal||!fade)return
  c.save()
  c.translate(0,292-19*reveal)
  c.textAlign='center'
  const n=fx.title.length,step=n===2?154:105
  c.font=(n===2?136:101)+'px Brush,serif'
  const ink=c.createLinearGradient(0,-62,0,70)
  ink.addColorStop(0,'#fff6cb');ink.addColorStop(.33,'#fffbe9')
  ink.addColorStop(.62,'#ffdc87');ink.addColorStop(1,'#d37e33')
  for(let i=0;i<n;i++){
    const u=fx.reduced?1:out((t-.14-i*.085)/.34)
    if(!u)continue
    c.save()
    c.translate((i-(n-1)*.5)*(step+44*(1-u))-9,0)
    c.scale(1.4-.4*u,1.4-.4*u)
    c.globalAlpha=u*fade
    c.fillStyle='#5d3118';c.fillText(fx.title[i],0,51)
    c.shadowColor='#e88e2eaa';c.shadowBlur=14
    c.fillStyle=ink;c.fillText(fx.title[i],0,48)
    c.restore()
  }
  c.globalAlpha=fade*(fx.reduced?1:ease((t-.4)/.2))
  c.save()
  c.translate(n*step*.5+6,-14);c.rotate(.08)
  c.fillStyle='#b42115';c.fillRect(-17,-33,34,66)
  c.strokeStyle='#ffbb75';c.lineWidth=1.8;c.strokeRect(-15,-31,30,62)
  c.fillStyle='#fff1c9';c.font='28px Brush,serif'
  c.fillText(fx.stage===10?'圆':'破',0,-5);c.fillText(fx.stage===10?'满':'境',0,22)
  c.restore()
  c.translate(0,107)
  c.fillStyle='#fff0c4';c.font='29px Song,serif'
  c.fillText(fx.reward,0,0,496)
  for(const sign of [-1,1]){
    c.save();c.scale(sign,1);c.translate(Math.min(256,fx.reward.length*15+20),-10)
    const g=c.createLinearGradient(0,0,140,0)
    g.addColorStop(0,'#ffde93');g.addColorStop(1,'#ffde9300')
    path(c,'M0 0L7 -6L14 0L7 6Z M16 0L21 -3L26 0L21 3Z M26 -1L140 0L26 1Z',g)
    c.restore()
  }
  c.restore()
}

export function drawPromotion(view,w){
  const fx=w.promotion
  if(!fx.major)return minor(view,w,fx)
  const {w:width,h:height,c,cam}=view
  const {age,burst,reduced}=fx
  const h=w.hero,m=h.motion,scene={...scenes[fx.stage===10?6:fx.stage-1]}
  if(fx.school){scene.color=fx.school.color;scene.sky=fx.school.sky}
  const lift=reduced?1:ease((age-.3)/(burst-.3))
  // Work in a centred 800-unit composition, anchored to the actual hero
  // before takeoff. Keep the main action and caption inside portrait screens.
  const scale=Math.min(height/800,width/600)
  const x=width/2+(h.x-cam.x)*(1-lift)
  const y=height/2+(h.y-cam.y-6)*(1-lift)-98*scale*lift
  const t=reduced?.86:age-burst
  if(lift)landscape(view,lift,Math.max(0,t),scene)
  c.save()
  c.translate(x,y)
  c.scale(scale,scale)
  const wide=clamp(width/scale/600,1,1.45)
  const time=w.time+(reduced?1.2:age)
  const motion={...m,speed:m.speed*(1-lift)}
  // Each scene directs a detached pose, leaving the combat rig untouched.
  function hero(dx,dy,size,charge){
    const pose={...motion,ultAt:time-charge*ease(lift*4)}
    view.actors.draw({motion:pose},dx*lift,dy*lift,102/scale*(1-lift)+size*lift,time,m.pace)
  }
  if(lift){
    motes(c,t,lift,scene.color)
    if(fx.school)schoolAura(c,fx.school,t,wide,lift,view.art)
    scene.draw({view,w,c,fx,t,lift,wide,color:scene.color,hero,motion,time})
  }else view.actors.draw(h,0,0,102/scale,time,m.pace)
  if(age>=burst)inscription(c,fx,t)
  c.restore()
}
