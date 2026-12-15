import {schoolById} from './schools.js'
import {Actors} from './actors.js'
import {buffer,halo,circle,path} from './brush.js'
import {TAU} from './geometry.js'
import {ease,pulse} from './motion.js'

// Draw the complete pose before tinting, so overlapping sleeves and hair
// don't turn into white spots when a translucent character fades away.
export class EchoArt {
  constructor(rigs){
    this.pose=buffer(288)
    this.edge=buffer(288)
    this.actors=new Actors(this.pose,rigs,halo)
  }
  figure(c,unit,t,trace){
    const pose=this.pose,edge=this.edge
    pose.clearRect(0,0,288,288)
    this.actors.draw(unit,144,144,216,t,unit.motion.pace,true)
    pose.save()
    pose.globalCompositeOperation='source-atop'
    const ink=pose.createLinearGradient(0,44,0,251)
    const path=schoolById(unit.motion.school)
    const accent=path&&path.id!=='swords'?path.color:null
    ink.addColorStop(0,accent?path.sky+'84':trace?'#06cdb493':'#7040d284')
    ink.addColorStop(.6,accent?accent+'98':trace?'#00bbbdba':'#7334c8a6')
    ink.addColorStop(1,accent|| (trace?'#93fffa':'#efccff'))
    pose.fillStyle=ink;pose.fillRect(0,0,288,288)
    pose.restore()
    edge.save()
    edge.globalCompositeOperation='copy';edge.drawImage(pose.canvas,0,0)
    edge.globalCompositeOperation='source-in'
    edge.fillStyle=accent||(trace?'#adfff7':'#f1dcff');edge.fillRect(0,0,288,288)
    edge.restore()
    pose.save();pose.globalCompositeOperation='destination-over'
    if(trace)pose.drawImage(edge.canvas,3*unit.motion.face,0)
    else for(const [x,y] of [[0,4],[0,-4],[4,0],[-4,0]])pose.drawImage(edge.canvas,x,y)
    pose.restore()
    c.drawImage(pose.canvas,-72,-72,144,144)
  }
  trace(c,f){
    c.save();c.translate(f.x,f.y-6)
    c.globalAlpha=.62*(1-f.age/f.life)**1.4
    halo(c,0,0,72,f.color,.57)
    this.figure(c,f.actor,f.poseTime,true)
    c.restore()
  }
  // The two projections meet on the damage frame and fade on the far side.
  // They are poses only, with no collision bodies or locks for player spells.
  foxPair(c,m,age){
    if(age>.24)return
    const along=m.length*(1-2*ease((age+.16)/.32))
    const x=Math.cos(m.a),y=Math.sin(m.a),fade=1-ease(age/.24)
    for(const side of [-1,1]){
      const face=side*(x>=0?-1:1)
      const fox={skin:m.source.skin,type:5,seed:side,timer:2,
        motion:{face,pace:0,speed:0,turnAt:-10,hitAt:-10,castAt:-m.duration,releaseAt:0,leapAt:-10}}
      c.save()
      c.translate(m.x+side*x*along,m.y+side*y*along-10)
      c.globalAlpha*=.86*fade
      halo(c,0,0,84,'#45acff',.8)
      c.rotate(-face*side*y*.28)
      c.scale(1.16,1.16)
      this.figure(c,fox,age,true)
      c.restore()
    }
  }
  shadow(c,s,t){
    const age=Math.max(0,t-s.born),fade=ease((age-2)/.4)
    const appear=ease(age/.16),cast=pulse(t-s.motion.castAt,.08,.32)
    c.save();c.translate(s.x,s.y)
    c.globalAlpha=(.5+appear*.5)*(1-fade)
    c.save();c.translate(0,9);c.scale(1,.37)
    circle(c,0,0,56,'#30166bcb')
    circle(c,0,0,55,'#b996ff',4)
    circle(c,0,0,44,'#e9cdff',1.8)
    c.rotate(t*1.9)
    for(let i=0;i<6;i++){
      c.rotate(TAU/6)
      path(c,'M41 0L53 -6L66 0L53 6Z','#e0bdff')
    }
    c.restore()
    const y=-47+Math.cos(age*5)*4-13*fade+16*(1-appear)
    halo(c,0,y,100,'#6526ff',.84)
    for(let i=0;i<10;i++){
      const v=(age*1.17+i*.47)%1
      const x=Math.cos(i*2.4+v*1.8)*(39+v*16)
      c.save();c.translate(x,11-v*106)
      c.scale(1+fade,Math.sin(v*Math.PI)*(1+fade))
      path(c,'M0 -10L2 0L0 5L-2 0Z','#f5ceff')
      c.restore()
    }
    if(s.block)circle(c,0,0,44,'#9adfff',3)
    c.save();c.translate(0,y)
    c.globalAlpha*=1-fade
    this.figure(c,s,t,false)
    if(cast>0){
      c.globalAlpha*=cast
      c.scale(s.motion.face,1)
      c.rotate((t-s.motion.castAt)*4-1.08)
      path(c,'M-24 -66Q121 -18 36 54Q95 -20 -24 -66Z','#c98aff','#fff1ff',2)
    }
    c.restore()
    c.restore()
  }
}

export function shadowBlade(c,d,u){
  const x=d*Math.min(1,u*1.75)
  c.save()
  c.globalCompositeOperation='source-over'
  c.fillStyle='#6434beab';c.fillRect(0,-4,d,8)
  c.fillStyle='#f3dcff';c.fillRect(0,-1,d,2)
  c.translate(x,0)
  halo(c,0,0,55,'#bf5aff',.88)
  path(c,'M-61 0L-8 -9L44 0L-8 9Z','#983bfd','#f4defd',2)
  path(c,'M-47 0L-5 -4L39 0L-5 4Z','#ffffff')
  path(c,'M-29 -15L-5 0L-29 15L-18 0Z','#f9daff')
  c.restore()
}
