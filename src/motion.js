import {point,pos} from './geometry.js'

// Sample actual movement once at the cue. A dash or a stop gives no lead.
export function travelHeading(w){
  const {x,y,motion}=w.hero,dx=x-motion.fromX,dy=y-motion.fromY
  if(w.time-motion.dashAt<.15||Math.hypot(dx,dy)<.1)return null
  return Math.atan2(dy,dx)
}
export function aimAhead(w,lead){
  const h=w.hero,heading=travelHeading(w)
  return heading===null||!h.motion.speed?pos(h):point(h,heading,lead)
}

// Animation state follows the fixed game clock. Impulses use timestamps so
// stopping for a choice, or drawing between ticks, doesn't advance an attack.
export function motionFor(unit,face){
  return {
    fromX:unit.x,fromY:unit.y,face,turnAt:-1,pace:unit.seed||0,priorPace:unit.seed||0,
    speed:0,vertical:0,castAt:-10,hitAt:-10,dashAt:-10,leapAt:-10,ultAt:-10,
    readyAt:Infinity,variant:0
  }
}

export function rememberLocation(entity){
  const m=entity.motion
  m.fromX=entity.x;m.fromY=entity.y;m.priorPace=m.pace
}

export function followMotion(unit,dt,t,face){
  const m=unit.motion,dx=unit.x-m.fromX,dy=unit.y-m.fromY
  const travel=Math.hypot(dx,dy)
  const speed=Math.min(1,travel/(dt*(unit.speed||222)))
  const smooth=1-Math.exp(-dt*15)
  m.speed+=(speed-m.speed)*smooth
  m.vertical+=(dy/Math.max(travel,1)-m.vertical)*smooth
  // Weight-bearing feet advance with the actual distance covered. Slows from
  // frost and stopping at the arena rim naturally slow down the stride.
  const stride=unit.type===1?53:unit.type===4?64:87
  m.pace+=Math.min(travel,dt*(unit.speed||222)*1.35)*Math.PI*2/stride
  if(face!==m.face && t-m.turnAt>.125){m.face=face;m.turnAt=t}
}

export function sampleMotion(unit,fraction){
  const m=unit.motion
  return {
    x:m.fromX+(unit.x-m.fromX)*fraction,
    y:m.fromY+(unit.y-m.fromY)*fraction,
    gait:m.priorPace+(m.pace-m.priorPace)*fraction
  }
}

export function ease(n){
  n=Math.max(0,Math.min(1,n))
  return n*n*(3-2*n)
}

export function pulse(t,up,end){
  return ease(t/up)*(1-ease((t-up)/(end-up)))
}

// Both elite smash poses peak at 1.34 s in the original clip. Match the
// marked hit while keeping the follow-through at its original speed.
export function smashAge(m,t){
  const duration=m.releaseAt-m.castAt
  if(!(duration>0))return t-m.castAt
  return t<m.releaseAt?(t-m.castAt)*1.34/duration:1.34+(t-m.releaseAt)
}

// In the local art coordinates an increasing shoulder angle lifts the blade.
// Wind-up, cut and follow-through share one curve with the luminous blade trail.
export function swordPose(m,t){
  const charge=t-m.ultAt, age=t-m.castAt, dash=t-m.dashAt
  const rush=pulse(dash,.045,.29)
  const salute=ease(charge/.37)*(1-ease((charge-1.50)/.22))
  const slam=pulse(charge-1.55,.21,.66)
  const ultimate=ease(charge/.18)*(1-ease((charge-1.81)/.41))
  // The render clock can still be one tick behind when the volley event fires.
  // Retain the previous lift across that boundary and while drawing its trail.
  const wind=ease(((age<.2?age:t-m.readyAt)+.17)/.17)
  const swing=(1-ultimate)*(1-rush)
  const recoil=pulse(age,.16,.43)*swing
  const raise=wind*(age<.20?1-ease(age/.158):1)*swing
  const lift=m.variant?1.36:1.05
  const angle=raise*lift-recoil*.41+salute*1.84-slam*.65+rush*.56
  return {angle,raise,recoil,salute,slam,ultimate,rush}
}
