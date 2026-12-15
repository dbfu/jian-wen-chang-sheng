import {summitArt} from './summit-art.js'
import {summitPose,drape} from './summit-motion.js'

const {cos,sin,PI}=Math
const turn=(c,x,y,angle)=>{
  c.translate(x,y);c.rotate(angle);c.translate(-x,-y)
}
function part(c,p){
  c.drawImage(p.sheet,p.x,p.y)
}

// Each projected link supplies a local tangent for the fabric between two
// ribs. A reflected border provides more fabric beyond the right crop.
function silk(c,p,pose,bend,delay,offset){
  const n=Math.ceil(p.w/9),stride=p.w/n
  const ribs=drape(p.w,n,pose,bend,delay,offset)
  for(let i=0;i<n;i++){
    const a=ribs[i],b=ribs[i+1]
    const start=i*stride,w=Math.min(stride+.65,p.w-start)
    c.save()
    c.translate(p.x+a.x,p.y+a.y)
    c.transform((b.x-a.x)/stride,(b.y-a.y)/stride,0,1,0,0)
    c.drawImage(p.sheet,start,0,w,p.h,0,0,w,p.h)
    if(p.x+p.w===1672&&i===n-1){
      c.translate(stride-.3,0)
      c.scale(-1,1)
      c.drawImage(p.sheet,p.w-32,0,32,p.h,-32,0,32,p.h)
    }
    c.restore()
  }
}

function bloom(c,x,y,w,h,color){
  c.save()
  c.translate(x,y);c.scale(w,h)
  const g=c.createRadialGradient(0,0,0,0,0,1)
  g.addColorStop(0,color);g.addColorStop(1,color.slice(0,7)+'00')
  c.fillStyle=g;c.fillRect(-1,-1,2,2)
  c.restore()
}

// A jade pendant trails the hilt, swinging back toward the vertical.
function pendant(c,pose){
  c.save()
  c.translate(1099,483)
  const sway=.15*sin(3*pose.phase-.7)+.12*pose.lift
  c.rotate(sway-.68*(pose.shoulder+pose.elbow+pose.wrist))
  c.strokeStyle='#6d5338ab';c.lineWidth=.78
  c.beginPath();c.moveTo(0,0)
  for(let i=1;i<=9;i++){
    const x=2.4*sin(i*.49-pose.phase*3)-i*1.1
    c.lineTo(x,i*8);c.stroke()
    c.fillStyle=i===4?'#86c5af':'#c5ab76'
    c.beginPath()
    c.ellipse(x,i*8,i===4?3:1.18,i===4?4.1:1.96,0,0,2*PI)
    c.fill();c.stroke();c.beginPath();c.moveTo(x,i*8)
  }
  c.restore()
}

// Wind the light around the blade on an oblique orbit. The ribbon tapers
// where the light turns behind the blade and brightens along the front.
function current(c,phase,flash,k){
  const spread=(32+30*flash)*(k===2?.7:1)
  const trace=new Path2D()
  const count=80
  for(const edge of [-1,1]){
    for(let i=0;i<=count;i++){
      const u=edge<0?i/count:1-i/count
      const a=u*(k===2?7:9.6)-phase*(k===2?5:4)+[0,.24,3.8][k]
      const r=sin(u*PI)*spread
      const x=275*u+r*cos(a)*.97
      const width=sin(u*PI)**2*(.55+.45*cos(a))*(k===0?3.2:1.15)
      trace.lineTo(x,r*sin(a)+width*edge)
    }
  }
  c.globalAlpha=(.36+.52*flash)*(k===0?1:.77)
  c.fillStyle=k===1?'#feffb8':'#65ffda'
  c.fill(trace)
  c.strokeStyle='#abffde';c.lineWidth=.45;c.stroke(trace)
}

function blade(c,pose,depth){
  const {phase,flash}=pose
  c.save()
  c.translate(1064,504)
  c.rotate(Math.atan2(242,-146))
  // In the narrower portrait composition the tip swings toward the
  // viewer as the wrist lifts, foreshortening the blade about its guard.
  c.scale(Math.cos(depth*pose.lift),1)
  c.globalCompositeOperation='lighter'
  c.globalAlpha=.68
  bloom(c,144,0,183,23+26*flash,'#34f6bf')
  for(let k=0;k<3;k++)current(c,phase,flash,k)
  c.globalAlpha=1
  c.beginPath();c.moveTo(0,-4);c.lineTo(241,-2.6)
  c.lineTo(283,0);c.lineTo(241,2.6);c.lineTo(0,4);c.closePath()
  c.fillStyle='#9dffeb';c.fill()
  c.beginPath();c.moveTo(0,0);c.lineTo(281,0)
  c.strokeStyle='#fffff7';c.lineWidth=2.85;c.stroke()
  const glint=(phase/PI+.06)%1
  const x=22+247*glint
  c.globalAlpha=(.34+flash*.65)*Math.min(1,8*glint,8*(1-glint))
  bloom(c,x,0,45,6,'#fffed1')
  bloom(c,x,0,3,23,'#ffffe4')
  c.globalAlpha=.34+flash*.65
  bloom(c,277,0,25+34*flash,10+34*flash,'#54ffe3')
  c.save()
  c.translate(281,0);c.rotate(phase*.5)
  c.globalAlpha=flash**3
  bloom(c,0,0,32,2.4,'#fffab7')
  bloom(c,0,0,2.4,32,'#fffab7')
  c.restore()
  for(let i=0;i<24;i++){
    const u=(i*.618+phase*3/(2*PI))%1
    const y=sin(i*88+u*4)*(8+34*u+26*flash)
    c.globalAlpha=sin(PI*u)*(.5+.5*flash)
    c.fillStyle=i%3?'#91ffe9':'#ffe99a'
    c.beginPath();c.arc(32+u*253,y,.65+i%4*.35,0,PI*2);c.fill()
  }
  c.restore()
}

function arm(c,art,pose,depth){
  c.save()
  turn(c,1164,260,pose.shoulder)
  c.save()
  turn(c,1136,354,pose.elbow)
  part(c,art.forearm)
  turn(c,1108,432,pose.wrist)
  blade(c,pose,depth);pendant(c,pose);part(c,art.grip)
  c.restore()
  part(c,art.sleeve)
  c.restore()
}

export function paintImmortal(c,art,pose,depth=0){
  const {phase,breath,heave,lean,nod,flash}=pose
  c.clearRect(672,0,1000,941)
  c.save()
  c.translate(1196,767);c.scale(1,.18)
  bloom(c,0,0,179,132,'#080c15d6')
  bloom(c,-78,40,58,62,'#080c15c7')
  bloom(c,74,9,46,71,'#080c15c7')
  c.restore()
  silk(c,art.train,pose,.22,6.9,.3)
  part(c,art.legs)
  silk(c,art.robe,pose,.124,5.6,-.3)
  silk(c,art.fold,pose,.165,7.1,.81)
  c.save()
  // The pelvis is the root. Chest lift falls off at the belt.
  turn(c,1223,347,lean)
  c.translate(0,347);c.scale(1,1-heave/116);c.translate(0,-347)
  part(c,art.torso)
  // Undo chest extension around the collar; the rest of the skeleton is rigid.
  c.translate(0,231);c.scale(1,1/(1-heave/116));c.translate(0,-231)
  arm(c,art,pose,depth)
  silk(c,art.scarf,pose,.27,6.6,.35)
  turn(c,1203,218,nod)
  part(c,art.head)
  silk(c,art.tie,pose,.244,7.9,.16)
  silk(c,art.knot,pose,.235,7.3,1.17)
  silk(c,art.hair,pose,.18,5.4,-.08)
  c.globalCompositeOperation='lighter'
  c.globalAlpha=.1+.16*flash+.04*breath
  bloom(c,1214,153,19+4*sin(phase*4),12,'#ffcf56')
  c.restore()
}

export function summit(root,images){
  const canvas=root.querySelector('canvas'),button=root.querySelector('button')
  const c=canvas.getContext('2d')
  let art,calledAt=-Infinity,clock=0,previous
  const reduced=matchMedia('(prefers-reduced-motion: reduce)')
  c.translate(-672,0)
  try{
    art=summitArt(images.heaven)
    paintImmortal(c,art,summitPose(0,-Infinity,!reduced.matches))
    root.classList.add('animated')
    button.hidden=false
  }catch(error){
    console.warn('首页动画加载失败，保留静态原画',error)
    return ()=>{}
  }
  button.addEventListener('click',()=>{
    if(clock-calledAt>=2.8)calledAt=clock
  })
  return now=>{
    const delta=previous===undefined?0:Math.min(.075,now-previous)
    previous=now
    if(document.hidden)return
    if(reduced.matches&&clock-calledAt>2.8)return
    clock+=delta
    const depth=Math.max(0,Math.min(.76,(.605-innerWidth/innerHeight)*4.7))
    paintImmortal(c,art,summitPose(clock,calledAt,!reduced.matches),depth)
  }
}
