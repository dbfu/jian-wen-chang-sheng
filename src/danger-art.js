import {circle,halo,path} from './brush.js'
import {TAU,clamp} from './geometry.js'
import {ease} from './motion.js'
import {gapHalfAngle,gapCore,blastRadius,gateWaveColor} from './regions.js'
import {gateFloorWarning} from './difficulty.js'
import {light,gateLight,spark} from './enemy-art.js'
import {light as ice} from './arcana-art.js'
import {light as gold} from './martial-art.js'
import {discharge,thunder,eruption} from './ink-art.js'
import {lightningWeb} from './tribulation-art.js'

const {cos,sin,PI}=Math
const ivory='#fff2c6'
const colors={frost:'#62cfff',gateIce:'#ba53ff',storm:'#c17aff',tide:'#31ecd9',mirror:'#ed54ff',
  prison:'#ff6338',cliff:'#ffe77e',tomb:'#ffcb54',gate:gateWaveColor,ember:'#ff5a10',altar:'#ff4822'}

function theme(region,m){
  if(m.echo||m.source?.demon)return 'mirror'
  if(region==='gate'&&!m.blade&&!m.returning&&(m.kind==='cross'||m.kind==='fissure'||m.ice))return 'gateIce'
  return region
}

function stroke(c,path,color,width){
  c.lineWidth=width;c.strokeStyle=color;c.stroke(path)
}
function arc(c,r,a,b,color,width){
  c.beginPath();c.arc(0,0,r,a,b)
  c.lineWidth=width;c.strokeStyle=color;c.stroke()
}
function axes(c,m,draw){
  c.save();c.rotate(m.a)
  draw()
  if(m.kind==='cross'){
    c.rotate(PI/2)
    draw()
  }
  c.restore()
}

// Ground, foreground and impact all use the same locked contour. Marks
// expire after the impact, so the cache must not keep them alive.
const contours=new WeakMap()
export function dangerPath(m){
  if(contours.has(m))return contours.get(m)
  const shape=new Path2D(),r=m.r,l=m.length
  if(m.kind==='gap'){
    const a=m.a+gapHalfAngle,b=m.a+TAU-gapHalfAngle
    shape.arc(0,0,r,a,b);shape.arc(0,0,gapCore,b,a+TAU);shape.closePath()
  }else if(m.kind==='ring'&&m.opening!==undefined){
    const a=m.opening+gapHalfAngle,b=m.opening+TAU-gapHalfAngle
    shape.arc(0,0,r+m.width,a,b);shape.arc(0,0,r-m.width,b,a,true);shape.closePath()
  }else if(m.kind==='ring'){
    shape.arc(0,0,r+m.width,0,TAU)
    shape.moveTo(r-m.width,0);shape.arc(0,0,r-m.width,0,TAU,true)
  }else if(m.kind==='cross'){
    for(let j=0;j<4;j++){
      const a=m.a+j*PI/2,x=cos(a),y=sin(a)
      shape.lineTo(l*x+r*y,l*y-r*x);shape.lineTo(l*x-r*y,l*y+r*x)
      shape.lineTo(r*x-r*y,r*y+r*x)
    }
    shape.closePath()
  }else if(l){
    const x=cos(m.a),y=sin(m.a)
    shape.moveTo(-l*x+r*y,-l*y-r*x);shape.lineTo(l*x+r*y,l*y-r*x)
    shape.lineTo(l*x-r*y,l*y+r*x);shape.lineTo(-l*x-r*y,-l*y+r*x);shape.closePath()
  }else shape.arc(0,0,blastRadius(m),0,TAU)
  contours.set(m,shape)
  return shape
}

// Dashes preview the next hit. Only the solid red contour can deal damage.
export function stormPreview(c,m,t){
  if(!m||m.refuge)return
  c.save()
  c.translate(m.x,m.y)
  c.lineJoin='round';c.setLineDash([10,8]);c.lineDashOffset=-t*48
  for(const zone of m.extra?[m,m.extra]:[m]){
    const line=dangerPath(zone)
    stroke(c,line,'#160527a6',5)
    stroke(c,line,'#edceffec',2.3)
  }
  if(m.kind==='gap'){
    c.rotate(m.a)
    spark(c,138,0,13,'#d9adff')
  }
  c.restore()
}

function laneCharge(c,art,m,id,t,p){
  const r=m.r,l=m.length,color=colors[id]
  const rush=m.kind==='swoop'||m.returning||m.cover
  if(id==='storm'&&m.shape){
    // Keep the ground visible through the thunder lanes. The two fronts
    // converge on the crack at impact, the red boundary stays fixed.
    const glow=c.createLinearGradient(0,-r,0,r)
    glow.addColorStop(0,'#ff426472');glow.addColorStop(.23,'#bc346216')
    glow.addColorStop(.5,'#fb68f835');glow.addColorStop(.77,'#bc346216');glow.addColorStop(1,'#ff426472')
    c.fillStyle=glow;c.fillRect(-l,-r,2*l,2*r)
    c.fillStyle='#ffbd9e90'
    for(const sign of [-1,1])c.fillRect(-l,sign*r*(1-p)-1,2*l,2)
    lightningLane(c,l,r,t,.37+.53*p)
    return
  }
  const g=c.createLinearGradient(0,-r,0,r)
  g.addColorStop(0,'#ff240aba');g.addColorStop(.18,'#cb082124')
  g.addColorStop(.5,'#ff615274');g.addColorStop(.82,'#cb082124');g.addColorStop(1,'#ff240aba')
  c.fillStyle=g;c.fillRect(-l,-r,l*2,r*2)
  const d=r*(1-p)
  for(const sign of [-1,1]){
    c.fillStyle='#ff3f2e52'
    c.fillRect(-l,sign*d,l*2,sign*r*p)
    c.fillStyle='#fff1ac8a';c.fillRect(-l,sign*d-1,l*2,2)
  }
  // Directional attacks stream toward the end point. Stationary fissures
  // gather at fixed points along the fault, where the crystals will rise.
  if(id==='tide'){
    for(let x=-l+(t*222)%95;x<l;x+=95)ice(c,art.arcana,'star',x,0,99,r*.82,.86)
  }else if(id==='frost'&&m.phantom){
    for(const sign of [-1,1])for(let j=0;j<3;j++){
      const x=sign*l*(1-(p*1.5+j/3)%1)
      ice(c,art.arcana,'star',x,0,99,r*.94,.64+.3*p,sign<0?0:PI)
    }
  }else if(id==='mirror'){
    light(c,art,'eye',0,0,2*r,1.6*r,.94,-m.a)
  }else if(rush||id==='cliff'||id==='ember'){
    const step=m.cover?144:88,shift=(t*182+p*p*94)%step
    const draw=id==='gate'?gateLight:light
    for(let x=-l+shift;x<l;x+=step){
      const key=id==='cliff'||id==='ember'?'feather':'sword'
      draw(c,art,key,x,0,step*.85,r*.72,.64+.33*p)
    }
  }else if(id==='storm'){
    lightningLane(c,l,r,t,.4+.5*p)
  }else if(id==='prison'){
    chain(c,l,7,t,.56+.38*p)
  }else{
    const marks=new Path2D()
    for(let x=-l+32;x<l;x+=64){
      const h=6+7*p+3*sin(x+t*6)
      marks.moveTo(x-h*1.6,0);marks.lineTo(x,-h);marks.lineTo(x+h*1.6,0)
      marks.lineTo(x,h);marks.closePath()
      spark(c,x,0,h*.61,color)
    }
    stroke(c,marks,'#c8f6ffb0',1.4)
  }
}

function ringCharge(c,art,m,id,t,p){
  const {r,width}=m,d=width*(1-p)
  const color=colors[id],a=t*.67+p*p
  const draw=id==='gate'?gateLight:light
  for(const sign of [-1,1]){
    circle(c,0,0,r+sign*(width+d)/2,m.shape?'#f353632b':'#ff45165e',Math.max(.01,width*p))
    circle(c,0,0,r+sign*d,'#ffd490a1',1.5)
  }
  if(id==='prison')light(c,art,'chain',0,0,r*2.42,r*2.42,.48+.4*p,a)
  if(id==='storm'&&m.width>70)lightningWeb(c,r-width,t,p,r+width)
  const n=clamp(Math.round(r/21),6,34)
  for(let i=0;i<n;i++){
    const b=a+TAU*i/n
    if(id==='frost')ice(c,art.arcana,'icicle',cos(b)*r,sin(b)*r,width*.65,width*1.7,.65+.35*p,b+PI/2)
    else if(id==='storm'||id==='mirror')arc(c,r,b-.17,b+.09,color,3)
    else if(id!=='prison'){
      const h=width*(.91+.44*sin(b*6-t*6)+.6*p)
      draw(c,art,'feather',cos(b)*r,sin(b)*r,102,h,.54+p*.43,b+PI/2)
    }
    spark(c,r*cos(b),r*sin(b),4+3*p,color)
  }
}

// Both passes are clipped to the actual ice prison, leaving the exit clear.
function frostGap(c,art,m,p,impact){
  const r=m.r
  ice(c,art.arcana,'sigil',0,0,2*r,2*r,impact?.84:.34+.46*p,m.a)
  const radius=r*(impact?.75:.94-.25*p)
  for(let i=0;i<18;i++){
    const a=m.a+gapHalfAngle+(TAU-gapHalfAngle*2)*(i+.5)/18
    const x=cos(a)*radius,y=sin(a)*radius
    if(impact)ice(c,art.arcana,'peaks',x,y,93,84+85*p,.93,a+PI/2)
    else ice(c,art.arcana,'icicle',x,y,25,48+65*p,.92,a+PI/2)
  }
  if(impact)ice(c,art.arcana,'burst',0,0,2*r*p,2*r*p,.9)
}

function stormGap(c,m,t,p){
  const r=m.r
  halo(c,0,0,r,'#771bb5',.72)
  lightningWeb(c,8,t,p,r)
  for(let i=0;i<3;i++){
    const u=(p+i/3)%1
    circle(c,0,0,r*(1-u),'#efc9ffa6',2)
  }
  discharge(c,80,Math.floor(t*10),.9)
}

function whirl(c,art,m,t,p,impact){
  const r=m.r,turn=t*(impact?3:1)+p*p,d=r*(impact?2.29-p*.31:2.02)
  light(c,art,'wave',0,0,d,d,impact?1:.32+.44*p,turn)
  light(c,art,'wave',0,0,d*.59,d*.59,impact?.8:.18+.35*p,-1.62*turn)
  for(let i=0;i<19;i++){
    const q=(t*1.14+i*.618)%1,a=i*2.4+turn+q*q*1.8,dist=r*(1-q*.91)
    arc(c,dist,a-.29*q,a,'#bafffff1',1.8)
    spark(c,dist*cos(a),dist*sin(a),4*sin(PI*q),'#59e4ff')
  }
}

function circleCharge(c,art,m,id,t,p){
  const r=blastRadius(m),color=colors[id],a=t*.77+1.13*p*p
  const echo=id==='mirror'
  const meter=r*(1-.88*p)
  circle(c,0,0,meter,m.shape?'#ff461a30':'#ff461a56')
  if(echo)light(c,art,'eye',0,-2,r*1.57,r*(.75+.6*p),.95)
  else if(id==='frost')ice(c,art.arcana,'fracture',0,0,r*2,r*2,.88)
  else if(id==='storm')discharge(c,r*.81,Math.floor(t*12),.36+.4*p)
  else if(id==='gate')gateLight(c,art,'seal',0,0,r*2.09,r*2.09,.98,a)
  else light(c,art,'seal',0,0,r*2.09,r*2.09,.98,a)
  circle(c,0,0,meter,'#ffe4af',2.1)
  for(let i=0;i<6;i++){
    const b=i*TAU/6-a,d=meter+(r-meter)*.28
    spark(c,d*cos(b),d*sin(b),4+2*p,color)
  }
}

// Only designated attacks reveal their locked contour on extreme.
export function warningProgress(m,region){
  if(!m.hideWarning)return clamp(1-m.delay/m.duration,0,1)
  const gate=region==='gate'&&!m.returning&&
    (m.kind==='blast'||m.kind==='cross'||m.kind==='ring'||m.kind==='fissure')
  const duration=m.warningTime??(gate?gateFloorWarning:0)
  if(!duration||m.delay>duration+1e-7||m.delay<=0)return null
  return clamp(1-m.delay/duration,0,1)
}

// Keep the seal and the moving glints inside the fixed hit area.
function gateFloor(c,art,m,shape,color,p){
  c.clip(shape)
  if(m.length){
    c.fillStyle='#40155751';c.fill(shape)
    axes(c,m,()=>{
      const l=m.length,r=m.r
      for(let x=-l;x<=l;x+=146)gateLight(c,art,'fracture',x,0,185,r*2.7,.36+.23*p)
      for(const side of [-1,1]){
        const y=side*r*(1-p)
        c.fillStyle='#de9bffa8';c.fillRect(-l,y-1,2*l,2)
      }
    })
    return
  }
  const ring=m.kind==='ring',outer=ring?m.r+m.width:blastRadius(m),inner=ring?m.r-m.width:0
  const wash=c.createRadialGradient(0,0,inner,0,0,outer)
  wash.addColorStop(0,ring?'#ff3994a8':'#8e104d56')
  if(ring)wash.addColorStop(.26,'#69143766')
  wash.addColorStop(.68,'#560e414d')
  wash.addColorStop(1,'#fc2588a8')
  c.fillStyle=wash;c.fill(shape)
  const size=outer*2.04
  gateLight(c,art,'seal',0,0,size,size,.78+.22*p,-.24+.34*p)
  const radius=outer-(ring?m.width:outer*.93)*p
  circle(c,0,0,radius,'#ff94cb99',1.3)
  for(let j=0;j<6;j++){
    const a=j*TAU/6-.7*p
    arc(c,radius,a-.38,a,'#ffcdde',1.55)
    spark(c,radius*cos(a),radius*sin(a),4+3*p,color)
  }
}

// Tint and ornament live on the ground. Only the contour and countdown
// pass over characters, so overlapping attacks keep the player readable.
export function dangerGround(c,art,m,region,t){
  // Each return now has its own beat, including while the caster holds still.
  const p=warningProgress(m,region)
  if(p===null)return
  const shape=dangerPath(m),id=theme(region,m)
  c.save();c.translate(m.x,m.y)
  if(m.hideWarning&&region==='gate'&&m.kind!=='gap'){
    gateFloor(c,art,m,shape,colors[id],p)
    c.restore()
    return
  }
  c.fillStyle=m.shape?'#b80f394a':id==='mirror'?'#9a064f75':'#99032174';c.fill(shape)
  c.clip(shape)
  if(m.length)axes(c,m,()=>laneCharge(c,art,m,id,t,p))
  else if(m.kind==='ring')ringCharge(c,art,m,id,t,p)
  else if(m.kind==='gap'&&id==='storm')stormGap(c,m,t,p)
  else if(m.kind==='gap'&&id==='gate')gateGap(c,art,m,p)
  else if(m.kind==='gap'&&id==='frost')frostGap(c,art,m,p,false)
  else if(m.kind==='gap')whirl(c,art,m,t,p,false)
  else circleCharge(c,art,m,id,t,p)
  c.restore()
}

function gateGap(c,art,m,p){
  const r=m.r
  gateLight(c,art,'seal',0,0,2*r,2*r,.44+.45*p,m.a)
  for(let i=0;i<20;i++){
    const a=m.a+gapHalfAngle+(TAU-2*gapHalfAngle)*(i+.5)/20
    const d=r*(.91-.51*p)
    gateLight(c,art,i%2?'peaks':'fire',d*cos(a),d*sin(a),97,210,.93,a+PI/2)
  }
}

function butterflyExit(c,p,t){
  c.save();c.translate(p.x,p.y)
  halo(c,0,0,64,'#00ffc4',.78)
  circle(c,0,0,29,'#003839ca')
  circle(c,0,0,29,'#9effe9',2)
  c.scale(.82+.17*cos(14*t),1)
  for(const side of [-1,1]){
    c.save();c.scale(side,1)
    path(c,'M1 2Q6 -16 26 -18Q24 -1 12 2Q22 9 13 18Q2 14 1 2Z','#45ffd7','#edfff9',1.6)
    path(c,'M1 1Q7 -4 19 -12L10 -2ZM3 5L13 12L8 5Z','#136297')
    c.restore()
  }
  c.restore()
}

export function dangerEdge(c,art,m,region,t){
  const p=warningProgress(m,region)
  if(p===null)return
  if(m.guide)butterflyExit(c,m.guide,t)
  const shape=dangerPath(m),id=theme(region,m),color=colors[id]
  const near=ease(1-m.delay/.36)
  c.save();c.translate(m.x,m.y)
  c.lineJoin='round'
  if(m.hideWarning&&region==='gate'&&m.kind!=='gap'){
    stroke(c,shape,'#23062087',3.8)
    stroke(c,shape,color+'47',8)
    stroke(c,shape,m.length?'#e3baff':'#ffaad0',1.4+.6*p)
    if(m.replay!==undefined)stroke(c,shape,'#ff3434',3.5)
    c.restore()
    return
  }
  if(!m.shape){
    c.globalAlpha=.08+.16*near;c.fillStyle='#ff1313';c.fill(shape);c.globalAlpha=1
  }
  stroke(c,shape,'#490114c4',5.7)
  stroke(c,shape,m.shape?'#ff344d':'#ff332a',4)
  if(m.returning){c.setLineDash([17,10]);c.lineDashOffset=-t*42}
  stroke(c,shape,near>.63?ivory:'#ffb38d',1.6+near)
  c.setLineDash([])
  if(m.length){
    axes(c,m,()=>{
      for(const sign of [-1,1]){
        const y=m.r*sign,l=m.length
        c.fillStyle=near>.6?ivory:color
        c.fillRect(-l,y-1,l*2*p,2)
        spark(c,l*(2*p-1),y,8+near*6,color)
      }
    })
  }else{
    const gap=m.kind==='gap',r=gap?m.r:m.kind==='ring'?m.r+m.width:blastRadius(m)
    const cut=m.opening!==undefined
    const a=gap?m.a+gapHalfAngle:cut?m.opening+gapHalfAngle:-PI/2,b=a+p*(gap||cut?TAU-gapHalfAngle*2:TAU)
    arc(c,r,a,b,ivory,3.2)
    spark(c,r*cos(b),r*sin(b),10+near*5,color)
    if(gap||cut){
      c.rotate(cut?m.opening:m.a)
      const from=cut?m.r-m.width:gapCore
      for(const s of [-1,1]){
        c.save();c.rotate(s*gapHalfAngle)
        c.fillStyle='#acfff2';c.fillRect(from, -1.6,r-from,3.2)
        spark(c,r,0,11,'#57edff');c.restore()
      }
      for(let j=0;j<3;j++){
        const x=from+(r-from)*(.21+.21*j+(t*1.6%1)*.17)
        c.beginPath();c.moveTo(x-8,-9);c.lineTo(x+2,0);c.lineTo(x-8,9)
        c.lineWidth=3;c.strokeStyle='#b0fff5';c.stroke()
      }
    }else if(!m.width&&!m.smash&&id!=='mirror'&&id!=='storm'&&id!=='frost'&&near>0){
      const y=-354*(1-near*near)
      const draw=id==='gate'?gateLight:light
      draw(c,art,'fire',0,y-r*.56,r*.96,r*1.45,near)
      spark(c,0,y,r*.26*near,id==='gate'?color:'#ff8323')
    }
  }
  c.restore()
}

function lightningLane(c,l,r,t,alpha){
  const main=new Path2D(),forks=new Path2D(),k=Math.floor(t*14)
  main.moveTo(-l,0)
  for(let i=1,x=-l+10;x<l;x+=11,i++){
    const y=r*(.21*sin(i*.38+k)+.27*sin(i*i*4.71+k*1.8)+.13*cos(x+k))
    main.lineTo(x,y)
    if(i%4===0){
      const sign=sin(i*4.9+k)>0?1:-1
      forks.moveTo(x,y)
      forks.lineTo(x+8,y+r*.21*sign);forks.lineTo(x-5,y+r*.34*sign)
      forks.lineTo(x+27*sin(i+k),sign*r*.94)
    }
  }
  main.lineTo(l,0)
  c.save();c.globalAlpha*=alpha;c.lineJoin='round';c.globalCompositeOperation='screen'
  stroke(c,forks,'#c976ff88',6);stroke(c,forks,'#ffdfff',1.38)
  stroke(c,main,'#7e26ff65',31);stroke(c,main,'#cd65ffb3',12)
  stroke(c,main,'#ffebff',3.7);c.restore()
}

function chain(c,l,w,t,alpha){
  c.save();c.globalAlpha*=alpha
  const flat=new Path2D(),upright=new Path2D()
  for(let j=0,x=-l+w;x<l;x+=w*2.21,j++){
    const h=w*(j%2?.86:.18+.14*sin(t*12+x)**2)
    const link=j%2?upright:flat
    const d=w*1.63-h
    link.moveTo(x+d,-h);link.arc(x+d,0,h,-PI/2,PI/2)
    link.arc(x-d,0,h,PI/2,PI*1.5);link.closePath()
  }
  const metal=c.createLinearGradient(0,-w,0,w)
  for(const [u,color] of [[0,ivory],[.16,'#ffb317'],[.38,'#af3105'],[.52,'#ffe486'],[.76,'#bd3002'],[1,'#ffba32']]){
    metal.addColorStop(u,color)
  }
  for(const p of [upright,flat]){
    stroke(c,p,'#510305',w*.79);stroke(c,p,metal,w*.57);stroke(c,p,'#ffeda3ad',w*.12)
  }
  c.restore()
}

function iceFault(c,art,m,id,u,spread){
  const {length:l,r}=m
  const draw=id==='gateIce'?gateLight:ice,sheet=id==='gateIce'?art:art.arcana
  for(let x=-l+44;x<l;x+=113)draw(c,sheet,'fracture',x,0,158,r*2.6,.61)
  for(let i=0,x=-l+26;x<l;x+=61,i++){
    const rise=ease((u+.05-.12*Math.abs(x/l))/.21)
    const h=r*(1.29+1.46*sin(i*19.7)**2)*rise
    const a=.32*sin(i*5)+.21*(1-spread)
    draw(c,sheet,'peaks',x,r*.58-h*.43,h*1.09,h,1,a)
    if(i%3===1)draw(c,sheet,'burst',x,0,r*2.7,r*2.7,.68*rise,i+u)
    spark(c,x,r*.47,6*rise,colors[id])
  }
}

function swordTide(c,art,m,id,u){
  const {length:l,r}=m
  const draw=id==='gate'?gateLight:light
  const layers=m.cover?5:3
  for(let i=0;i<layers;i++){
    const y=r*.72*(2*i/(layers-1)-1),spacing=m.cover?260:218
    const move=(i*127+u*810)%spacing
    for(let x=-l+move;x<l;x+=spacing){
      const h=57+21*sin(x*.02+i)
      if(id==='tide')ice(c,art.arcana,'star',x,y,spacing*1.06,h,.9)
      else draw(c,art,id==='cliff'||id==='ember'?'feather':'sword',x,y,spacing*1.06,h)
    }
  }
  if(id==='tomb'&&m.cover)return
  const x=l*(2*ease(u/.68)-1)
  if(id==='tide')light(c,art,'wave',x,0,3*r,3*r,.98,6*u)
  else if(id==='ember')light(c,art,'fire',x-r,0,3*r,5*r,1,-PI/2)
  else if(id==='gate')gateLight(c,art,'sword',x-r,0,r*6,r*2)
  spark(c,x,0,36,colors[id])
}

function laneImpact(c,art,m,id,u,spread){
  const {r,length:l}=m,color=colors[id]
  const g=c.createLinearGradient(0,-r,0,r)
  g.addColorStop(0,color+'00');g.addColorStop(.5,color+'e6');g.addColorStop(1,color+'00')
  c.fillStyle=g;c.fillRect(-l,-r,2*l,2*r)
  if(id!=='storm'&&id!=='prison'){c.fillStyle='#fffbe6b5';c.fillRect(-l,-1.7,2*l,3.4)}
  if(id==='frost'||id==='gateIce')iceFault(c,art,m,id,u,spread)
  else if(id==='storm')lightningLane(c,l,r,u,1)
  else if(id==='prison'){
    chain(c,l,r*.38,u,1)
    for(let x=-l+40;x<l;x+=96){
      const a=x*.71
      light(c,art,'fire',x,-r*.32,1.4*r,2.58*r,.88,a+.45*u)
    }
  }else if(id==='mirror'){
    for(let x=-l+38;x<l;x+=104)light(c,art,'glass',x,0,127,129,.98,u+x)
  }else swordTide(c,art,m,id,u)
  // A short outward spray breaks up the straight edges of the initial cut.
  for(let j=0,x=-l+17;x<l;x+=23,j++){
    const y=(j%2?1:-1)*r*(.39+sin(j*45)**2)*spread
    spark(c,x+spread*27,y,3+3*sin(j*8)**2,color)
  }
}

function ringImpact(c,art,m,id,u,spread){
  const {r,width}=m,color=colors[id]
  const draw=id==='gate'?gateLight:light
  circle(c,0,0,r,color+'69',width*2)
  for(const s of [-1,1])circle(c,0,0,r+s*width*spread,ivory,2.7)
  if(id==='frost'||id==='cliff')c.clip(dangerPath(m))
  else if(id==='prison')light(c,art,'chain',0,0,r*2.42,r*2.42,1,u*.8)
  else if(id==='gate')gateLight(c,art,'seal',0,0,r*2.46,r*2.46,.93,-u)
  else if(id!=='storm'&&id!=='mirror')gold(c,art.martial,'flame',0,0,r*2.46,r*2.46,.93,-u)
  if(id==='storm'&&width>70){
    c.clip(dangerPath(m))
    lightningWeb(c,r-width,u,1,r+width)
    return
  }
  const n=clamp(Math.ceil(r/10),12,40)
  for(let j=0;j<n;j++){
    const a=j*TAU/n+u*.58,x=cos(a)*r,y=sin(a)*r
    const h=width*(1.64+1.6*cos(14*j+u*6)**2)*(.53+.61*spread)
    if(id==='storm'){
      if(j%3===0){
        c.save();c.translate(x,y);discharge(c,1.17*width,j+Math.floor(u*9),.94);c.restore()
      }
      arc(c,r,a-TAU/n,a,'#c675ff',7)
      arc(c,r,a-TAU/n,a,ivory,2)
    }else if(id==='cliff')light(c,art,'feather',x,y,width*2,h,.98,a+PI/2)
    else if(id==='frost')ice(c,art.arcana,'peaks',x,y,width*1.65,h,.96,a+PI/2)
    else if(id==='mirror')light(c,art,'glass',x,y,width*3,h,.93,a)
    else if(id!=='prison'||j%2)draw(c,art,'fire',x,y-h*.19,1.88*width,h,.95,.29*sin(j*5-u*7))
    spark(c,x,y-.57*h*spread,4+sin(j*29)*2,color)
    spark(c,x,y,10,color)
  }
}

function detonate(c,art,m,id,u,spread){
  const r=blastRadius(m),d=r*2*spread,color=colors[id]
  halo(c,0,0,r*1.6,color,.68)
  circle(c,0,0,r*spread,'#fff2c4bd',3)
  if(id==='mirror'){
    light(c,art,'glass',0,0,d*1.41,d*1.41,1,u*.31)
    light(c,art,'eye',0,-u*74,r*1.44,r*1.18,1-u)
  }else if(id==='frost'){
    ice(c,art.arcana,'burst',0,0,d*1.42,d*1.42,.92)
    ice(c,art.arcana,'peaks',0,-r*.38,d,d,.97)
  }else if(m.smash){
    gold(c,art.martial,'fault',0,0,d*1.26,d*1.26,.96,.17)
    eruption(c,art.arcana,m,u)
  }else{
    const h=r*(1.45+1.37*spread-u*.66)
    if(id==='gate'){
      light(c,art,'glass',0,0,d*1.16,d*1.16,.81)
      gateLight(c,art,'seal',0,0,d*1.11,d*1.11,.9,u*1.5)
      gateLight(c,art,'fire',0,-h*.36,r*2.1,h,.98)
    }else{
      gold(c,art.martial,'fault',0,0,d*1.16,d*1.16,.81)
      gold(c,art.martial,'flame',0,0,d*1.11,d*.9,.9,u*1.5)
      light(c,art,'fire',0,-h*.36,r*2.1,h,.98)
    }
    for(let j=0;j<12;j++){
      const a=j*TAU/12,d=r*spread
      spark(c,d*cos(a),d*sin(a)-u*(j%4)*24,5+3*sin(j),color)
    }
  }
  spark(c,0,0,r*.44*(1-u),color)
}

export function enemyImpact(c,art,f){
  const m=f.mark,id=theme(f.region,m),u=f.age/f.life
  const spread=1-(1-u)**5
  c.save();c.translate(f.x,f.y)
  c.globalAlpha=1-ease((u-.31)/.69)
  if(m.kind==='gap'){
    c.clip(dangerPath(m))
    halo(c,0,0,m.r,'#011629')
    if(id==='storm')stormGap(c,m,f.age,1)
    else if(id==='gate')gateGap(c,art,m,1-spread)
    else if(id==='frost')frostGap(c,art,m,spread,true)
    else whirl(c,art,m,f.age,u,true)
    circle(c,0,0,m.r*(1-spread),'#eaffff',3)
  }else if(m.kind==='ring'){
    if(m.opening!==undefined)c.clip(dangerPath(m))
    ringImpact(c,art,m,id,u,spread)
  }
  else if(m.length)axes(c,m,()=>laneImpact(c,art,m,id,u,spread))
  else if(id!=='storm')detonate(c,art,m,id,u,spread)
  if(id==='prison'&&m.kind==='cross'){
    halo(c,0,0,92,'#5b0300',.97)
    light(c,art,'chain',0,0,160,160,1,1.4*u)
    spark(c,0,0,29*(1-u),'#ff8c13')
  }
  if(id==='storm'&&m.kind!=='ring'&&!f.trial)thunder(c,art.arcana,f,u)
  c.restore()
}
