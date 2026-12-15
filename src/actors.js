import {drawGuardian} from './guardian-frames.js'
import {drawAvatar} from './avatars.js'
import {beast} from './beasts.js'
import {ease, pulse, smashAge, swordPose} from './motion.js'
import {buffer,releaseCanvas} from './brush.js'

const {sin,cos,PI}=Math
const tau=2*PI
const turn=(c,x,y,a)=>{
  c.translate(x,y);c.rotate(a);c.translate(-x,-y)
}

// Only units actually taking a hit need the second copy of each limb.
function flashLayer(p){
  if(p.light!==undefined)return p.light
  const c=buffer(p.base.width,p.base.height)
  if(!c)return p.light=null
  c.drawImage(p.base,0,0)
  c.globalCompositeOperation='source-in'
  c.fillStyle='#fff7d1'
  c.fillRect(0,0,c.canvas.width,c.canvas.height)
  return p.light=c.canvas
}
export function releaseFlashes(rig){
  for(const p of Object.values(rig)){
    if(!p?.base)continue
    releaseCanvas(p.light)
    releaseCanvas(p.lightBuffer?.canvas)
    delete p.light
    delete p.lightBuffer
    delete p.flashTime
    p.lit=false
  }
}

// An area hit lights many identical pieces at the exact same instant.
// Combine the original textures once per shared flash, before the individual
// joint transforms. Keep one full-size surface per piece, never per enemy.
function litPiece(p,flash,t){
  if(p.flashTime!==t){
    p.flashTime=t
    p.cachedFlash=flash
    p.lit=false
    return
  }
  // Never rewrite a canvas already used by a draw in this frame.
  if(p.cachedFlash!==flash)return
  if(!p.lit){
    // A flash is optional. If a WebView refuses another canvas, draw the
    // existing base and light layers separately instead of losing the frame.
    if(p.lightBuffer===undefined)p.lightBuffer=buffer(p.base.width,p.base.height)
    const b=p.lightBuffer
    if(!b)return
    b.globalCompositeOperation='copy';b.globalAlpha=1
    b.drawImage(p.base,0,0)
    b.globalCompositeOperation='source-over';b.globalAlpha=flash
    b.drawImage(p.light,0,0)
    p.lit=true
  }
  return p.lightBuffer.canvas
}

// Each piece rotates around a joint in its parent's rest coordinates. Connectors
// provide the cloth, fur or armor that is occluded in the original resting pose.
export class Actors{
  constructor(c,rigs,halo){
    this.c=c
    this.rigs=rigs
    this.halo=halo
  }
  part(name,angle=0,dx=0,dy=0){
    const p=this.rig[name],c=this.c
    c.save();c.translate(p.px+dx,p.py+dy)
    if(angle)c.rotate(angle)
    const light=this.flash>.01&&flashLayer(p)
    const lit=light&&this.shareFlash&&litPiece(p,this.flash,this.time)
    c.drawImage(lit||p.base,p.x,p.y,p.width,p.height)
    if(light&&!lit){
      c.globalAlpha*=this.flash
      c.drawImage(light,p.x,p.y,p.width,p.height)
    }
    c.restore()
  }
  joint(x,y,rx,ry,a,color){
    const c=this.c
    c.beginPath();c.ellipse(x,y,rx,ry,a,0,tau)
    c.fillStyle=color;c.fill()
    if(this.flash>.01){
      c.save();c.globalAlpha*=this.flash;c.fillStyle='#fff7d1';c.fill();c.restore()
    }
  }
  glow(x,y,r,color,alpha){
    const c=this.c
    c.save();c.globalCompositeOperation='lighter'
    this.halo(c,x,y,r,color,alpha)
    c.restore()
  }
  // Hold the detailed illustration while it fills the screen. Hand off to
  // the real actor only near the end of the descent, at battle scale.
  portrait(unit,x,y,size,t,land=0,boss=null){
    const c=this.c,art=this.rigs[unit.skin].portrait
    const mix=art?1-ease((land-.62)/.28):0
    if(mix<1){
      c.save()
      c.globalAlpha*=1-mix
      if(art&&boss)this.draw(boss,x,y,size,0,0)
      else this.draw(unit,x,y,size,t,0)
      c.restore()
    }
    if(!mix)return
    const phase=2.7*t+unit.seed
    c.save()
    c.globalAlpha*=mix
    c.imageSmoothingQuality='high'
    c.translate(x,y+size*.023*Math.sin(phase)*mix)
    c.scale(-unit.motion.face,1)
    c.rotate(.018*Math.cos(phase)*mix)
    c.drawImage(art,-size/2,-size/2,size,size)
    c.restore()
  }
  draw(unit,x,y,size,t,gait,ghost=false){
    const c=this.c,m=unit.motion,skin=unit.skin||unit.type||0
    const index=this.rigs[skin]?.proxy??skin
    this.rig=index===0&&m.school&&m.school!=='swords'?this.rigs[m.school]:this.rigs[index]
    this.rig=this.rig.hdParts??this.rig
    this.flash=ghost ? .34 : Math.min(.71,Math.max(0,1-(t-m.hitAt)/.134)*.71)
    this.time=t
    this.shareFlash=unit.mob&&this.flash>.01&&!ghost&&c.globalAlpha===1&&c.globalCompositeOperation==='source-over'
    const impact=pulse(t-m.hitAt,.044,.23)
    const twist=pulse(t-m.turnAt,.052,.16)
    const phase=unit.seed||0
    c.save()
    c.imageSmoothingQuality='high'
    c.translate(x,y)
    const striking=m.school==='body'&&t-m.moveAt<.23&&t-m.dashAt>.15
    const casting=(m.school==='frost'&&t-m.spellAt<.26||m.school==='phoenix'&&t-m.moveAt<.26)&&t-m.dashAt>.15
    const face=striking?m.punchFace:casting?m.castFace:m.face
    c.scale(-face*size/512,size/512)
    c.translate(-256,-256)
    if(this.rig.sheet){
      drawGuardian(c,this.rig,unit,t,this.flash)
      c.restore()
      return
    }
    c.translate(impact*(unit.type>=4?10:26),-impact*16+twist*8)
    turn(c,256,248,.11*impact-.064*twist)
    switch(index){
      case 0:if(m.school&&m.school!=='swords')drawAvatar(this,m,t,gait,ghost);else this.hero(m,t,gait,ghost);break
      case 1:this.wolf(m,t,gait);break
      case 2:this.mage(unit,t,phase,ghost);break
      case 3:this.wisp(m,t,phase,ghost);break
      case 4:this.guardian(m,t,gait,ghost);break
      case 5:this.dragon(unit,t,phase,ghost);break
      default:
        if(index<=15)beast.call(this,unit,t,gait,ghost,index)
        else{
          // The roc and leviathan draw their wings or fins back before release.
          const age=t-m.castAt,lead=.5*(unit.warningScale??1)
          const wind=unit.stun>0?0:ease(1-unit.timer/lead)+1-ease(age/.16)
          const attack=pulse(age,.32,1.14)-.85*wind,lift=sin(t*3+phase)
          const flap=index===30?.12:.08
          c.translate(-19*attack,14*lift-15*attack)
          turn(c,256,255,.04*lift-.09*attack)
          this.part('limb1',flap*lift+.13*attack)
          this.part('body')
          this.part('limb0',-flap*lift-.14*attack)
        }
    }
    c.restore()
  }
  hero(m,t,gait,ghost){
    const c=this.c,pose=swordPose(m,t)
    const {raise,recoil,salute,slam,ultimate,rush}=pose
    const run=m.speed,breath=sin(3.45*t),wind=sin(t*6.4+gait*.32)
    const float=14*breath+run*9*sin(gait*.72)
    const pitch=-run*.14-recoil*.18+raise*.06+salute*.12-slam*.22-rush*.36
    c.translate(-15*recoil-17*rush, float-46*salute+17*slam-11*run)
    turn(c,280,252,pitch)
    const billow=.084*wind+.29*run+.38*rush+.11*salute-.16*m.vertical*run

    // Rear leg, foreground boot, hem and the narrow jade sash lag behind the waist.
    this.joint(264,326,45,89,.69,'#aba1a4')
    this.part('sash',-.14*sin(t*7)-.3*run-.16*rush)
    this.part('train',-.1*cos(5*t)-.26*run-.21*rush+.1*m.vertical)
    c.save()
    turn(c,294,275,-billow+run*.077*sin(gait))
    this.joint(211,411,24,32,.55,'#c9bfb6')
    this.part('boot',-.085*breath-.22*run*sin(gait-.5)-.15*rush)
    this.part('robe')
    c.restore()
    this.joint(308,268,38,34,.13,'#175d59')
    this.joint(339,203,40,31,-.5,'#d7c6ab')
    this.joint(280,161,27,24,.1,'#5a2620')
    this.joint(224,187,37,27,.4,'#af8556')
    this.part('palm',-.13*breath-.22*raise+.22*recoil-.57*salute+.57*slam-.2*run)
    this.part('body')
    this.cloth(t,run,rush,ultimate,m.vertical)

    // Face stays level through a bank; the tied hair trails behind.
    c.save()
    turn(c,285,156,-pitch*.56+breath*.051-.067*raise+.12*salute)
    this.part('hair',.125*wind-.23*run-.16*rush+.1*m.vertical)
    this.part('head')
    c.restore()
    this.part('scarf',.11*sin(7*t+.4)+.31*run+.16*rush-.25*salute-.19*m.vertical)

    const base=.045*breath+run*.14*sin(gait+.4)
    if(!ghost)this.slash(m,t,pose,base)
    this.part('sword',pose.angle+base)
    if(!ghost){
      c.save()
      turn(c,220,193,pose.angle+base)
      this.glow(22,314,40+29*raise+45*salute,ultimate>.3?'#ffca41':'#1bffec',.75)
      if(salute>.2)this.glow(119,256,96,'#ffb648',salute*.68)
      c.restore()
    }
  }
  cloth(t,run,rush,ultimate,vertical){
    // Two tapered strands with travelling folds drawn from the knot.
    const c=this.c
    for(let k=0;k<2;k++){
      const length=154+run*108+rush*90+k*37
      const edge=new Path2D()
      for(const side of [1,-1]){
        for(let j=0;j<=14;j++){
          const u=side>0?j/14:1-j/14
          const wave=sin(u*6.7-t*7+k*.68)
          const x=321+length*u
          const y=180+u*(-92+run*90-vertical*75-ultimate*64+wave*38+34*k)
          edge.lineTo(x,y+side*(17-8*k)*(1-u*.86))
        }
      }
      edge.closePath()
      c.fillStyle=k?'#da4c22':'#a20f1e';c.fill(edge)
      c.strokeStyle='#efa83f';c.lineWidth=1.8;c.stroke(edge)
    }
  }
  slash(m,t,pose,base){
    const elapsed=t-m.castAt,final=t-m.ultAt-1.50
    const isGold=pose.ultimate>.1
    const age=isGold?final:elapsed
    if(age<0||age>.33||pose.rush>.65)return
    const c=this.c
    c.save();c.translate(220,193);c.rotate(2.595+base)
    c.globalCompositeOperation='lighter'
    c.globalAlpha*=pulse(age,.075,.33)
    const front=pose.angle,back=swordPose(m,t-Math.min(.135,age)).angle
    if(back>front+.02){
      const grad=c.createRadialGradient(0,0,124,0,0,269)
      grad.addColorStop(0,'#ffffff00')
      grad.addColorStop(.72,isGold?'#ff9d1944':'#11e2ce55')
      grad.addColorStop(.91,isGold?'#ffd450d9':'#3bffebbb')
      grad.addColorStop(1,'#ffffff00')
      c.beginPath();c.moveTo(0,0);c.arc(0,0,269,front,back);c.closePath()
      c.fillStyle=grad;c.fill()
      c.lineWidth=6;c.strokeStyle='#fffedb'
      c.beginPath();c.arc(0,0,252,front,back);c.stroke()
      c.lineWidth=2.1;c.beginPath();c.arc(0,0,277,front+.08,back+.08);c.stroke()
    }
    c.restore()
  }
  wolf(m,t,g){
    const c=this.c
    const run=m.speed,leap=pulse(t-m.leapAt,.155,.445)
    const reach=sin(g)*run,up=cos(g)*run
    const fore=.64*reach+.49*leap
    c.translate(-leap*29,9*up-21*run*Math.max(0,up)-leap*44)
    turn(c,246,203,.085*up-.116*leap)
    this.part('tail',sin(g-.64)*.19+.14*sin(t*5)+leap*.15)
    this.joint(367,176,46,28,.3,'#3c253c')
    this.part('back',-.51*reach-.32*leap)
    this.joint(144,286,26,54,.63,'#38233a')
    this.part('foot',-.55*reach+.28*leap,-4,10*up)
    this.joint(177,218,83,65,.1,'#43192e')
    this.joint(244,221,54,67,.38,'#482238')
    this.part('body')
    this.part('head',.095*up+.095*leap,-leap*24,-8*up)
    c.save()
    turn(c,270,212,fore)
    this.joint(248,290,30,42,.48,'#54344c')
    this.part('paw',-.33*Math.max(0,-up)-.19*reach+.17*leap)
    this.part('arm')
    c.restore()
  }
  mage(unit,t,phase,ghost){
    const c=this.c,m=unit.motion
    const hover=sin(t*4+phase)
    const gather=ease(1-unit.timer/.62)+1-ease((t-m.castAt)/.15)
    const throwPower=pulse(t-m.castAt,.136,.55)
    c.translate(-18*throwPower,hover*26-gather*19)
    turn(c,233,244,.055*hover+.11*gather-.16*throwPower)
    this.part('stream',sin(t*4.2+phase)*.19)
    this.joint(232,263,52,36,0,'#432454')
    this.joint(199,176,59,30,0,'#321d46')
    this.part('skirt',sin(t*4.5+phase-1)*.17-.25*m.speed)
    for(const side of [-1,1]){
      c.save()
      const left=side===-1
      const x=left?147:317,y=left?231:195
      this.joint(x,y,32,28,.27,'#472856')
      turn(c,x,y,-side*(.55*gather+.14*sin(t*4.3+phase+side)-.32*throwPower))
      this.part(left?'left':'right',0,side*throwPower*24,0)
      if(!ghost){
        const px=(left?59:410)+side*throwPower*24,py=left?223:179
        this.glow(px,py,52+57*gather,'#d049ff',.39+gather*.4)
        this.glow(px,py,20+24*gather,'#fff3ff',.21+gather*.46)
      }
      c.restore()
    }
    this.part('body')
    this.part('head',.07*hover+.15*gather-.18*throwPower)
  }
  wisp(m,t,phase,ghost){
    const c=this.c
    const sway=sin(t*6+phase),lunge=pulse(t-m.leapAt,.16,.41)
    const wave=sin(t*7+phase-1.25)
    c.translate(-lunge*38,24*sway-lunge*22)
    turn(c,214,202,.088*sway-.12*m.speed-.17*lunge)
    this.joint(259,272,44,45,.55,'#096966')
    this.part('tail',.33*wave-.44*m.speed)
    this.part('flame',-.22*wave+.32*m.speed)
    this.joint(159,194,36,36,0,'#12484c')
    this.joint(311,184,42,33,0,'#163a41')
    this.part('left',-.24*wave+.53*lunge)
    this.part('right',.28*wave+.58*lunge)
    this.part('body')
    this.part('head',-.068*sway,-lunge*10,0)
    if(!ghost){
      this.glow(194,182,36,'#18fce7',.7+.27*wave)
      this.glow(221,334,108,'#00e8d7',.28)
    }
  }
  guardian(m,t,g,ghost){
    const c=this.c,age=smashAge(m,t)
    // The stone fist lands when its red ground warning expires.
    const lift=ease(age/.86)*(1-ease((age-1.13)/.21))
    const slam=pulse(age-1.17,.17,.62)
    const walk=m.speed*(1-lift)*(1-slam),step=sin(g)*walk
    const weight=Math.abs(cos(g))*walk
    c.translate(-slam*28,24*weight-23*lift+slam*37)
    turn(c,254,276,step*.085+lift*.135-slam*.15)
    this.joint(236,290,54,44,.12,'#5f4231')
    this.joint(325,305,43,37,.6,'#563334')
    this.part('knee',.42*step- .29*lift,0,-34*Math.max(0,step))
    this.part('leg',-.38*step+.26*lift,0,26*Math.min(0,step))
    this.part('belt',.057*sin(t*6)+.21*slam)
    this.joint(367,126,43,41,.28,'#553930')
    this.part('other',.27*step-.65*lift+.35*slam)
    this.joint(155,157,71,54,.2,'#4c3129')
    this.part('body')
    this.part('head',-.07*step+.16*lift-.14*slam,0,8*sin(t*3.8))
    c.save()
    this.joint(98,184,52,47,0,'#634434')
    turn(c,102,180,-.28*step+1.22*lift-.28*slam)
    this.part('arm')
    this.joint(79,299,42,35,0,'#563736')
    this.part('fist',.39*lift+.15*step)
    if(!ghost)this.glow(74,367,113,'#ff7205',.17+.81*lift)
    c.restore()
  }
  dragon(unit,t,phase,ghost){
    const c=this.c,m=unit.motion
    const wave=3.23*t+phase,age=t-m.castAt
    const drawBreath=ease(1-unit.timer/(.72*(unit.warningScale??1)))+1-ease(age/.24)
    const roar=pulse(age,.16,.71)
    c.translate(-16*roar,15*sin(wave)-21*drawBreath)
    turn(c,275,233,.072*cos(wave)+drawBreath*.056-roar*.088)
    this.part('far',sin(wave+.3)*.16)
    this.part('fin',.18*sin(wave-1.1))
    this.joint(146,370,40,34,0,'#811528')
    c.save()
    turn(c,144,372,.144*sin(wave-1.4))
    this.part('tail')
    this.joint(382,389,16,16,.5,'#741628')
    this.part('tip',.29*sin(wave-2.4))
    c.restore()
    this.joint(279,122,74,33,-.4,'#eddcd0')
    this.part('body')
    this.part('claw',sin(wave-.46)*.17+.43*roar)
    c.save()
    turn(c,284,121,.133*sin(wave+.25)+.226*drawBreath-.093*roar)
    this.part('jaw',-.1*cos(wave)-.34*roar)
    this.part('head')
    if(!ghost){
      this.glow(147,164,22,'#ff5c13',.94)
      this.glow(130,204,36+64*drawBreath+60*roar,'#ff4109',.25+drawBreath*.59+roar*.61)
      this.glow(130,204,48,'#ffe975',drawBreath*.87+roar*.43)
    }
    c.restore()
  }
}
