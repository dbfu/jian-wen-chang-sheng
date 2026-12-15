import {dist,TAU} from './geometry.js'
import {ease,pulse} from './motion.js'
import {circle,halo} from './brush.js'

// Set the travel speed once, even if a distant monster is off screen.
export function waveSweep(hero,mobs,reduced=false){
  const reach=Math.max(490,...mobs.map(e=>dist(hero,e)))+90
  const travel=mobs.length?.46:.32
  const targets=mobs.map(actor=>({actor,at:travel*dist(hero,actor)/reach}))
  return {age:0,reduced,reach,travel,targets,duration:reduced?.26:travel+(mobs.length?.42:.12)}
}

function shockwave(view,h,fx){
  const {c}=view,t=fx.age/fx.travel
  const r=fx.reach*t,fade=1-ease((t-.8)/.54)
  if(!fade||r<1)return
  c.save()
  c.translate(h.x,h.y)
  c.globalCompositeOperation='lighter'
  c.globalAlpha=fade
  const rim=c.createRadialGradient(0,0,r*.72,0,0,r)
  rim.addColorStop(0,'#ffb83700')
  rim.addColorStop(.94,'#ffc05347')
  rim.addColorStop(1,'#ffedab87')
  circle(c,0,0,r,rim)
  view.ring({x:0,y:0},r*1.03,t*.36,true,.52)
  circle(c,0,0,r,'#fff4bd',3)
  circle(c,0,0,r+8,'#ffd17a',1)
  c.restore()
}

// A strip of light rises through the actual pose. Particle paths are seeded
// by the actor so that pausing or resizing doesn't change their positions.
function dissolve(view,e,time,t,reduced){
  const {c}=view,s=e.size,u=ease(t/.29)
  c.save()
  c.translate(e.x,e.y-4)
  if(u<1){
    c.save()
    if(t>0&&!reduced){
      c.beginPath();c.rect(-s,-s,2*s,s*(1.6-u*1.2));c.clip()
    }
    c.globalAlpha=1-u
    const scale=.68+.32*Math.min(1,(time-e.born)*3.3)
    view.actors.draw(e,0,0,s*scale,time,e.motion.pace,e.spirit||t>0)
    c.restore()
  }
  if(t>0&&!reduced){
    c.globalCompositeOperation='lighter'
    const light=pulse(t,.055,.32),y=s*(.48-u*.96)
    halo(c,0,y,s*.8,'#ffb839',light*.84)
    c.fillStyle='#fff2b4'
    c.fillRect(-s*light*.55,y,s*light,2)
    for(let i=0;i<12;i++){
      const v=(t-i*.009)/.32
      if(v<=0||v>=1)continue
      const a=e.seed+i*TAU*.382
      const x=Math.cos(a)*s*(.22+v*.58),py=s*(Math.sin(a)*.28-v*(.55+i%3*.35))
      c.globalAlpha=1-v*v
      halo(c,x,py,10,'#ffbf41',.85)
      c.fillRect(x-1.3,py,2.6,3+v*6)
    }
  }
  c.restore()
}

export function drawSweep(view,w){
  const fx=w.sweep
  if(!fx.reduced)shockwave(view,w.hero,fx)
  for(const {actor,at} of fx.targets){
    const t=fx.reduced?fx.age/fx.duration*.29:fx.age-at
    if(t<.42)dissolve(view,actor,w.time,t,fx.reduced)
  }
}
