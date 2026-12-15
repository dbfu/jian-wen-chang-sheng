import {demonForm,bloodAura,bloodEffect,bloodZone,bloodStatus} from './blood-art.js'
import {enemyCast,enemyShot,enemyHit,gateWave,clearGateTiles} from './enemy-art.js'
import {dangerGround,dangerEdge,enemyImpact,stormPreview,warningProgress} from './danger-art.js'
import {arcanaArt,avatarField,magicEffect,magicZone,magicShot,meteorGauge,frozenUnit} from './arcana-art.js'
import {chainLightning,gatheringStorm} from './ink-art.js'
import {prepareMartial,drawMartial,fistGauge,goldBody,stoneField} from './martial-art.js'
import {drawShield,shieldImpact,clearShield} from './shield-art.js'
import {elementalStatus,fireLotus,vortex,fieldCharge,moonBlade,thunderMark,electricRing,fireRoad,iceTurn} from './element-art.js'
import {pursuit,sealBurst,mirror,parryFlash,swordOrbit,flagsArt,bindingChain} from './formation-art.js'
import {buffer,halo,circle,path,clearHalos,releaseCanvas} from './brush.js'
import {recallBlade,drawLane,drawCharge,drawRecall,recallCaption} from './recall-art.js'
import {EchoArt,shadowBlade} from './echo-art.js'
import {drawWind,windCut,reverseWind} from './wind-art.js'
import {clamp,TAU,point,roll} from './realm.js'
import {sampleMotion,motionFor} from './motion.js'
import {buildRig} from './rigs.js'
import {Actors,releaseFlashes} from './actors.js'
import {regions} from './regions.js'
import {guardianTile,drawArrival} from './chapter-art.js'
import {landmarks,stoneImpact} from './landmark-art.js'
import {drawSweep} from './sweep.js'
import {trialArt} from './school-art.js'
import {sealGround,sealEdge,skyfall} from './tribulation-art.js'
import {gateGround,gateTitle,gateFall,gateRefuge} from './gate-art.js'
import {drawPromotion} from './breakthrough-art.js'

function weapon(color) {
  const c=buffer(380,100)
  c.translate(190,50)
  const g=c.createLinearGradient(0,-34,0,34)
  g.addColorStop(0,color+'00');g.addColorStop(.5,color+'be');g.addColorStop(1,color+'00')
  c.fillStyle=g;c.fillRect(-124,-34,266,68)
  path(c,'M-83 -10 L110 -6 L157 0 L110 6 L-83 10 Z',color,'#ffffff',2)
  path(c,'M-78 -8 L151 0 L-78 0Z','#ffffff')
  path(c,'M-155 -4H-89V4H-155Z M-166 0L-154 -10L-138 0L-154 10Z M-61 -37Q-117 -16 -92 0 Q-117 16 -61 37 L-78 14 L-57 0 L-78 -14 Z','#efac4b','#ffefbb',2)
  path(c,'M-94 0L-83 -10L-67 0L-83 10Z','#fff9d9')
  return c.canvas
}
function sigil(color){
  const c=buffer(800)
  c.translate(400,400)
  c.strokeStyle=color;c.fillStyle=color
  for(const r of [251,258,277,337,348,357,362])circle(c,0,0,r,color,r===348?4:1.5)
  for(let j=0;j<120;j++){
    c.rotate(TAU/120)
    c.fillRect(-.86,260,1.72,j%5===0?15:7)
  }
  for(let j=0;j<8;j++){
    c.rotate(TAU/8)
    for(let k=0;k<3;k++){
      const y=286+16*k
      if(j & (1<<k)){c.fillRect(-38,y,32,9);c.fillRect(6,y,32,9)}
      else c.fillRect(-38,y,76,9)
    }
    path(c,'M0 398L-15 355L0 329L15 355Z',color)
    path(c,'M0 245L-164 -168L236 0L-162 168Z',null,color+'77',1.7)
    c.rotate(TAU/16)
    path(c,'M0 337L-14 307L0 277L14 307Z',null,color,3)
    c.rotate(-TAU/16)
  }
  return c.canvas
}
function sliceAtlas(sheet,idx){
  const c=buffer(512)
  c.drawImage(sheet,idx%3*512,Math.floor(idx/3)*512,512,512,0,0,512,512)
  // Use the inner range of the soft alpha matte, excluding the pale paper fringe.
  const p=c.getImageData(0,0,512,512),data=p.data
  for(let j=0;j<data.length;j+=4){
    const light=Math.min(data[j],data[j+1],data[j+2])
    if(idx===2 && light>201){data[j+3]=0;continue}
    const floor=light>212?239:light>163?217:193
    data[j+3]=(data[j+3]-floor)*255/(245-floor)
  }
  c.putImageData(p,0,0)
  return c.canvas
}
function keyedCell(sheet,column,row,columns){
  const c=buffer(512),side=sheet.width/columns
  c.imageSmoothingQuality='high'
  c.drawImage(sheet,column*side,row*side,side,side,0,0,512,512)
  const p=c.getImageData(0,0,512,512),data=p.data
  for(let i=0;i<data.length;i+=4){
    const max=Math.max(data[i],data[i+2])
    const green=data[i+1]-max
    if(green>0){
      data[i+3]=clamp((158-green)*2,0,255)
      data[i+1]=Math.min(data[i+1],max+4)
    }
  }
  c.putImageData(p,0,0)
  return c.canvas
}
export async function prepareArt(images,progress){
  const maps=regions.map(r=>images[r.id])
  const rigs=[],total=4+regions.length*5
  let count=0
  let lastPaint=performance.now()
  async function add(source,key=rigs.length){
    rigs[key]=buildRig(source,key)
    if(source instanceof HTMLCanvasElement)releaseCanvas(source)
    progress(++count/total)
    // Pixel masks can take several frames on phones. Let the loading UI paint.
    if(performance.now()-lastPaint>=12){
      await new Promise(requestAnimationFrame)
      lastPaint=performance.now()
    }
  }
  // The first sheet includes the player. Other regions have separate boss art.
  await add(sliceAtlas(images.spirits,0))
  for(const id of ['frost','body','phoenix'])await add(images['hero-'+id],id)
  for(let i=1;i<6;i++)await add(sliceAtlas(images.spirits,i))
  for(let row=0;row<2;row++){
    for(let column=0;column<4;column++)await add(keyedCell(images.legions,column,row,4))
    await add(keyedCell(images.sovereigns,row,0,2))
  }
  for(let i=3;i<regions.length;i++){
    for(const proxy of regions[i].skins){rigs.push({proxy});count++}
    const sheet=images[regions[i].id+'-frames']
    if(sheet){
      rigs.push({sheet})
      progress(++count/total)
    }else await add(guardianTile(images.guardians,i-3))
  }
  return {maps,rigs,landmarks:images.landmarks,portraits:images.portraits,enemy:images['enemy-light'],pilgrimage:images.pilgrimage,martial:prepareMartial(images),arcana:arcanaArt(images),
    asura:{avatar:images.asura,ink:images['asura-ink']}}
}

export function enemyPortrait(canvas,art,region,type=5){
  const c=canvas.getContext('2d'),actors=new Actors(c,art.rigs,halo)
  const unit={x:0,y:0,type,skin:type+region.art,seed:type*1.6,timer:4}
  // Stagger the breathing cycles of adjacent portraits on the scroll.
  if(art.rigs[unit.skin].sheet)unit.seed+=region.art*.07
  unit.motion=motionFor(unit,-1)
  const size=canvas.width
  c.scale(size/512,size/512)
  return t=>{
    c.clearRect(0,0,512,512)
    halo(c,256,255,252,region.aura,.4)
    if(type===5)actors.portrait(unit,256,248,400,t)
    else actors.draw(unit,256,248,444,t,0)
  }
}

function drawMotes(view,motes,opacity=1){
  const c=view.c
  c.save();c.globalCompositeOperation='lighter'
  // Only thin the cosmetic sparks. Blood rays in game.fx also resolve damage.
  const first=view.compact?Math.max(0,motes.length-180):0
  for(let i=first;i<motes.length;i++){
    const p=motes[i]
    if(!view.visible(p,80))continue
    c.globalAlpha=opacity*(1-p.age/p.life)
    c.strokeStyle=p.color;c.lineWidth=p.size
    c.beginPath();c.moveTo(p.x,p.y);c.lineTo(p.x-p.vx*.058,p.y-p.vy*.058);c.stroke()
  }
  c.restore()
}

function lightning(c,seed,age){
  const rand=()=>{seed=(seed*16807)%2147483647;return seed/2147483647}
  c.save()
  for(let j=0;j<6;j++){
    let x=0,y=0
    const slope=(rand()-.5)*(j<2?.46:1.8)
    const bolt=new Path2D()
    bolt.moveTo(0,0)
    for(let k=0;k<(j<2?42:10);k++){
      const nextX=x+(rand()-.5)*53+slope*35, nextY=y-12-rand()*28
      bolt.lineTo(nextX,nextY)
      if(rand()>.65){
        bolt.lineTo(nextX+rand()*44-22,nextY-rand()*40)
        bolt.lineTo(nextX+rand()*82-41,nextY-rand()*100)
        bolt.moveTo(nextX,nextY)
      }
      x=nextX;y=nextY
    }
    const w=(j===0?1:j===1?.5:.29)*(1-age*.68)
    for(const [width,color] of [[33,'#7911ff33'],[13,'#a547ff99'],[6,'#e5adff'],[2.8,'#ffffff']]){
      c.strokeStyle=color;c.lineWidth=width*w;c.stroke(bolt)
    }
  }
  c.restore()
}
function chainArc(c,f){
  c.translate(-f.x,-f.y)
  const bolt=new Path2D()
  for(let i=1;i<f.nodes.length;i++){
    const p=f.nodes[i-1],q=f.nodes[i]
    bolt.moveTo(p.x,p.y)
    for(let k=1;k<16;k++){
      const wobble=12*Math.sin(i*5+k*113.93+Math.floor(f.age*24)*2.3)
      bolt.lineTo(p.x+(q.x-p.x)*k/16+wobble,p.y+(q.y-p.y)*k/16-wobble)
    }
    bolt.lineTo(q.x,q.y)
    halo(c,q.x,q.y,42,'#cb55fa',.55)
    const v=clamp(f.age/.25*(f.nodes.length-1)-i+1,0,1)
    if(v>0&&v<1)circle(c,p.x+(q.x-p.x)*v,p.y+(q.y-p.y)*v,6,'#fff3ff')
  }
  for(const [width,color] of [[23,'#8228ff38'],[9,'#b64cff99'],[2.5,'#fff5ff']]){
    c.lineWidth=width;c.strokeStyle=color;c.stroke(bolt)
  }
}
function ribbon(c,s,color,x,y){
  if(s.trail.length<2)return
  const trail=s.trail, n=trail.length
  const width=s.kind==='ice'?14:8
  c.save()
  const band=new Path2D()
  for(const side of [1,-1]){
    for(let j=0;j<n;j++){
      const i=side===1?j:n-1-j, p=trail[i], next=trail[i+1]||s
      const a=Math.atan2(next.y-p.y,next.x-p.x)+Math.PI*.5
      const w=width*(i+1)/n*side
      band.lineTo(p.x+Math.cos(a)*w,p.y+Math.sin(a)*w)
    }
    if(side===1)band.lineTo(x,y)
  }
  const g=c.createLinearGradient(trail[0].x,trail[0].y,x,y)
  g.addColorStop(0,color+'00');g.addColorStop(.82,color+'ce');g.addColorStop(1,'#ffffff')
  c.fillStyle=g;c.fill(band)
  c.beginPath()
  for(const p of trail)c.lineTo(p.x,p.y)
  c.strokeStyle=g;c.lineWidth=2.1;c.lineTo(x,y);c.stroke()
  c.restore()
}

function icePrison(c,x,y,size){
  c.save()
  c.translate(x,y);c.scale(size/100,size/100)
  for(const tilt of [-.54,.54,0]){
    c.save();c.translate(0,32);c.rotate(tilt)
    if(tilt)c.scale(.82,.84)
    path(c,'M0 -99L24 -59L17 -2L-7 8L-24 -6L-23 -58Z','#249cff50','#9cf7ff',2)
    path(c,'M0 -99L-5 -52L17 -2L24 -59Z M-23 -58L-7 8L-24 -6Z','#acfbff85')
    path(c,'M-23 -58L-5 -52L24 -59 M-5 -52L0 -99',null,'#e7fdff',1.5)
    c.restore()
  }
  c.restore()
}
// Render at native density on common phones. Bound both the area and
// long edge so ultrawide screens and tablets cannot exhaust the fill rate.
export function battlePixelRatio(width,height,density,compact=false){
  if(compact)return Math.min(density,2,2048/Math.max(width,height),Math.sqrt(1650000/(width*height)))
  const budget=Math.min(width,height)<600?3000000:4147200
  return Math.min(density,3,2880/Math.max(width,height),Math.sqrt(budget/(width*height)))
}
export class Painter {
  constructor(canvas,art,compact=false){
    this.compact=compact
    this.canvas=canvas;this.c=canvas.getContext('2d',{alpha:false});this.art=art
    this.actors=new Actors(this.c,art.rigs,halo)
    this.echo=new EchoArt(art.rigs)
    this.jade=weapon('#28f7d5');this.gold=weapon('#ffb426')
    this.recallSword=recallBlade()
    this.glyph=sigil('#ffd668');this.jadeRing=sigil('#5affee')
    this.dust=Array.from({length:230},()=>[roll(-1120,1120),roll(-1120,1120),Math.random()])
    this.cam={x:0,y:0}
    this.resize()
  }
  resize(){
    const w=innerWidth,h=innerHeight
    if(!w||!h)return
    const dpr=battlePixelRatio(w,h,devicePixelRatio,this.compact)
    this.canvas.width=Math.round(w*dpr);this.canvas.height=Math.round(h*dpr)
    this.scale=w>=h?Math.max(w/1600,h/770):Math.max(w/625,h/1210)
    this.w=w/this.scale;this.h=h/this.scale;this.resolution=this.scale*dpr
    // The vignette is screen-space and symmetric. Render one quadrant at the
    // actual backing resolution, then mirror it without resampling each frame.
    const surface=this.vignette||document.createElement('canvas')
    surface.width=Math.ceil(this.canvas.width/2)
    surface.height=Math.ceil(this.canvas.height/2)
    const c=surface.getContext('2d')
    this.vignette=c?.canvas
    if(!c)return
    c.scale(this.resolution,this.resolution)
    const vignette=c.createRadialGradient(this.w/2,this.h/2,this.h*.23,this.w/2,this.h/2,Math.hypot(this.w,this.h)*.55)
    vignette.addColorStop(0,'#02192200');vignette.addColorStop(.67,'#02192216');vignette.addColorStop(1,'#00121fc9')
    c.fillStyle=vignette;c.fillRect(0,0,this.w,this.h)
  }
  drawVignette(){
    const c=this.c,v=this.vignette,{width,height}=this.canvas
    if(!v)return
    // The centre row/column belongs to the first half on odd-sized canvases.
    const right=width-v.width,bottom=height-v.height
    c.save()
    // Integer pixel copies, with no scaling or filtering of mirrored edges.
    c.imageSmoothingEnabled=false
    c.setTransform(1,0,0,1,0,0)
    c.drawImage(v,0,0)
    c.setTransform(-1,0,0,1,width,0)
    c.drawImage(v,0,0,right,v.height,0,0,right,v.height)
    c.setTransform(1,0,0,-1,0,height)
    c.drawImage(v,0,0,v.width,bottom,0,0,v.width,bottom)
    c.setTransform(-1,0,0,-1,width,height)
    c.drawImage(v,0,0,right,bottom,0,0,right,bottom)
    c.restore()
  }
  visible(p,padding){
    return Math.abs(p.x-this.cam.x)<=this.halfWidth+padding&&Math.abs(p.y-this.cam.y)<=this.halfHeight+padding
  }
  blade(x,y,a,size,gold){
    const c=this.c
    c.save();c.translate(x,y);c.rotate(a)
    c.drawImage(gold?this.gold:this.jade,-size*.56,-size*.15,size*1.12,size*.3)
    c.restore()
  }
  ring(p,r,a,gold=false,opacity=1){
    const c=this.c
    c.save();c.globalAlpha*=opacity;c.translate(p.x,p.y);c.rotate(a)
    c.drawImage(gold?this.glyph:this.jadeRing,-r,-r,2*r,2*r)
    c.restore()
  }
  zone(z,dual){
    if(z.kind==='earthField')return stoneField(this.c,this.art.martial,z)
    const c=this.c,t=z.age,r=z.r*Math.min(1,t*5+.36),fire=z.kind==='lotus'
    c.save();c.translate(z.x,z.y)
    c.globalCompositeOperation='lighter'
    c.globalAlpha=clamp((z.life-t)*3,0,1)
    if(z.kind.endsWith('Field')){
      const color={bloodField:'#ff2149',swordField:'#49edd1',poisonField:'#ae65e4',emberField:'#ff6235',snowField:'#99edff',runeField:'#679aff'}[z.kind]
      halo(c,0,0,r*1.32,color,.38)
      circle(c,0,0,r,color+'a3',2)
      circle(c,0,0,r*((t*1.5)%1),color+'7a',3)
      c.rotate(t*.6)
      for(let i=0;i<12;i++){
        c.rotate(TAU/12)
        c.save();c.translate(0,-r)
        path(c,'M0 0l6 11 -6 17 -6 -17Z',color+'ba','#fffacf',.8)
        c.restore()
      }
    }else if(z.kind==='electric'){
      electricRing(c,r,t)
    }else if(fire)fireLotus(c,z,t,r,dual)
    else vortex(c,z,t,r)
    c.restore()
  }
  effect(f){
    const c=this.c,r=f.r,u=f.age/f.life,alpha=1-u
    // Cull local impacts only. Rays, trails and warnings may cross the viewport
    // even when the point that emitted them is far outside it.
    if(f.type==='number'&&!this.visible(f,210))return
    if((f.type==='cut'||f.type==='portal'||f.type==='death'||f.type==='explosion'||
        f.kind==='spark'||f.kind==='strike'||f.kind==='scar')&&!this.visible(f,2*r+16))return
    if(f.type==='blood')return bloodEffect(c,this.art.asura,f,this.echo)
    if(f.type==='enemyImpact'){
      enemyImpact(c,this.art,f)
      if(f.region==='frost'&&f.mark.phantom)this.echo.foxPair(c,f.mark,f.age)
      return
    }
    if(f.type==='gateFall')return gateFall(this,f,u)
    if(f.type==='skyfall')return skyfall(c,f,u)
    if(f.type==='stoneImpact')return stoneImpact(c,f,u)
    if(f.type==='enemyHit')return enemyHit(c,this.art,f)
    if(f.type==='magic')return magicEffect(c,this.art.arcana,f)
    if(f.type==='shieldHit'||f.type==='martial'&&(f.kind==='shards'||f.kind==='block'))return shieldImpact(c,f)
    if(f.type==='martial')return drawMartial(c,this.art.martial,f)
    if(f.type==='reverseWind')return reverseWind(c,f)
    const p=f.follow??f
    c.save();c.translate(p.x,p.y)
    c.globalAlpha=Math.min(1,alpha*1.55)
    if(f.type==='number'){
      c.font='bold '+f.r+'px Georgia, Brush, serif';c.textAlign='center'
      c.translate(f.offset+u*f.offset*.56,(f.heal?-88:-42)-55*u)
      const pop=1+.35*Math.sin(Math.min(1,6*u)*Math.PI)
      c.scale(pop,pop)
      const text=f.keen?'暴击 '+f.text:f.text
      c.lineWidth=4;c.strokeStyle='#0c1529';c.strokeText(text,0,0)
      c.fillStyle=f.color;c.fillText(text,0,0)
    }else if(f.type==='death'){
      c.globalAlpha*=.55*alpha
      c.globalCompositeOperation='lighter'
      c.rotate(-f.actor.motion.face*u*.4)
      this.actors.draw(f.actor,0,-u*14,r*(1-u*u*.55),
        f.poseTime,f.actor.motion.pace,true)
    }else{
      c.globalCompositeOperation='lighter'
      if(f.type==='iceTurn')iceTurn(c,f,u)
      else if(f.type==='parry')parryFlash(c,f,u)
      else if(f.type==='sealBurst')sealBurst(c,f,u)
      else if(f.type==='returnPoint'){
        if(u>.32)this.blade(0,0,f.a+Math.PI*clamp((u-.32)*1.7,0,1),88,true)
      }
      else if(f.type==='wall'){
        circle(c,0,0,Math.max(1,r*alpha),f.color,13)
      }else if(f.type==='line'){
        const d=Math.hypot(f.to.x-f.x,f.to.y-f.y)
        c.rotate(Math.atan2(f.to.y-f.y,f.to.x-f.x))
        const g=c.createLinearGradient(0,-r,0,r)
        g.addColorStop(0,f.color+'00');g.addColorStop(.5,f.color+'9a');g.addColorStop(1,f.color+'00')
        c.fillStyle=g;c.fillRect(0,-r,d,2*r)
        if(f.style==='gateWave'){
          gateWave(c,d,r,u)
        }else if(f.style==='chain'){
          bindingChain(c,d,f,u)
        }else if(f.style==='pincer'){
          const x=d*Math.min(1,u*1.4)
          this.blade(x,0,0,109,true)
          this.blade(d-x,0,Math.PI,109,false)
        }else if(f.style==='hunt'){
          this.blade(d*Math.min(1,u*1.45),0,0,117,true)
        }else if(f.style==='shadow'){
          shadowBlade(c,d,u)
        }else if(f.style==='light'){
          c.fillStyle='#edffff';c.fillRect(0,-2,d,4)
          halo(c,d*Math.min(1,u*2),0,42,f.color)
        }else if(f.style==='claw'){
          c.scale(d/170,r/32)
          for(let i=-1;i<=1;i++){
            c.save();c.translate(0,i*12)
            path(c,'M0 13Q97 -38 170 0Q99 -23 0 13',f.color,'#fff3d9',1)
            c.restore()
          }
        }else if(f.style==='wave'||f.style==='qi'){
          c.translate(d*Math.min(u*2,1),0)
          c.scale(r/65,r/65)
          path(c,'M-34 -64Q50 0 -34 64 Q14 0 -34 -64Z',f.color,'#fffceb',2)
        }else{
          c.fillStyle='#fffbda';c.fillRect(0,-1,d,2)
          this.blade(d*Math.min(1,u*2),0,0,94,f.color==='#ffcb61')
        }
      }else if(f.type==='arc'){
        chainArc(c,f)
      }else if(f.type==='bolt'){
        halo(c,0,0,r*1.28,'#9948ff',.65)
        circle(c,0,0,r*Math.sqrt(u),'#cd83ff',5*alpha)
        lightning(c,Math.floor(f.seed)+Math.floor(u*5)*107,u)
      }else if(f.type==='windCut'){
        windCut(c,f,u)
      }else if(f.type==='cut'){
        c.globalCompositeOperation='source-over'
        c.rotate(f.a)
        halo(c,0,0,r,f.color,.48)
        c.fillStyle='#fffbdc';c.beginPath();c.moveTo(-r,0);c.lineTo(0,-2.5);c.lineTo(1.5*r,0);c.lineTo(0,2.5);c.fill()
      }else if(f.type==='explosion'||f.type==='portal'){
        const rad=Math.max(1,r*(1-alpha**3))
        halo(c,0,0,rad*1.42,f.color,r>320?.34:.55)
        for(let j=0;j<3;j++)circle(c,0,0,rad*(1-j*.082),f.color,alpha*(j===0?6:2))
      }else if(f.type==='seal'){
        this.ring({x:0,y:0},r*(1-alpha**4),u*.82,f.color==='#ffcf5d'||f.color==='#ffd16b')
      }else if(f.type==='meteor'){
        const y=-445*Math.max(0,1-u*1.7)**2
        halo(c,0,y,r*.64,f.color)
        c.translate(0,y);c.scale(r/140,r/140)
        path(c,'M-22 -39L0 -111L22 -39L0 0Z',f.color,'#fffacc',3)
        if(u>.55)circle(c,0,0,128*(u-.55)*2,f.color,4)
      }else if(f.type==='rain'){
        c.rotate(.27)
        const y=-590*Math.max(0,1-u*2.6)**2
        const g=c.createLinearGradient(0,y-r*3,0,y)
        g.addColorStop(0,'#ff8b0400');g.addColorStop(1,'#ffac3cc4')
        c.fillStyle=g;c.fillRect(-4,y-r*3,8,r*3)
        c.globalCompositeOperation='source-over'
        this.blade(0,y-r*.4,Math.PI/2,r,true)
        if(u>.38)halo(c,0,0,r*.42,'#ff9517')
      }else if(f.type==='heaven'){
        const radius=(f.age<1.72?550:r)*Math.min(1,.36+u*4)
        this.ring({x:0,y:0},radius,u*1.33,true,.66)
        this.ring({x:0,y:0},radius*.66,-u*1.5,true,.44)
        for(let j=0;j<30;j++){
          const a=TAU*j/30+u*1.55
          const arm=radius*(.86+.08*Math.sin(j+u*16))
          this.blade(Math.cos(a)*arm,Math.sin(a)*arm,a+2.02,133,true)
        }
        const y=-640*Math.max(.0,.771-u)**.6
        this.blade(0,y-190,Math.PI/2,458,true)
        if(u>.72)halo(c,0,0,255,'#ffc359',.76)
      }
    }
    c.restore()
  }
  fieldArt(w,h,t){
    const c=this.c
    c.save()
    c.globalCompositeOperation='lighter'
    c.lineCap='round'
    drawWind(c,w,h,t)
    for(const p of w.paths)fireRoad(c,p,t)
    for(const p of w.recalls)drawLane(c,p,w.recallPath(p,h),t)
    flagsArt(c,w,h,t)
    if(w.crystal?.end>t){
      const p=w.crystal
      halo(c,p.x,p.y,67,'#36d6ff')
      icePrison(c,p.x,p.y,53)
    }
    if(w.formEnd>t&&w.swordPath){
      const spirit=w.soul==='spirit',life=w.soul==='life',color=life?'#5bf6ff':spirit?'#ffd272':'#c581ff'
      const y=h.y-87+Math.sin(t*2)*7
      c.globalAlpha=.32*Math.min(1,w.formEnd-t)
      halo(c,h.x,y,240,color)
      this.ring({x:h.x,y},170,t*.6,spirit,.84)
      if(life){
        for(let j=0;j<6;j++){
          const p=point({x:h.x,y},TAU*j/6,62)
          c.beginPath()
          for(let k=0;k<6;k++){
            const q=point(p,(k+.5)*TAU/6,35)
            c.lineTo(q.x,q.y)
          }
          c.closePath();c.lineWidth=3;c.strokeStyle='#caffff';c.stroke()
        }
      }else for(const sign of spirit?[0]:[-1,1]){
        this.actors.draw(w.hero,h.x+sign*72,y,spirit?255:185,t,h.gait,true)
      }
      c.globalAlpha=1
    }
    c.restore()
    if(w.soul){
      const tint={life:'#6ffff0',spirit:'#ffcc75',echo:'#b591ff'}[w.soul]||w.ultSkill.color
      const x=h.x-52,y=h.y-62+Math.sin(t*3)*6
      c.save();c.globalAlpha=.84
      halo(c,x,y,42,tint);circle(c,x,y,21,tint,1.3)
      this.actors.draw(w.hero,x,y,44,t,h.gait,true)
      c.restore()
    }
  }
  highlights(w,h,t){
    const c=this.c
    drawShield(c,w,h,t,this.art)
    if(w.school==='frost')meteorGauge(c,w,h)
    else if(w.school==='body')fistGauge(c,h,w,t)
    if(w.swordPath)mirror(c,w,h,t)
    if(w.focusUntil>t)this.ring(h,94,t*3,true,(w.focusUntil-t)*1.3)
    pursuit(c,w,t,this)
    for(const e of w.foes){
      if(!this.visible(e,e.size+32))continue
      if(w.school==='phoenix')bloodStatus(c,this.art.asura,e,t)
      else elementalStatus(c,e,t,w.school==='frost'?this.art.arcana:null)
    }
    for(const z of w.zones){
      if((z.heat&&z.age<z.heatEnd)||(z.kind==='vortex'&&!z.minor&&w.linked('prison')))fieldCharge(c,z,this)
    }
    const p=w.omen||w.goldArea
    if(p){
      this.ring(p,p.r*1.15,-t,true)
      circle(c,p.x,p.y,p.r,'#ffbc332e')
      circle(c,p.x,p.y,p.r,'#ffdc78',2)
      if(p.hold>0){
        c.beginPath();c.arc(p.x,p.y,p.r,-TAU/4,-TAU/4+TAU*p.hold/.4)
        c.lineWidth=6;c.strokeStyle='#fff9db';c.stroke()
      }
      c.save();c.textAlign='center';c.font='29px Brush,serif';c.fillStyle='#fff1b0'
      c.fillText('引雷',p.x,p.y+10);c.restore()
    }
    for(const m of w.marks)if(m.kind!=='bolt'){
      if(m.refuge)sealEdge(c,m,h,t)
      else dangerEdge(c,this.art,m,w.region.id,t)
    }
    if(w.threat){
      const m=w.threat
      stormPreview(c,m.next,t)
      if(m.refuge)sealEdge(c,m,h,t)
      else dangerEdge(c,this.art,m,'storm',t)
      if(m.extra)dangerEdge(c,this.art,m.extra,'storm',t)
      trialArt(c,w,m,t)
      if(m.n===8&&!m.refuge)circle(c,m.x,m.y,m.r+7,'#ffdda3',3)
    }
  }
  releaseBattle(){
    const art=this.art
    art.mapArt.clear()
    art.bosses.clear()
    for(const rig of Object.values(art.rigs))releaseFlashes(rig)
    clearHalos()
    clearShield()
    clearGateTiles(art)
    art.arcana.iceTile.clear()
    art.martial.lightTile.clear()
  }
  recover(){
    // Resizing also clears any unbalanced save/clip state left by a failed draw.
    this.compact=true
    this.releaseBattle()
    this.resize()
  }
  paint(game,settings,fraction=1,elapsed=1/60){
    try{
      this.draw(game,settings,fraction,elapsed)
    }catch(error){
      console.warn('战场绘制中断，使用基础素材重绘',error)
      this.recover()
      // Retry only the picture. Never run combat, timers or rewards twice.
      this.draw(game,settings,fraction,0)
    }
  }
  draw(game,settings,fraction,elapsed){
    const c=this.c,hero=game.hero,t=Math.max(0,game.time-(1-fraction)/60),w=this.w,height=this.h
    const fx=game.sweep||game.promotion?.delay>0?null:game.promotion
    const lifting=fx?.major&&!fx.reduced
    c.setTransform(this.resolution,0,0,this.resolution,0,0)
    if(fx?.major&&fx.age>=fx.burst)return drawPromotion(this,game)
    const h=sampleMotion(hero,fraction)
    const cam=this.cam
    const [mapSize,originY]=game.region.geometry
    const limitX=Math.max(0,mapSize/2-w/2-18),limitY=Math.max(0,originY-height/2-18)
    const follow=1-Math.exp(-elapsed*12)
    cam.x+=(clamp(h.x,-limitX,limitX)-cam.x)*follow
    cam.y+=(clamp(h.y,-limitY,limitY)-cam.y)*follow
    const shake=settings.shake&&game.mode!=='choose'?game.shake:0
    this.halfWidth=w/2+shake;this.halfHeight=height/2+shake
    c.save()
    c.translate(w/2-cam.x+roll(-shake,shake),height/2-cam.y+roll(-shake,shake))
    c.drawImage(this.art.maps[game.region.art/5],-mapSize/2,-originY,mapSize,mapSize)
    c.fillStyle=game.ultTime>0?'#030322a3':game.stage===8?'#1b063ba5':game.region.colors[game.wave]
    c.fillRect(-1120,-1100,2240,2300)
    for(const [x,y,v] of this.dust){
      const snow=game.region.id==='frost',fire=game.region.id==='ember'
      const py=snow||fire?(y+1120+(snow?1:-1)*t*(36+v*66)%2240+2240)%2240-1120:y-Math.sin(t*.67+x)*27
      const px=x+Math.cos(t*.72+y)*35
      if(Math.abs(px-cam.x)>w/2+10||Math.abs(py-cam.y)>height/2+10)continue
      c.globalAlpha=.45+.35*Math.cos(t*2+y)
      c.fillStyle=snow?'#e5faff':fire?'#ff9444':v>.5?'#fece6a':'#6afff3'
      if(snow)circle(c,px,py,1.1+v*1.46,'#e5faff')
      else c.fillRect(px,py,1+v*2,1+v*(fire?5:2))
    }
    c.globalAlpha=1
    for(const z of game.zones){
      if(!this.visible(z,z.r*2+100))continue
      if(game.school==='frost')magicZone(c,this.art.arcana,z)
      else if(game.school==='phoenix')bloodZone(c,this.art.asura,z)
      else this.zone(z,game.linked('lotus'))
      if(z.kind==='vortex'&&!z.minor&&game.linked('prison')){
        const r=z.r*clamp((z.life-z.age)*2,.25,1)
        this.ring(z,r,t,true,.44)
        const blades=(z.stock||0)*2
        for(let i=0;i<blades;i++){
          const a=i*TAU/blades+t*1.75,p=point(z,a,r*.8)
          this.blade(p.x,p.y,a+Math.PI,84,true)
        }
      }
    }
    for(const f of game.fx)if(f.floor||f.type==='heaven')this.effect(f)
    const mage=game.school==='frost',demon=game.school==='phoenix'
    if(demon){
      demonForm(c,this.art.asura,game,h,t)
      drawMotes(this,game.motes,.54)
    }
    if(mage){
      // The spell lands behind its victim, preserving the silhouette and health bar.
      for(const f of game.fx){
        if(f.type==='arc')chainLightning(c,f)
        else if(f.type==='magic'&&!f.floor&&!f.tip)this.effect(f)
      }
      drawMotes(this,game.motes,.62)
      avatarField(c,this.art.arcana,game,h,t)
    }
    if(game.school==='body')goldBody(c,this.art.martial,game,h,t)
    for(const m of game.marks)if(m.kind==='bolt'){
      if(mage)gatheringStorm(c,this.art.arcana,m,t)
      else thunderMark(c,m,t)
    }
    this.fieldArt(game,h,t)
    if(game.form!==undefined)gateGround(this,game,t)
    for(const m of game.marks)if(m.kind!=='bolt'){
      if(m.finalSword)gateRefuge(this,m,t)
      else if(m.refuge)sealGround(this,m,t)
      else dangerGround(c,this.art,m,game.region.id,t)
      if(game.region.id==='frost'&&m.phantom&&warningProgress(m,'frost')!==null)this.echo.foxPair(c,m,-m.delay)
    }
    const threat=game.threat
    if(threat){
      if(threat.refuge)sealGround(this,threat,t)
      else dangerGround(c,this.art,threat,'storm',t)
      if(threat.extra)dangerGround(c,this.art,threat.extra,'storm',t)
    }
    landmarks(c,game,t,this.art)
    for(const f of game.fx){
      if(game.sweep&&f.type==='portal')continue
      if(f.type==='trace')this.echo.trace(c,f)
      else if(['seal','portal','death'].includes(f.type))this.effect(f)
    }
    for(const g of game.gems){
      if(!this.visible(g,22))continue
      halo(c,g.x,g.y,22,g.heal?'#ff6658':'#28ffbc')
      circle(c,g.x,g.y,3.5,'#eaffd9')
    }
    if(game.sweep)drawSweep(this,game)
    if(!game.sweep||game.mode==='play')for(const e of game.foes){
      const {size,type}=e, age=Math.max(0,t-e.born)
      // The entrance portrait flies to this exact position before control returns.
      if(e===game.boss&&game.arrival&&!game.arrival.reduced)continue
      const {x,y,gait}=sampleMotion(e,fraction)
      if(Math.abs(x-cam.x)>w*.5+size||Math.abs(y-cam.y)>height*.5+size)continue
      const scale=e.entered?1:.68+.32*Math.min(1,age*3.3)
      c.save();c.translate(x,y+size*.34);c.scale(1,.32);halo(c,0,0,size*.58,'#02050c',.92);c.restore()
      if(e.cold>0)halo(c,x,y,size*.72,'#36c9ff',.8)
      if(type>3)halo(c,x,y,size*.82,game.region.aura,.51)
      if(demon&&(e.burn>t||e.poison>t||t-e.motion.hitAt<.3))halo(c,x,y,size*.81,'#190a1d',.71)
      if(mage&&(e.cold>0||e.burn>t||t-e.motion.hitAt<.3))halo(c,x,y,size*.85,'#091124',.61)
      if(e.demon||e.spirit){
        halo(c,x,y,size*.7,e.demon?'#ec2055':'#b78aff')
        if(e.demon)this.ring({x,y},88,-t,true,.55)
      }
      enemyCast(c,this.art,game,e,x,y,t)
      const hidden=e.combo?.mirage&&e.combo.step<3
      if(hidden)c.globalAlpha=.18
      this.actors.draw(e,x,y-4,size*scale,t,gait,e.spirit)
      if(hidden)c.globalAlpha=1
      if(e.frozen>0){
        if(game.school==='frost')frozenUnit(c,this.art.arcana,x,y,size)
        else icePrison(c,x,y,size)
      }
      if(type!==5&&(type===4||e.hp<e.maxhp)){
        const l=size*.62
        c.fillStyle='#140b0e';c.fillRect(x-l/2-1,y-size*.57-1,l+2,5)
        c.fillStyle='#ff6046';c.fillRect(x-l/2,y-size*.57,l*e.hp/e.maxhp,3)
      }
    }
    for(const s of game.shadows)this.echo.shadow(c,s,t)
    if(mage){
      // Passing rays and moons cross enemies but never cover the caster.
      for(const f of game.fx)if(f.type==='magic'&&f.tip)this.effect(f)
      for(const s of game.shots){
        if(s.kind!=='ice'||s.age<0||!this.visible(s,90))continue
        const last=s.trail.at(-1)??s
        magicShot(c,this.art.arcana,s,last.x+(s.x-last.x)*fraction,last.y+(s.y-last.y)*fraction)
      }
      halo(c,h.x,h.y-8,100,'#031037',.87)
    }
    if(demon)bloodAura(c,this.art.asura,game,h,t)
    else{
      c.save();c.globalCompositeOperation='lighter'
      c.translate(h.x,h.y+29);c.scale(1,.51)
      halo(c,0,0,99,game.ultSkill.color,.44)
      this.ring({x:0,y:0},68,t*.74,game.school==='body',.9)
      c.restore()
    }
    c.save()
    if(game.swordPath&&game.lv[4])swordOrbit(c,game,h,t)
    c.globalCompositeOperation='lighter'
    if(game.swordPath)for(let i=0;i<game.swordCount;i++){
      const a=(i-(game.swordCount-1)*.5)*.38+Math.sin(t*2)*.13
      const x=h.x+Math.sin(a)*79,y=h.y-Math.cos(a)*66+5*Math.sin(t*4+i)
      this.blade(x,y,Math.PI*.5+a,51,false)
    }
    c.restore()
    c.save()
    if(hero.chill>0){
      halo(c,h.x,h.y,69,'#6eafff')
      circle(c,h.x,h.y,53,'#96dfff',3)
    }
    if(game.mode==='lost')c.globalAlpha=Math.max(0,1-game.outro*1.7)
    if(!lifting)this.actors.draw(hero,h.x,h.y-6,102,t,h.gait)
    c.restore()
    c.save();c.globalCompositeOperation='lighter'
    for(const s of game.shots){
      if(s.kind==='orb'||s.age<0||mage&&s.kind==='ice')continue
      if(!this.visible(s,240))continue
      const marked=s.first&&s.target===game.quarry
      const color=s.charged?'#ca6aff':marked?'#ff942b':s.kind==='sword'?'#20ecce':'#2c93ff'
      const last=s.trail.at(-1)??s
      const x=last.x+(s.x-last.x)*fraction,y=last.y+(s.y-last.y)*fraction
      ribbon(c,s,color,x,y)
      if(s.kind==='sword'){
        c.save();c.globalCompositeOperation='source-over'
        this.blade(x,y,s.a,marked?106:85,marked)
        c.restore()
        if(s.charged)halo(c,x,y,34,'#b345ff',.7)
      }else {
        c.save();c.translate(x,y);c.rotate(s.a)
        moonBlade(c,s,t)
        c.restore()
      }
    }
    c.restore()
    for(const f of game.fx){
      if(mage&&(f.type==='arc'||f.type==='magic'))continue
      if(!f.floor&&!['seal','portal','trace','death','number','heaven','recall'].includes(f.type))this.effect(f)
    }
    if(!mage&&!demon)drawMotes(this,game.motes)
    for(const p of game.recalls)drawCharge(c,this.recallSword,p,game.recallPath(p,h),t,game,this)
    let recallHit
    for(const f of game.fx)if(f.type==='recall'){
      drawRecall(c,this.recallSword,f)
      if(f.hits.length)recallHit=f
    }
    this.highlights(game,h,t)
    // Keep hostile shots visible over player fields and large ultimates.
    for(const s of game.shots){
      if(s.kind!=='orb'||s.age<0)continue
      if(Math.abs(s.x-cam.x)>w*.5+90||Math.abs(s.y-cam.y)>height*.5+90)continue
      const last=s.trail.at(-1)??s
      enemyShot(c,this.art,s,last.x+(s.x-last.x)*fraction,last.y+(s.y-last.y)*fraction,t)
    }
    if(settings.numbers)for(const f of game.fx)if(f.type==='number')this.effect(f)
    if(settings.numbers&&recallHit)recallCaption(c,recallHit,h)
    const cue=game.benefit
    if(settings.numbers&&cue&&t<cue.born+cue.life){
      const u=clamp((t-cue.born)/cue.life,0,1)
      c.save();c.translate(h.x,h.y+85+12*u)
      c.globalAlpha=Math.min(1,4*(1-u))
      c.font='25px Brush,serif';c.textAlign='center';c.lineJoin='round'
      c.strokeStyle='#041e27';c.lineWidth=5;c.strokeText(cue.text,0,0)
      c.fillStyle=cue.color;c.fillText(cue.text,0,0)
      c.restore()
    }
    if(hero.ultGuard&&game.mode==='play'){
      c.save();c.translate(h.x,h.y-94)
      c.font='34px Brush,serif';c.textAlign='center';c.lineJoin='round'
      c.strokeStyle='#351e0e';c.lineWidth=6;c.strokeText('无敌',0,0)
      c.fillStyle='#ffe698';c.fillText('无敌',0,0)
      c.restore()
    }
    c.restore()
    this.drawVignette()
    if(game.gateTrial)gateTitle(this,game,t)
    if(game.flash>0){
      const iceFlash=mage&&game.ultTime>0
      c.globalAlpha=game.flash*(iceFlash?.2:.43)
      c.fillStyle=iceFlash?'#cef5ff':'#ffefbb'
      c.fillRect(0,0,w,height);c.globalAlpha=1
    }
    if(fx&&(!fx.major||lifting))drawPromotion(this,game)
    if(game.arrival)drawArrival(this,game)
  }
}
