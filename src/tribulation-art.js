import {TAU,dist,direction,clamp} from './geometry.js'
import {circle,halo,path} from './brush.js'
import {spark} from './enemy-art.js'
import {fork,electricLine} from './ink-art.js'

const {sin,cos,PI}=Math
const gold='#ffcc5e',ivory='#fff5c6',violet='#ca94ff'

// Lightning funnels into the outside of the seal. The angular offsets are
// deterministic so the branches stay frozen when combat is paused.
export function lightningWeb(c,r,t,power,reach=1150){
  const forks=new Path2D(),spokes=new Path2D(),tick=Math.floor(t*9)
  for(let i=0;i<15;i++){
    const a=i*TAU/15+sin(i*17.3)*.13+t*.08,seed=tick*.67+i*5
    const start=r+(1-power)*(22+reach*.05*sin(i*3.77)**2)
    const length=reach-start
    const x=start*cos(a),y=start*sin(a)
    const b=a+.22*cos(i*19),dx=length*cos(b),dy=length*sin(b)
    fork(spokes,x,y,dx,dy,seed,Math.ceil(length/14),.055)
    for(let j=0;j<5;j++){
      const u=.055+j*.134,v=.1+.09*sin(seed+j)**2
      const turn=b+(j%2?1:-1)*(.64+.4*cos(seed+j*4))
      const qx=x+dx*u,qy=y+dy*u
      fork(forks,qx,qy,length*v*cos(turn),length*v*sin(turn),seed+j,12,.122)
    }
  }
  c.save();c.globalCompositeOperation='screen';c.globalAlpha*=.26+.68*power
  electricLine(c,forks,'#9763fe',.89)
  electricLine(c,spokes,'#ac59ff',1.8+power*.82)
  c.restore()
}

export function sealGround(view,m,t){
  const c=view.c,q=m.refuge,r=q.r,p=clamp(1-m.delay/m.duration,0,1)
  c.save();c.translate(q.x,q.y)
  const field=c.createRadialGradient(0,0,r,0,0,620)
  field.addColorStop(0,'#80134488');field.addColorStop(.4,'#540e5380');field.addColorStop(1,'#190638ac')
  c.fillStyle=field
  c.beginPath();c.rect(-2200,-2200,4400,4400);c.arc(0,0,r,0,TAU,true);c.fill('evenodd')
  lightningWeb(c,r+8,t,p**2)
  for(let j=0;j<3;j++){
    const u=(p+j/3)%1
    circle(c,0,0,r+14+420*(1-u),violet+'45',1.8)
  }
  circle(c,0,0,r,'#4b3011cd')
  halo(c,0,0,r*1.69,gold,.58)
  view.ring({x:0,y:0},r*1.08,-t*.64,true)
  circle(c,0,0,r*.48,'#4d290dad')
  c.textAlign='center';c.font='bold '+Math.round(.56*r)+'px Brush,serif'
  c.fillStyle=ivory;c.fillText('生',0,r*.19)
  c.restore()
}

function guide(c,from,to,t){
  const d=dist(from,to)-to.r
  if(d<53)return
  c.save();c.translate(from.x,from.y);c.rotate(direction(from,to))
  for(let i=0;i<3;i++){
    const u=(i/3+t*1.6)%1
    c.save();c.translate(42+(d-45)*u,0)
    c.globalAlpha=.44+.56*sin(u*PI)
    path(c,'M-6 -10L5 0L-6 10L-1 0Z',ivory,'#9c5618',1.4)
    c.restore()
  }
  c.restore()
}

export function sealEdge(c,m,h,t){
  const q=m.refuge,r=q.r,inside=dist(q,h)<=r
  const p=clamp(1-m.delay/m.duration,0,1)
  // The nearest star is brightest. The next two show where to turn.
  for(let i=3;i>0;i--){
    const next=m.route[m.pulse+i]
    if(!next)continue
    const from=m.route[m.pulse+i-1]
    c.save();c.translate(from.x,from.y);c.rotate(direction(from,next))
    const d=dist(from,next)
    c.globalAlpha=1-(i-1)*.26
    c.setLineDash([6,4]);c.lineDashOffset=-t*40
    c.beginPath();c.moveTo(i===1?r:0,0);c.lineTo(d,0)
    c.lineWidth=5;c.strokeStyle='#341431';c.stroke()
    c.strokeStyle='#ffea93';c.lineWidth=2.5;c.stroke()
    spark(c,d,0,21-3*i,gold);c.restore()
  }
  if(!inside)guide(c,h,q,t)
  c.save();c.translate(q.x,q.y)
  const color=inside?'#8cfff1':gold
  circle(c,0,0,r,'#30101a',7)
  circle(c,0,0,r,color,3)
  circle(c,0,0,r+7,color+'83',1.4)
  const a=-PI/2+p*TAU
  c.beginPath();c.arc(0,0,r+6,-PI/2,a)
  c.lineWidth=4;c.strokeStyle=ivory;c.stroke()
  spark(c,(r+6)*cos(a),(r+6)*sin(a),16,ivory)
  for(let j=0;j<8;j++){
    c.rotate(TAU/8)
    c.save();c.translate(r,0)
    path(c,'M-7 0L2 -5L16 0L2 5Z',color,'#7d4b23',1)
    c.restore()
  }
  c.restore()
}

export function skyfall(c,f,u){
  c.save();c.translate(f.x,f.y);c.globalAlpha=1-u
  lightningWeb(c,f.r+10,f.age,.78,f.life>.3?1150:260)
  circle(c,0,0,f.r*(1+.8*u),ivory,5*(1-u))
  halo(c,0,0,f.r*2,gold,.5)
  c.restore()
}
