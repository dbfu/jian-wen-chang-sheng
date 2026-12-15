import {buffer,circle,halo,path,releaseCanvas} from './brush.js'
import {TAU,clamp} from './geometry.js'
import {gateWaveColor} from './regions.js'
import {ease} from './motion.js'
import {light as ice,iceTiles} from './arcana-art.js'
import {light as gold} from './martial-art.js'
import {discharge} from './ink-art.js'

const {sin,cos,PI}=Math
const tiles={
  dragon:[0,21,416,328],eye:[424,0,403,367],feather:[832,83,421,204],
  seal:[4,390,410,380],fire:[424,370,389,409],glass:[835,385,416,377],
  sword:[0,906,413,208],wave:[420,789,411,406],chain:[839,790,411,401]
}
export function light(c,art,key,x,y,w,h,alpha=1,a=0){
  if(alpha<=0||w<1||h<1)return
  c.save();c.translate(x,y);c.rotate(a)
  c.globalCompositeOperation='screen';c.globalAlpha*=alpha
  c.drawImage(art.enemy,...tiles[key],-w/2,-h/2,w,h)
  c.restore()
}

// Cache only the tiles used by the swordsman. Black stays transparent under
// screen blending. Keep ice violet and fire pink without changing player art.
const gateTiles=new WeakMap()
export function clearGateTiles(art){
  for(const sheet of [art.enemy,art.arcana.ice]){
    const cache=gateTiles.get(sheet)
    if(!cache)continue
    for(const image of Object.values(cache))releaseCanvas(image)
    gateTiles.delete(sheet)
  }
}
export function gateLight(c,art,key,x,y,w,h,alpha=1,a=0){
  if(alpha<=0||w<1||h<1)return
  const cold=iceTiles[key],sheet=cold?art.arcana.ice:art.enemy
  let cache=gateTiles.get(sheet)
  if(!cache)gateTiles.set(sheet,cache={})
  if(!cache[key]){
    const [sx,sy,sw,sh]=cold||tiles[key],ctx=buffer(sw,sh)
    ctx.drawImage(sheet,sx,sy,sw,sh,0,0,sw,sh)
    const pixels=ctx.getImageData(0,0,sw,sh),p=pixels.data
    for(let i=0;i<p.length;i+=4){
      const r=p[i],g=p[i+1],b=p[i+2]
      p[i]=cold?b*.56+g*.46:r*.55+g*.88
      p[i+1]=cold?r*.58+g*.2:b*.86
      p[i+2]=cold?b:r*.94-g*.36+b*.42
    }
    ctx.putImageData(pixels,0,0)
    cache[key]=ctx.canvas
  }
  c.save();c.translate(x,y);c.rotate(a)
  c.globalAlpha*=alpha;c.globalCompositeOperation='screen'
  c.drawImage(cache[key],-w/2,-h/2,w,h)
  c.restore()
}

export function gateWave(c,d,r,u){
  c.save();c.globalCompositeOperation='source-over'
  c.translate(d*Math.min(1,u*2),0)
  halo(c,0,0,r*1.5,gateWaveColor,.8)
  c.scale(r/52,r/52)
  const arc='M-32 -54Q19 -38 28 0Q19 38 -32 54Q39 0 -32 -54Z'
  const edge=c.createLinearGradient(-26,0,28,0)
  edge.addColorStop(0,'#8a19da');edge.addColorStop(.65,gateWaveColor);edge.addColorStop(1,'#ffcfff')
  path(c,arc,edge,'#370533ce',4.5)
  path(c,arc,null,'#ffc5ff',1.5)
  path(c,'M-9 -42Q19 -26 23 0Q19 26 -9 42Q34 0 -9 -42Z','#fff2ff')
  c.restore()
}

export function spark(c,x,y,r,color){
  halo(c,x,y,r*2.8,color,.9)
  c.beginPath()
  c.moveTo(x-r,y);c.lineTo(x-r*.16,y-r*.14);c.lineTo(x,y-r*1.48)
  c.lineTo(x+r*.16,y-r*.14);c.lineTo(x+r,y);c.lineTo(x+r*.16,y+r*.14)
  c.lineTo(x,y+r*1.48);c.lineTo(x-r*.16,y+r*.14)
  c.fillStyle='#fffae1';c.fill()
}

const colors={ice:'#568dff',fire:'#ff3609',shadow:'#bd27ff',feather:'#ff8a11'}
const winds={frost:'#6fceff',tide:'#3affed',gate:gateWaveColor,cliff:'#ffcb47',tomb:'#f2c253',ember:'#ff5022'}
function rush(c,art,e,id,t){
  const r=e.size*.48,color=winds[id],boss=e.type===5
  c.save();c.rotate(e.charge.a)
  const length=Math.min(e.charge.speed*(boss?.18:.24),r*3.8)
  for(let i=-1;i<=1;i++){
    const y=r*i*.56,dy=y*.7+r*.17*sin(21*t+i*3)
    c.beginPath();c.moveTo(r*.37,y)
    c.quadraticCurveTo(-length*.37,dy,-length,y*1.16)
    c.quadraticCurveTo(-length*.32,dy-r*.17,r*.37,y-r*.21)
    c.fillStyle=color+'9e';c.fill()
    c.strokeStyle='#fff4c8b3';c.lineWidth=1.3;c.stroke()
  }
  if(id==='tide')light(c,art,'wave',-r*.7,0,r*2.4,r*1.7,.74,t*5)
  else if(id==='frost')ice(c,art.arcana,'star',-r,0,3.1*r,r,.9)
  else if(id==='gate')gateLight(c,art,'sword',-r,0,length+r,r*1.9,.84)
  else light(c,art,id==='ember'?'feather':'sword',-r,0,length+r,r*1.9,.84)
  c.restore()
}

// Use the same clock as the actual release pose. No light survives a
// cancelled attack, and pausing or redrawing cannot advance the wind-up.
export function enemyCast(c,art,w,e,x,y,t){
  if(e.frozen>0||e.stun>0)return
  const boss=e.type===5,id=e.demon?'mirror':w.region.id
  if(e.charge){
    c.save();c.translate(x,y);rush(c,art,e,id,t);c.restore()
    return
  }
  if(e.type!==2&&e.type<4)return
  if(e.type===4&&id==='storm')return
  const after=t-(e.motion.releaseAt??-10)
  const lead=(boss?.57:.39)*(e.warningScale??1)
  const pending=e.timer<lead
  if(boss&&w.difficulty.hideBossWarnings&&(pending||after<0))return
  if(!pending&&after>.39)return
  const wind=pending?ease(1-e.timer/lead):1
  const release=pending?0:ease(after/.38)
  const size=e.size*(.84+.44*wind+.66*release)
  const shadow=e.type===2&&id!=='frost'&&id!=='ember'
  const color=shadow||e.demon?colors.shadow:id==='gate'?gateWaveColor:w.region.aura
  const turn=t*.87+e.seed+release*.51
  c.save();c.translate(x,y)
  c.globalAlpha=wind*(1-release)
  halo(c,0,0,size*.76,color,.72)
  if(id==='frost')ice(c,art.arcana,'sigil',0,0,size,size,.96,-turn)
  else if(id==='prison'&&boss)light(c,art,'chain',0,0,size,size,.89,turn)
  else if(id==='tide'&&boss)light(c,art,'wave',0,0,size,size,.82,turn*2)
  else if(id==='storm'&&boss)discharge(c,size*.61,Math.floor(t*14),.95,'#c774ff')
  else if(id==='mirror'||shadow){
    light(c,art,'eye',0,-size*.37,size*.68,size*.5,.97)
  }else if(id==='gate')gateLight(c,art,'seal',0,0,size,size,.81,turn)
  else if(id==='cliff'||id==='tomb')gold(c,art.martial,'charm',0,0,size,size,.81,turn)
  else light(c,art,'seal',0,0,size,size,.9,turn)
  c.globalCompositeOperation='lighter'
  const n=boss?18:7
  for(let i=0;i<n;i++){
    const p=(i*.618+t*1.7)%1,a=i*2.4+turn+p*.43
    const d=size*(.75-p*.39)
    c.globalAlpha=wind*(1-release)*sin(p*PI)
    spark(c,cos(a)*d,sin(a)*d,(boss?5:3)+2*sin(i*3),color)
  }
  c.restore()
}

// All enemy projectiles travel straight. Anchor the bright head exactly on
// the simulated centre and shorten its wake when it enters a slowing field.
export function enemyShot(c,art,s,x,y,t){
  const kind=s.element,gate=s.source.skin===50,boss=s.source.type===5
  const color=gate?gateWaveColor:colors[kind]
  const phase=t*16+s.a*7,r=boss?13:11
  const length=Math.min(s.age,.37)*s.speed*(s.slowed?.5:1)
  c.save();c.translate(x,y);c.rotate(s.a)
  halo(c,0,0,3*r,'#100322',.96)
  if(s.slowed){
    circle(c,0,0,19,'#a3eaff',2)
    circle(c,0,0,23,'#51baff',1.5)
  }
  if(length>1){
    const tail=c.createLinearGradient(-length,0,0,0)
    tail.addColorStop(0,color+'00');tail.addColorStop(.74,color+'b9');tail.addColorStop(1,gate?'#ffc5ff':'#fff1c9')
    for(const side of [-1,1]){
      const y=side*9*sin(phase*.6+side)
      c.beginPath();c.moveTo(0,side*r*.73)
      c.bezierCurveTo(-length*.39,y,-length*.71,-y,-length,side*5)
      c.quadraticCurveTo(-length*.46,y*.53,0,0)
      c.fillStyle=tail;c.fill()
    }
  }
  // A dark lip keeps the small hit area visible over bright player spells.
  if(gate){
    circle(c,0,0,r+2,'#210423')
    circle(c,0,0,r,gateWaveColor,2.6)
  }else if(kind==='ice'||kind==='feather'){
    c.beginPath();c.moveTo(-18,0);c.lineTo(-4,-10);c.lineTo(18,0);c.lineTo(-4,10);c.closePath()
    c.fillStyle='#260419';c.fill();c.strokeStyle='#ff454f';c.lineWidth=1.9;c.stroke()
  }else{
    circle(c,0,0,r,'#260419')
    circle(c,0,0,r,'#ff4a45',1.8)
  }
  halo(c,0,0,2.6*r,color,.88)
  if(gate){
    gateLight(c,art,'dragon',-11,0,55,37+3*sin(phase),1,sin(phase)*.08)
    circle(c,0,0,r+2,'#230532d9',2.5)
    circle(c,0,0,r+1,'#ff8de5',1.5)
  }else if(kind==='ice'){
    ice(c,art.arcana,'star',-26,0,55,24,.82)
    ice(c,art.arcana,'icicle',-3,0,25,48,1,-PI/2)
  }else if(kind==='shadow'){
    if(s.source.skin===45)discharge(c,23,Math.floor(t*15+s.a),1,'#c67aff')
    else light(c,art,'eye',0,-1,3.1*r,2.9*r,1,-s.a+.18*sin(phase*.46))
  }else if(kind==='feather'){
    light(c,art,'feather',-12,0,62,31+4*sin(phase))
  }else if(boss){
    light(c,art,'dragon',-11,0,55,37+3*sin(phase),1,sin(phase)*.08)
  }else light(c,art,'fire',-12,0,32,50,1,-PI/2)
  c.globalCompositeOperation='lighter'
  for(let i=0;i<3;i++){
    const p=(t*2.76+i*.34)%1
    c.fillStyle=i?color:'#fff9c8'
    c.fillRect(-length*p,11*sin(phase*.41+5*i),4*(1-p),2)
  }
  if(kind!=='shadow')spark(c,10,0,3.2+sin(phase),color)
  c.restore()
}

export function enemyHit(c,art,f){
  const u=clamp(f.age/f.life,0,1),r=f.r*(.48+.58*ease(u*3)),d=r*2
  c.save();c.translate(f.x,f.y);c.globalAlpha=1-ease(u)
  if(f.melee){
    c.rotate(f.a+.92)
    for(let j=-1;j<=1;j++){
      c.save();c.translate((u-.32)*r,13*j);c.rotate(.11*j)
      c.beginPath();c.moveTo(-r,13);c.quadraticCurveTo(0,-25,r,2)
      c.quadraticCurveTo(-r*.02,-9,-r,13)
      c.fillStyle='#ff4435';c.fill()
      c.lineWidth=1.7;c.strokeStyle='#ffe5ac';c.stroke()
      c.restore()
    }
  }else if(f.skin===50){
    halo(c,0,0,d,gateWaveColor)
    light(c,art,'glass',0,0,d,d,1,f.a)
  }else if(f.element==='ice')ice(c,art.arcana,'burst',0,0,d,d,1,.6*u)
  else if(f.element==='shadow')light(c,art,'glass',0,0,d,d,1,-.6*u)
  else gold(c,art.martial,'hit',0,0,d,d,1,f.a)
  c.restore()
}
