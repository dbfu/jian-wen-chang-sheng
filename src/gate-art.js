import {TAU,point,direction,clamp} from './geometry.js'
import {circle,halo,path} from './brush.js'
import {gateLight,spark} from './enemy-art.js'
import {warningProgress} from './danger-art.js'
import {gateIntroDuration} from './gate-combos.js'
import {ease} from './motion.js'

const {sin,cos,PI}=Math
const gold='#ffc863',ivory='#fff2ce'

// Leave only a thin dormant stroke. The actual hit contour is drawn by
// dangerGround and dangerEdge from the same segment when the blade returns.
function trace(c,p,red,t){
  c.save();c.translate(p.x,p.y);c.rotate(p.a)
  const size=p.length,color=red?'#ff2442':gold
  const g=c.createLinearGradient(0,-13,0,13)
  g.addColorStop(0,color+'00');g.addColorStop(.5,color+'b5');g.addColorStop(1,color+'00')
  c.fillStyle=g;c.fillRect(-size,-13,size*2,26)
  c.fillStyle=red?'#ff3444':ivory
  c.fillRect(-size,-1,size*2,2)
  for(let x=-size+(t*96)%64;x<size;x+=64){
    spark(c,x,0,red?15:7,color)
  }
  c.restore()
}
function iceWall(view,m,t){
  const c=view.c
  c.save();c.translate(m.x,m.y);c.rotate(m.a)
  c.fillStyle='#531872c9'
  c.fillRect(-m.length,-m.r,m.length*2,m.r*2)
  c.strokeStyle='#ff5769';c.lineWidth=3
  c.strokeRect(-m.length,-m.r,m.length*2,m.r*2)
  for(let i=0;i<11;i++){
    const x=(i-5)*46
    gateLight(c,view.art,'peaks',x,0,72,2*m.r,.8+.18*sin(i+7*t))
  }
  c.restore()
}
function shade(view,w,cue,p,i,t){
  const {c,actors}=view,e=w.boss
  const mark=w.marks.find(m=>m.shade===i||m.replay===i)
  const active=mark&&warningProgress(mark,'gate')!==null
  const m={...e.motion,face:w.hero.x>p.x?1:-1,castAt:active?cue.born:-10,
    releaseAt:active?w.time+mark.delay:-10,previousRelease:-10,moving:0}
  c.save()
  halo(c,p.x,p.y,124,active?'#ff3453':'#bc76ff',active?.85:.44)
  c.globalAlpha=active?.79:.38
  actors.draw({...e,motion:m,timer:2},p.x,p.y,e.size*.77,t,0,true)
  if(active){
    c.globalAlpha=1
    spark(c,p.x,p.y-69,28+7*sin(t*25),ivory)
    gateLight(c,view.art,'sword',p.x,p.y-62,127,44,1,mark.a)
  }
  c.restore()
}
export function gateGround(view,w,t){
  const {c}=view,e=w.boss,combo=e.combo
  if(w.gateTrial){
    const age=t-w.gateTrial.start
    c.save()
    c.fillStyle='#0f061cc2';c.globalAlpha=ease(age/.45)*(combo ? .65 : 1)
    c.fillRect(-1500,-1500,3000,3000)
    if(!combo){
      view.ring(e,171,t*.42,true,.76)
      for(let j=0;j<9;j++){
        const a=j*TAU/9+t*.61
        const p=point(e,a,147+80*(1-ease((age-j*.07)/.44)))
        halo(c,p.x,p.y,58,gold,.72)
        view.blade(p.x,p.y,a-PI,93,true)
      }
    }
    c.restore()
  }
  if(!combo)return
  for(const wall of combo.walls??[])iceWall(view,wall,t)
  for(const [i,p] of combo.paths.entries()){
    if(combo.final&&combo.step>0)continue
    if(w.marks.some(m=>m.kind==='swoop'&&m.from===p.from))continue
    if(combo.recalling&&(combo.step>5||i===0&&combo.step>4))continue
    const red=w.marks.some(m=>m.replay===i&&warningProgress(m,'gate')!==null)
    trace(c,p,red,t)
  }
  for(const [i,p] of (combo.shades??[]).entries())shade(view,w,combo,p,i,t)
  for(const m of w.marks){
    if(!m.fromBoss)continue
    const progress=warningProgress(m,'gate')
    if(progress===null)continue
    if(m.great)view.blade(m.x,m.y-104-310*(1-progress**3),PI/2,258,true)
    if(m.spin){
      c.save();c.translate(m.x,m.y);c.rotate(m.a-m.spin*PI/4*(1-ease(progress)))
      for(let i=0;i<4;i++){
        c.rotate(PI/2)
        gateLight(c,view.art,'sword',124,0,191,38,.82)
      }
      c.restore()
    }
    if(m.shrink)circle(c,m.x,m.y,m.r+136*(1-progress),'#ff986eaf',3)
    if(m.flank){
      const p=point(m,m.a+PI/2,m.flank*64*(1-progress))
      for(const side of [-1,1]){
        const q=point(p,m.a,side*88)
        gateLight(c,view.art,'sword',q.x,q.y,118,38,.93,m.a-m.flank*PI/2)
      }
    }
  }
}

// A single cut-out in an otherwise dangerous field. Rays aim at its
// boundary, leaving the gold seal readable even over a player ultimate.
export function gateRefuge(view,m,t){
  const c=view.c,p=clamp(1-m.delay/m.duration,0,1),r=m.r
  c.save();c.translate(m.x,m.y)
  const field=c.createRadialGradient(0,0,r,0,0,510)
  field.addColorStop(0,'#ba164990');field.addColorStop(1,'#13071adc')
  c.fillStyle=field
  c.beginPath();c.rect(-2300,-2300,4600,4600);c.arc(0,0,r,0,TAU)
  c.fill('evenodd')
  for(let i=0;i<27;i++){
    const a=i*TAU/27+t*.075,d=r+85+(1-p)**2*390+i%3*75
    const x=cos(a)*d,y=sin(a)*d
    view.blade(x,y,a+PI,148-i%3*15,true)
  }
  circle(c,0,0,r,'#46240ac5');halo(c,0,0,r*1.36,gold,.82)
  view.ring({x:0,y:0},r,-t*.77,true)
  c.fillStyle=ivory;c.textAlign='center';c.font='bold 39px Brush,serif'
  c.fillText('生',0,13)
  c.restore()
}
export function gateFall(view,f,u){
  const c=view.c
  c.save();c.translate(f.x,f.y);c.globalAlpha=1-ease(u)
  const reach=1130*ease(u*4.5)
  for(let i=0;i<29;i++){
    const a=TAU*i/29
    c.save();c.rotate(a)
    c.beginPath();c.moveTo(f.r,0)
    for(let j=1;j<=12;j++)c.lineTo(f.r+j*reach/12,sin(j*13.9+i*3.8)*15)
    c.lineWidth=9;c.strokeStyle='#260f27';c.stroke()
    c.lineWidth=3;c.strokeStyle=gold;c.stroke()
    if(i%2)view.blade(f.r+reach*.5,0,0,Math.min(reach,420),true)
    c.restore()
  }
  circle(c,0,0,f.r+reach,ivory,12)
  halo(c,0,0,365,gold,.66)
  c.restore()
}

// Screen-space calligraphy remains visible when the hero is at the rim.
export function gateTitle(view,w,t){
  const age=t-w.gateTrial.start
  if(age<0||age>=gateIntroDuration)return
  const {c,w:width,h}=view
  c.save()
  c.translate(width/2,h*.64)
  const scale=Math.min(width/602,h/665,1.2)
  c.scale(scale,scale)
  c.globalAlpha=ease(age/.24)*ease((gateIntroDuration-age)/.38)
  const ribbon=c.createLinearGradient(-310,0,310,0)
  ribbon.addColorStop(0,'#0d061100');ribbon.addColorStop(.18,'#130818e8')
  ribbon.addColorStop(.82,'#130818e8');ribbon.addColorStop(1,'#0d061100')
  c.fillStyle=ribbon;c.fillRect(-310,-112,620,212)
  for(const sign of [-1,1]){
    c.save();c.scale(sign,1)
    path(c,'M160 -30L238 -32L268 -30L238 -28Z M178 -30L191 -37L204 -30L191 -23Z',gold)
    c.restore()
  }
  c.textAlign='center'
  c.font='72px Brush,serif'
  c.fillStyle=ivory;c.shadowBlur=16;c.shadowColor='#d49233'
  c.fillText('天门问剑',0,-4)
  c.shadowBlur=0;c.fillStyle='#ffe1a4';c.font='27px Brush,serif'
  c.fillText('接吾九剑，方可飞升。',0,54)
  c.restore()
}
