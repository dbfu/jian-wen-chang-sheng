import {buffer,halo,path} from './brush.js'
import {ease,pulse} from './motion.js'
import {gateWaveColor} from './regions.js'

// The gate swordsman keeps his original 10×6 clips. Each beast uses a
// 4×5 sheet with eight looping poses, seven wind-up poses and five to strike.
const idle=0,enter=12,move=20,cast=32,hit=52
const windupFor=unit=>.50*(unit.warningScale??1)
const recover=.36,reaction=.32
const tau=2*Math.PI
const slot=(u,n)=>Math.min(n-1,Math.floor(u*n+1e-6))

// Local casting anchors follow the tiger's muzzle, the butterfly's gem,
// the serpent's jaws and the qilin's antlers through frames 8–19.
const beasts={
  20:{rate:8,travel:5,lift:10,color:'#6fffc1',points:[
    [59,167],[50,180],[58,195],[50,212],[57,212],[58,209],
    [49,163],[50,137],[55,157],[61,159],[55,157],[55,155]]},
  25:{rate:11,travel:2,lift:17,color:'#ff73ef',points:Array(12).fill([152,125])},
  35:{rate:6,travel:3,lift:2,color:'#ff8321',points:[
    [114,74],[128,73],[143,67],[169,49],[168,48],[167,52],
    [77,86],[50,103],[66,93],[82,79],[98,69],[104,65]]},
  45:{rate:9,travel:4,lift:14,color:'#b594ff',points:[
    [96,67],[97,66],[112,57],[139,55],[133,50],[137,54],
    [126,69],[93,95],[81,88],[88,73],[96,64],[90,65]]}
}

// Keep movement and recoil on the simulation clock. Redrawing a portrait,
// opening a menu or interpolating between two ticks never advances the pose.
export function advanceGuardianPose(unit,t,dt){
  const beast=beasts[unit.skin]
  if(!beast&&unit.skin!==50)return
  const m=unit.motion
  const ready=unit.timer>windupFor(unit)+.30&&t-(m.releaseAt??m.castAt)>=recover
  const moving=m.moving??0
  if(ready&&!moving&&m.hitAt===t&&t-(m.recoilAt??-10)>.75)m.recoilAt=t
  if(beast){
    if(unit.stun>0||unit.frozen>0)return
    const rate=beast.rate+m.speed*beast.travel
    const left=unit.timer-windupFor(unit)
    if(t-(m.releaseAt??m.castAt)<recover||left<=0)m.cycle=0
    else if(left<.23){
      // Finish the stride or wingbeat at the open pose shared by frames 0 and 8.
      const step=m.cycle??0
      m.cycle=step+((step<4?0:8)-step)*dt/(left+dt)
    }else m.cycle=((m.cycle??unit.seed??0)+dt*rate)%8
    return
  }
  const walk=ready&&!(unit.stun>0)&&m.speed>.32&&t-(m.recoilAt??-10)>=reaction
  m.moving=Math.min(1,Math.max(0,moving+(walk?dt:-dt)/.28))
}

// Before the warning exists, anticipate the next chapter attack. Once fired,
// use its actual release time, including any delay changed by a blessing.
function hasWarning(unit){
  if(unit.demon)return unit.motion.delayedCast
  switch(unit.skin){
    case 20:case 35:return true
    case 25:case 45:return unit.salvo%2===0
    default:return unit.motion.delayedCast
  }
}

export function guardianFrame(unit,t){
  if(unit.weakUntil>t)return 56
  const beast=beasts[unit.skin]
  const m=unit.motion,age=t-m.castAt
  const release=m.releaseAt??m.castAt
  const after=t-release
  if(beast&&unit.stun>0)return 11
  // A chained wind-up can be marked as the previous strike lands.
  // Play the entire strike before coiling for the next one.
  const previous=t-m.previousRelease
  if(unit.skin===50&&after<0&&previous>=0&&previous<recover)return cast+13+slot(previous/recover,7)
  if(beast&&previous>=0&&previous<recover)return 15+slot(previous/recover,5)
  if(age>=0&&after<recover){
    const hold=release-m.castAt
    if(beast){
      if(after>=0)return 15+slot(after/recover,5)
      // Stay coiled for long ground warnings. Open one pose before impact.
      return after<-.09?12+slot(age/(hold-.09),2):14
    }
    if(after>=0)return cast+13+slot(after/recover,7)
    return cast+8+(after<-.12?slot(age/(hold-.12),3):3+slot(1+after/.12,2))
  }
  // The render clock can be one tick behind the simulation at cast start.
  const left=age<0?-age:unit.timer,windup=windupFor(unit)
  if(left<=windup&&!(unit.stun>0)){
    const delayed=age<0?release>m.castAt:hasWarning(unit)
    if(beast)return 8+slot(1-left/windup,delayed?4:7)
    return cast+slot(1-left/windup,delayed?8:13)
  }
  if(beast)return Math.floor(m.cycle??(t*beast.rate+(unit.seed||0)))%8
  const hurt=t-(m.recoilAt??-10)
  if(hurt>=0&&hurt<reaction)return hit+slot(hurt/reaction,8)
  if(m.moving>=1)return move+Math.floor(Math.max(0,t*15))%12
  if(m.moving>0)return enter+slot(m.moving,8)
  return idle+Math.floor((t+(unit.seed||0))*10)%12
}

export function drawGuardian(c,rig,unit,t,flash){
  const m=unit.motion,index=guardianFrame(unit,t)
  const beast=beasts[unit.skin]
  // The anchor table is in original frame coordinates. The same pose can
  // come from a compact sheet or a 20-frame high-resolution page.
  const page=rig.pages?.[Math.floor(index/20)]
  const sheet=page||rig.sheet,columns=(page||beast)?4:10
  const size=sheet.width/columns,frame=page?index%20:index
  const x=frame%columns*size,y=Math.floor(frame/columns)*size
  const phase=(t+(unit.seed||0))*tau/1.2
  const age=t-(m.releaseAt??m.castAt)
  const strike=pulse((unit.timer<=windupFor(unit)&&!hasWarning(unit)?-unit.timer:age)+.10,.14,.43)
  const recoil=pulse(t-(m.recoilAt??-10),.12,reaction)
  const rise=(beast?.lift??8)*Math.cos(phase)-6*recoil+4*strike
  const kneel=unit.weakUntil>t?ease((t-unit.weakAt)/.21)*ease((unit.weakUntil-t)/.28):0
  if(kneel){
    // Settle the forward knee and trail the rear leg under the robe.
    c.translate(256,256+74*kneel);c.rotate(-.23*kneel);c.translate(-256,-256)
    c.save()
    c.beginPath();c.rect(-60,-60,645,640-206*kneel);c.clip()
  }
  c.translate(11*recoil-13*strike,rise)
  c.drawImage(sheet,x,y,size,size,-48,-48,608,608)
  if(kneel){
    c.restore()
    c.save();c.globalAlpha*=kneel
    const robe='M171 308Q128 261 100 313L68 402Q101 401 116 390L142 337Q196 420 246 412Q335 404 413 420Q331 392 287 304Q226 340 171 308Z'
    path(c,robe,'#c8b199','#f7dfad',3)
    c.clip(new Path2D(robe))
    c.drawImage(sheet,x+size*.21,y+size*.55,size*.53,size*.21,52,278,373,152)
    path(c,'M73 396Q119 389 140 316Q183 406 237 411M188 335Q230 389 315 409',null,'#ffe9b2',5)
    halo(c,220,401,182,'#ffb741',.54)
    c.restore()
  }
  if(flash>.01&&!kneel){
    if(rig.light?.canvas.width!==size)rig.light=buffer(size)
    const light=rig.light
    if(light){
      light.globalCompositeOperation='copy'
      light.drawImage(sheet,x,y,size,size,0,0,size,size)
      light.globalCompositeOperation='source-in'
      light.fillStyle='#fff7d1';light.fillRect(0,0,size,size)
      c.save();c.globalAlpha*=flash*.67
      c.drawImage(light.canvas,-48,-48,608,608);c.restore()
    }
  }
  if(beast){
    if(index<8||unit.stun>0||unit.frozen>0)return
    const [px,py]=beast.points[index-8]
    const charge=ease((index-8)/4)*(1-ease((index-15)/4))
    const glow=.86+.14*Math.cos(age*tau*2)+.35*strike
    halo(c,px*608/304-48,py*608/304-48,30+50*charge*glow,beast.color,charge*.67*glow)
  }else if(index>=cast&&index<hit){
    const [px,py]=bladeTip[index-cast]
    const charge=ease((index-cast)/7)*(1-ease((index-cast-12)/6))
    halo(c,px*608/320-48,py*608/320-48,29+48*charge,gateWaveColor,charge*.78)
  }
}

const bladeTip=[
  [28,123],[37,116],[54,98],[56,80],[55,56],[54,49],[50,39],[54,25],[51,17],[44,15],
  [37,20],[30,41],[34,76],[30,118],[22,167],[24,182],[20,157],[29,138],[28,125],[31,116]]
