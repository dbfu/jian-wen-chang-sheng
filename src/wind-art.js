import {TAU,dist,direction,clamp,WIND_RADIUS,WIND_LIFE} from './geometry.js'
import {halo,path,circle} from './brush.js'

const {sin,cos,PI}=Math
const wind={shade:'#002f325d',body:'#00b78659',light:'#42f8ac',edge:'#c4ffed',spark:'#ffe787'}
const ice={shade:'#041f545d',body:'#127ae76b',light:'#56d6ff',edge:'#ecffff',spark:'#bcfaff'}

// A dash leaves a gap. A sharp turn shares the corner but starts a new brushstroke.
export function windStrokes(nodes,splitTurns=true){
  const strokes=[]
  let run=[]
  for(const p of nodes){
    const q=run.at(-1)
    if(q){
      const b=run.at(-2),gap=p.gap||dist(q,p)>40
      if(gap||(splitTurns&&b&&(q.x-b.x)*(p.x-q.x)+(q.y-b.y)*(p.y-q.y)<0)){
        strokes.push(run)
        run=gap?[]:[q]
      }
    }
    run.push(p)
  }
  if(run.length)strokes.push(run)
  return strokes
}

// Smooth the two edges independently. One filled shape per strand avoids
// brightness accumulating at the joints, especially when the player turns.
function strand(c,nodes,color,offset,width){
  c.beginPath()
  for(const sign of [1,-1]){
    let x,y
    for(let i=0;i<nodes.length;i++){
      const p=nodes[sign>0?i:nodes.length-1-i]
      const v=offset(p)+sign*p.fade*width(p)
      const px=p.x+v*p.nx,py=p.y+v*p.ny
      if(!i)c.lineTo(px,py)
      else c.quadraticCurveTo(x,y,(x+px)*.5,(y+py)*.5)
      x=px;y=py
    }
    c.lineTo(x,y)
  }
  c.closePath();c.fillStyle=color;c.fill()
}

function leaf(c,frost,bright){
  if(frost){
    path(c,'M-11 0L-3 -5L13 0L-3 5Z','#46baff','#c7faff',1.2)
    path(c,'M-11 0L-3 -5L13 0Z','#f1ffff')
    path(c,'M-3 -5L-2 0L-3 5',null,'#95f8ff')
  }else{
    path(c,'M-13 3Q-5 -10 14 -4Q4 9 -13 3',bright?'#ffcc59':'#44eb92','#135142',1.4)
    path(c,'M-13 3Q-5 -10 14 -4Q2 -4 -13 3',bright?'#fff1ae':'#d6ffad')
    path(c,'M-15 5Q-5 -2 7 -3',null,bright?'#fff9ce':'#eeffd9',1.2)
  }
}

function drift(c,p,t,frost,palette){
  const age=WIND_LIFE-p.life,s=p.distance,phase=s*1.63
  const side=sin(phase)>0?1:-1
  const w=sin(t*4+phase)
  const offset=side*(12+age*18+w*9)
  const x=p.x+p.nx*offset-14*p.ny*w,y=p.y+p.ny*offset+14*p.nx*w-age*12
  c.save()
  c.globalAlpha*=clamp(p.life*3,0,1)
  c.translate(x,y)
  if(frost&&s%96<14){
    c.rotate(phase+age*1.6)
    c.scale(.86,.86)
    for(let j=0;j<6;j++){
      c.rotate(TAU/6)
      path(c,'M0 0V-12M-4 -9L0 -6L4 -9',null,'#ceffff',1.7)
    }
  }else if(cos(s*.18)>.1){
    const size=.74+.21*sin(phase*2)
    c.rotate(p.a+phase+age*side*3)
    c.scale(size,size*(.82+.24*w))
    leaf(c,frost,sin(s*.3)>0)
  }else{
    const r=1.5+w*.8
    circle(c,0,0,r,palette.edge)
    if(w>.52){
      c.scale(r,r)
      path(c,'M-3 0Q0 0 0 -5Q0 0 3 0Q0 0 0 5Q0 0 -3 0',palette.spark)
    }
  }
  c.restore()
}

// Wind swirls sit on fixed samples, so removing the oldest sample cannot
// restart the animation of the whole trail.
function curl(c,p,t,side,palette){
  const age=WIND_LIFE-p.life
  c.save();c.translate(p.x,p.y);c.rotate(p.a)
  const r=clamp(Math.min(age*4,p.life*3),0,1)
  c.scale(r,side*r);c.translate(0,5*sin(p.distance+4*t))
  path(c,'M59 3Q25 -28 -4 -15C-27 -5 -36 -28 -20 -34C-3 -41 0 -20 -12 -22Q-6 -24 -10 -29C-15 -34 -25 -29 -22 -22C-17 -10 -5 -22 9 -22Q38 -23 59 3',palette.light)
  path(c,'M50 -3Q21 -29 -8 -16C-28 -10 -32 -31 -18 -34',null,palette.edge,1.8)
  c.restore()
}

function paintStroke(c,run,t,frost){
  const palette=frost?ice:wind
  const end=run.at(-1)
  const nodes=run.map((p,i)=>{
    const a=direction(run[i-1]??p,run[i+1]??p)
    const life=clamp(p.end-t,0,WIND_LIFE)
    const s=p.distance??i*15,phase=s*.037+t*6
    const r=WIND_RADIUS*clamp(.6+life*.84,.6,1)
    const fade=clamp(Math.min(i*.42,life*1.8),0,1)
    return {x:p.x,y:p.y,a,life,distance:s,nx:-sin(a),ny:cos(a),r,phase,fade}
  })
  c.save()
  c.globalAlpha=clamp((end.end-t)*3.5,0,1)
  if(nodes.length>1){
    const center=()=>0
    strand(c,nodes,palette.shade,center,p=>p.r)
    strand(c,nodes,palette.body,center,p=>p.r*(.75+.15*sin(p.phase)))
    strand(c,nodes,palette.light+'4a',p=>p.r*.28*cos(p.phase),p=>p.r*.43)
    c.globalCompositeOperation='lighter'
    for(const sign of [-1,1]){
      const edge=p=>sign*p.r*(.77+.18*cos(p.phase*.8+sign))
      strand(c,nodes,palette.light+'84',edge,p=>p.r*(.065+.055*sin(p.phase+sign)))
      strand(c,nodes,palette.edge+'a1',edge,p=>p.r*.023)
      strand(c,nodes,palette.edge+'89',p=>p.r*.56*sin(p.phase+sign*1.25),p=>p.r*(.036+.035*sin(p.phase+sign*2)))
    }
    strand(c,nodes,palette.edge+'d1',p=>p.r*.23*sin(p.phase),p=>p.r*(.045+.044*sin(p.phase*1.5)))
    c.globalCompositeOperation='source-over'
  }
  for(const p of nodes){
    if(Math.floor(p.distance/14)%3===0)halo(c,p.x,p.y,49,palette.light,.27*p.fade)
    if(p.distance%107<13)curl(c,p,t,Math.floor(p.distance/107)%2?1:-1,palette)
    drift(c,p,t,frost,palette)
  }
  // A short step still leaves a damaging patch even when there is only one sample.
  c.translate(end.x,end.y);c.rotate(t*4)
  halo(c,0,0,50,palette.light,.44)
  for(let j=0;j<2;j++){
    c.rotate(PI)
    path(c,'M-33 6Q-18 -46 26 -22Q-16 -37 -33 6',palette.edge,palette.light,1)
  }
  c.restore()
}

export function drawWind(c,w,h,t){
  if(!w.wind.length&&!(w.speedEnd>t))return
  c.save();c.globalCompositeOperation='source-over'
  const frost=w.linked('winter')
  for(const run of windStrokes(w.wind))paintStroke(c,run,t,frost)
  if(w.speedEnd>t){
    c.globalAlpha=clamp((w.speedEnd-t)*5,0,1)
    c.translate(h.x,h.y+26);c.scale(1,.44);c.rotate(-t*9)
    for(let i=0;i<3;i++){
      c.rotate(TAU/3)
      path(c,'M-59 -15Q-43 -70 20 -60Q-40 -59 -59 -15','#ffe277','#fff6b0',1.2)
      c.save();c.translate(-55,-19);c.rotate(-1.2);leaf(c,false,true);c.restore()
    }
  }
  c.restore()
}

export function windCut(c,f,u){
  c.globalCompositeOperation='source-over'
  c.rotate(f.a*.55+1.28*u-.55)
  const size=.72+f.r/170
  c.scale(size,size)
  halo(c,0,0,51,f.color,.45)
  path(c,'M-49 22Q-4 -40 46 -11Q-3 -24 -49 22',f.color,'#f5ffda',1.6)
  path(c,'M-36 26Q6 -22 54 -8',null,'#fffed9',1.8)
  for(const sign of [-1,1]){
    c.save();c.translate(sign*(16+u*35),sign*(9+u*13));c.rotate(sign*u*4)
    c.scale(.7,.7);leaf(c,f.frost,true)
    c.restore()
  }
}

export function reverseWind(c,f){
  const u=f.age/f.life
  c.save();c.globalAlpha=clamp((1-u)*3,0,1)
  // Sweep back around bends, without cutting across the empty space of a dash.
  for(const run of windStrokes(f.nodes,false)){
    const last=run.length-1,cursor=(1-u)*last
    const j=Math.max(0,Math.min(Math.floor(cursor),last-1))
    const p=run[j],q=run[j+1]??p,k=cursor-j
    const a=last?direction(q,p):(p.angle??0)+PI
    const x=p.x+(q.x-p.x)*k,y=p.y+(q.y-p.y)*k
    c.save()
    c.beginPath();c.moveTo(x,y)
    for(let i=j+1;i<=Math.min(last,j+6);i++)c.lineTo(run[i].x,run[i].y)
    c.lineCap='round';c.lineJoin='round'
    c.lineWidth=19;c.strokeStyle=f.color+'40';c.stroke()
    c.lineWidth=3;c.strokeStyle='#e2fff5';c.stroke()
    c.translate(x,y);c.rotate(a)
    const size=f.r/54*(.82+.22*sin(u*PI))
    c.scale(size,size)
    halo(c,0,0,64,f.color,.68)
    path(c,'M-42 -57Q40 0 -42 57Q13 0 -42 -57',f.frost?'#72d7ff':'#56fca9','#ffffdc',2.5)
    path(c,'M-21 -55Q43 0 -21 55',null,f.frost?'#deffff':'#ffe66b',2.5)
    c.restore()
  }
  c.restore()
}
