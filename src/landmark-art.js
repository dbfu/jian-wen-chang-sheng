import {buffer,circle,halo,path} from './brush.js'
import {dist,TAU} from './geometry.js'
import {swordCoverRadius,windCover,windCoverRadius,gateRadius} from './regions.js'
import {light,spark} from './enemy-art.js'
import {ease} from './motion.js'

const {sin,cos,PI}=Math
// Atlas cells have different contact points. Anchor the stone foot (not
// the middle of the sprite) at the world position used by collisions.
const props={
  tomb:  {cell:0,size:142,x:-71,y:-114,gem:-72,color:'#32ffce'},
  cliff: {cell:1,size:136,x:-63,y:-108,gem:-75,color:'#ffb62d'},
  tide:  {cell:2,size:147,x:-71,y:-105,gem:-70,color:'#32cfff'},
  prison:{cell:3,size:115,x:-58,y:-90,gem:-31,color:'#dc50ff'}
}

function arc(c,r,a,b,color,width){
  c.beginPath();c.arc(0,0,r,a,b)
  c.strokeStyle=color;c.lineWidth=width;c.stroke()
}

// Bake the engraved border and soft inner edge once. Only the two
// travelling highlights change over time, never the safe radius.
function wardTexture(){
  const c=buffer(480)
  c.translate(240,240);c.scale(2,2)
  const fill=c.createRadialGradient(0,0,0,0,0,100)
  fill.addColorStop(0,'#16fbb441');fill.addColorStop(.68,'#09caa61a')
  fill.addColorStop(.92,'#22e3b837');fill.addColorStop(1,'#46ffcf82')
  circle(c,0,0,100,fill)
  circle(c,0,0,100,'#064039af',5)
  circle(c,0,0,100,'#80fff1',1.9)
  circle(c,0,0,94,'#8efbddb0',1)
  for(let i=0;i<8;i++){
    c.rotate(PI/4)
    arc(c,87,.13,PI/4-.13,'#91ffde9c',1.2)
    path(c,'M83 0Q91 -1 94 -6L104 0L94 6Q91 1 83 0Z','#0c6562','#abffea',1.3)
    path(c,'M90 0L96 -3L100 0L96 3Z','#fff4ad')
    if(i%2){
      path(c,'M93 -7Q87 -12 87 -26L89 -15L97 -11Z M93 7Q87 12 87 26L89 15L97 11Z','#b8ffed')
      path(c,'M83 0L75 -3L62 0L75 3Z','#fae1a7')
    }
  }
  return c.canvas
}
let border
function ward(c,p,r,t,active){
  border??=wardTexture()
  c.save();c.translate(p.x,p.y)
  c.scale(r/100,r/100)
  c.globalAlpha=active?1:.77
  c.drawImage(border,-120,-120,240,240)
  c.globalCompositeOperation='lighter'
  if(active){
    circle(c,0,0,100,'#19f1ba29')
    circle(c,0,0,100,'#7bffdb',3)
  }
  c.rotate(t*.65)
  for(let i=0;i<2;i++){
    c.rotate(PI)
    arc(c,99,-.52,0,'#99fceca3',2.7)
    spark(c,100,0,active?7:4,'#2dfec9')
  }
  c.restore()
}

function monument(c,art,id,p,t,hero,flip=false){
  const {cell,size,x,y,gem,color}=props[id]
  const sheet=art.landmarks,side=sheet.width/2
  // Fade only the upright artwork where it would compete with the hero.
  const distance=Math.hypot(hero.x-p.x,hero.y-p.y+40)
  const opacity=.5+.5*ease((distance-22)/68)
  c.save();c.translate(p.x,p.y)
  if(flip)c.scale(-1,1)
  c.save();c.scale(1,.36)
  halo(c,0,38,size*.72,'#010609')
  halo(c,3,48,size*.49,'#010609',.72)
  if(id==='tide')light(c,art,'wave',0,13,218,218,.88,t*.75)
  c.restore()
  c.globalAlpha=opacity
  c.imageSmoothingQuality='medium'
  const pulse=.5+.5*sin(t*2.6)
  halo(c,0,gem,size*.55,color,.28+.14*pulse)
  c.drawImage(sheet,cell%2*side,Math.floor(cell/2)*side,side,side,x,y,size,size)
  c.globalCompositeOperation='lighter'
  halo(c,0,gem,25,color,.18+pulse*.26)
  spark(c,0,gem,1.7+3.2*pulse,color)
  // A glint travels up the blade. A second charge has a gold halo.
  if(id==='tomb'){
    const u=t*.55%1
    halo(c,0,-4-60*u,18,'#75ffe1',sin(PI*u)*.78)
    if(p.hp>1){
      c.save();c.translate(0,gem);c.scale(1,.42)
      arc(c,35,0,TAU,'#ffe798b8',2.6)
      spark(c,35*cos(t*3),35*sin(t*3),5,'#ffc42a')
      c.restore()
    }
  }
  for(let i=0;i<8;i++){
    const u=(t*.46+i*.618)%1
    const a=i*2.4+t*.53
    const dx=cos(a)*size*(.22+.16*u),dy=sin(a)*15-u*size*.78
    c.globalAlpha=opacity*sin(PI*u)*.88
    if(i%3===0)spark(c,dx,dy,3.8,color)
    else circle(c,dx,dy,1.6,color)
  }
  c.restore()
}

function gate(c,art,p,t,hero){
  ward(c,p,gateRadius,t,p.hold>0)
  monument(c,art,'prison',p,t,hero)
  c.save();c.translate(p.x,p.y)
  if(p.hold>0){
    const end=-PI/2+p.hold*TAU
    arc(c,gateRadius,-PI/2,end,'#884710',10)
    arc(c,gateRadius,-PI/2,end,'#ffda65',7)
    arc(c,gateRadius,-PI/2,end,'#fff9c6',3)
    spark(c,gateRadius*cos(end),gateRadius*sin(end),10,'#ffbf37')
  }
  c.translate(0,gateRadius+30)
  path(c,'M-67 0L-47 -16H47L67 0L47 16H-47Z','#10132aea','#e4bd72',1.4)
  path(c,'M-58 0L-49 -4L-45 0L-49 4Z M58 0L49 -4L45 0L49 4Z','#f4c774')
  c.fillStyle='#fff1bd';c.textAlign='center';c.font='24px Brush,serif'
  c.fillText(p.role===1?'封追兵':'封妖师',0,9)
  c.restore()
}

// Keep shards on the effects clock so a pause, a frozen choice or a
// slow frame cannot restart an impact or resurrect a destroyed shelter.
export function stoneImpact(c,f,u){
  const color=f.broken?f.color:'#ffc650',fade=1-u
  c.save();c.translate(f.x,f.y)
  c.globalAlpha=fade
  c.globalCompositeOperation='lighter'
  const reach=f.r*(1-fade**3)
  halo(c,0,-22,106,color,fade)
  // Leave gaps in the shock wave so it cannot look like live cover.
  for(let j=0;j<6;j++){
    const a=j*TAU/6+u
    arc(c,reach,a,a+.7*fade,color,3)
  }
  for(let i=0;i<(f.broken?16:8);i++){
    const a=i*2.4,d=reach*(.48+.48*sin(i*73)**2)
    const x=d*cos(a),y=d*sin(a)*.58-32*fade-71*sin(PI*u)
    if(i%2)spark(c,x,y,7*fade,color)
    else{
      c.save();c.translate(x,y);c.rotate(a+u*6)
      path(c,'M-4 0L0 -14L5 -3L1 9Z',color,'#fff9d5',1.7)
      c.restore()
    }
  }
  c.restore()
}

// The head points downwind on the cliff, and towards or away from
// the centre in the sea. Stagger the tails to avoid rows of arrows.
function currents(c,w,t){
  const wind=w.region.id==='cliff',outward=w.flowCycle%2
  c.save()
  if(wind)c.rotate(w.flowAngle)
  c.globalAlpha=w.flowPhase<1?.85:.47
  c.globalCompositeOperation='screen'
  const tint=wind?'#ffca57':'#38eaff'
  const streak=c.createLinearGradient(-112,0,10,0)
  streak.addColorStop(0,tint+'00');streak.addColorStop(.8,tint)
  streak.addColorStop(1,wind?'#fff3b8':'#c0fffb')
  c.fillStyle=streak
  for(let j=0;j<42;j++){
    c.save()
    if(wind)c.translate((t*240+j*457)%1580-790,j*38-779)
    else{
      c.rotate(j*TAU/42)
      const r=((outward?t:-t)*150+j*138+60000)%680+92
      c.translate(r,0)
      if(!outward)c.rotate(PI)
    }
    const bend=sin(t*2.2+j)*13
    c.beginPath()
    c.moveTo(-112,bend);c.quadraticCurveTo(-45,-bend,-1,-1.8)
    c.lineTo(-9,-9);c.lineTo(12,0);c.lineTo(-9,9);c.lineTo(-1,1.8)
    c.quadraticCurveTo(-45,3-bend,-112,bend)
    c.fill()
    c.restore()
  }
  c.restore()
}

function reflections(c,w,t){
  if(!w.boss||!w.difficulty.hideBossWarnings){
    for(const [i,p] of w.footprints.entries()){
      const u=(t*.88+i*.38)%1
      c.save();c.translate(p.x,p.y)
      halo(c,0,0,38,'#b226ff',.72)
      c.scale(1,.61)
      circle(c,0,0,17,'#fac4ff',1.8)
      c.globalAlpha=1-u
      circle(c,0,0,18+u*19,'#ec9dff',2)
      c.restore()
      spark(c,p.x,p.y-4,7,'#d941ff')
    }
  }
  if(w.barrier){
    c.save();c.translate(w.boss.x,w.boss.y)
    circle(c,0,0,112,'#cb78ffaf',2)
    c.rotate(t*.44)
    for(let i=0;i<6;i++){
      c.rotate(PI/3)
      arc(c,107,-.33,.33,'#efa6ff',2)
      path(c,'M99 0L111 -6L126 0L111 6Z','#8725cb','#ffe0ff',1.8)
    }
    c.restore()
  }
}

export function landmarks(c,w,t,art){
  if(!w.run)return
  c.save()
  if(w.region.skins)circle(c,0,0,813,w.region.accent+'88',3)
  if(w.secondBreath?.at>t){
    const {x,y,at}=w.secondBreath
    circle(c,x,y,108,'#ff7b28',4)
    circle(c,x,y,108+(at-t)*31,'#ffcb66',3)
  }
  if(w.flowAngle!==undefined)currents(c,w,t)
  if(w.stones){
    const id=w.region.id,wind=id==='cliff'
    for(const [i,p] of w.stones.entries()){
      if(!p.hp)continue
      const phase=t+i*1.37
      if(id!=='tide'){
        const center=wind?windCover(p,w.flowAngle):p
        const r=wind?windCoverRadius:swordCoverRadius
        ward(c,center,r,phase,dist(center,w.hero)<r)
      }
      const flip=wind?cos(w.flowAngle??0)<0:id==='tide'&&i%2===1
      monument(c,art,id,p,phase,w.hero,flip)
    }
  }
  if(w.windShift){
    c.save();c.translate(w.hero.x,w.hero.y);c.rotate(w.flowAngle+PI*.67)
    path(c,'M78 -7H137V-19L169 0 137 19V7H78Z','#ffda65','#583312',2)
    c.restore()
  }
  if(w.wingTarget&&!w.difficulty.hideBossWarnings){
    const {x,y}=w.wingTarget
    circle(c,x,y,101,'#ffeb88',6)
    circle(c,x,y,110+6*sin(t*8),'#ffde77',3)
  }
  if(w.gates&&!w.seal)for(const p of w.gates)gate(c,art,p,t,w.hero)
  if(w.footprints)reflections(c,w,t)
  c.restore()
}
