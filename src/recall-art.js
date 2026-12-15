import {TAU,clamp,direction,dist,onLine} from './geometry.js'
import {buffer,halo,circle,path} from './brush.js'

// Keep the silhouette legible over both the dark altar and bright spell effects.
export function recallBlade(){
  const c=buffer(320,128)
  c.translate(160,64);c.scale(2,2)
  c.lineJoin='round'
  path(c,'M-71 0L-64 -6L-56 -3H-31V3H-56L-64 6Z','#aa5925','#ffe4a1',1.6)
  path(c,'M-39 -9L46 -6L75 0L46 6L-39 9Z','#008991','#053642',4)
  path(c,'M-39 -9L46 -6L75 0L46 6L-39 9Z','#1de5ce','#edfffe',2)
  path(c,'M-27 -7L70 0H-14Z','#fff')
  path(c,'M-30 6L70 0H-14Z','#067c88')
  path(c,'M-13 0L-25 -4L-8 -2L40 0L-8 2L-25 4Z','#edfffe')
  path(c,'M-61 -2H-34V2H-61Z','#254156')
  for(let x=-57;x<-39;x+=5)path(c,'M'+x+' -3l-2 6',null,'#ffce70',1.5)
  const guard='M-25 -21Q-48 -13 -40 0Q-48 13 -25 21L-31 10L-17 0L-31 -10Z'
  path(c,guard,'#d8902b','#092f36',4)
  path(c,guard,null,'#ffefb7',1.7)
  path(c,'M-41 0L-32 -7L-20 0L-32 7Z','#086974','#ffeeb4',1.5)
  circle(c,-32,0,2.8,'#bdffff')
  return c.canvas
}

function glint(c,x,y,size){
  c.save();c.translate(x,y);c.scale(size,size)
  path(c,'M-1 0Q-.1 -.06 0 -.73Q.08 -.07 1 0Q.1 .06 0 .73Q-.08 .07 -1 0','#fffce3')
  c.restore()
}

// The lane lies on the ground. Arrows travel from the planted blade to the hero.
export function drawLane(c,p,{to,r},t){
  const d=dist(p,to)
  if(d<1)return
  c.save();c.translate(p.x,p.y);c.rotate(direction(p,to))
  c.globalCompositeOperation='source-over'
  const g=c.createLinearGradient(0,-r,0,r)
  g.addColorStop(0,'#0afad281');g.addColorStop(.18,'#00a89330')
  g.addColorStop(.5,'#00ffcd72');g.addColorStop(.82,'#00a89330');g.addColorStop(1,'#0afad281')
  c.lineCap='round'
  c.beginPath();c.moveTo(0,0);c.lineTo(d,0)
  c.lineWidth=2*r+2;c.strokeStyle='#03242d60';c.stroke()
  c.lineWidth=2*r;c.strokeStyle=g;c.stroke()
  c.lineWidth=2;c.strokeStyle='#94ffe998';c.stroke()
  const age=Math.max(0,t-p.born)
  for(const sign of [-1,1]){
    c.save();c.scale(1,sign)
    const y=r*(.66+.19*Math.cos(age*11))
    c.beginPath();c.moveTo(0,0)
    c.bezierCurveTo(d*.33,y,d*.52,r*1.24,d,0)
    c.bezierCurveTo(d*.53,r*1.05,d*.31,y,0,0)
    c.fillStyle='#6fffe68c';c.fill()
    const x=d*((age*1.7+(sign>0?.5:0))%1)
    c.fillStyle='#bcfff4'
    c.beginPath();c.moveTo(Math.max(x-105,0),r);c.lineTo(x,r-1.6);c.lineTo(Math.min(x+21,d),r);c.lineTo(x,r+1.6);c.fill()
    c.restore()
  }
  for(let x=(age*150+age*age*100)%55;x<d;x+=55){
    c.globalAlpha=clamp(Math.min(x-36,d-x-8)/23,0,1)
    if(!c.globalAlpha)continue
    c.save();c.translate(x,0)
    path(c,'M-12 -14L10 0L-12 14L-5 0Z','#d5fff1','#007877',1.5)
    c.restore()
  }
  c.restore()
}

// Bracket only enemies that would be struck if the sword were released now.
export function drawCharge(c,blade,p,{to,r},t,w,view){
  const u=clamp((t-p.born)/(p.at-p.born),0,1),a=direction(p,to)
  c.save()
  for(const e of w.foes){
    if(e.hp<=0||!onLine(e,p,to,e.r+r))continue
    c.save();c.translate(e.x,e.y);c.rotate(a)
    const radius=Math.min(54,e.r+12)
    for(let i=0;i<2;i++){
      c.rotate(Math.PI)
      c.beginPath();c.arc(0,0,radius,1,Math.PI-1)
      c.strokeStyle='#00333c';c.lineWidth=6;c.stroke()
      c.strokeStyle='#83ffeb';c.lineWidth=3;c.stroke()
      c.save();c.translate(0,radius)
      path(c,'M-7 5L0 -4L7 5Z','#ffe595','#433321',1.2)
      c.restore()
    }
    c.restore()
  }
  // Keep the sword on the visible part of the lane on narrow screens.
  const dx=p.x-to.x,dy=p.y-to.y
  const edge=(v,d,half)=>d?(v-Math.sign(d)*(half-61))/d:0
  const inset=clamp(Math.max(edge(p.x-view.cam.x,dx,view.w/2),edge(p.y-view.cam.y,dy,view.h/2)),0,1)
  c.translate(p.x-dx*inset,p.y-dy*inset)
  c.globalAlpha=clamp(dist(p,to)/92,.08,1)
  const shared=w.shadows.some(s=>s.x===p.x&&s.y===p.y)
  if(shared||inset>0)c.scale(.74,.74)
  const radius=39+3*Math.sin(u*Math.PI)
  circle(c,0,0,radius,shared?'#06283233':'#06283296')
  circle(c,0,0,radius,'#04313b',6)
  circle(c,0,0,radius,'#8bfff58c',1.5)
  const angle=TAU*(u-.25)
  c.beginPath();c.arc(0,0,radius,-TAU/4,angle)
  c.strokeStyle='#ffdc82';c.lineWidth=4;c.stroke()
  glint(c,radius*Math.cos(angle),radius*Math.sin(angle),11)
  c.rotate(a)
  const pull=10*u*u
  halo(c,-pull,0,78,'#07ebcc',.28+.3*u)
  c.drawImage(blade,-73-pull,-29,146,58)
  glint(c,66-pull,0,6+20*u**5)
  c.restore()
}

export function drawRecall(c,blade,f){
  const {age,to,r,hits}=f,d=dist(f,to),a=direction(f,to)
  const flight=.23,u=Math.min(1,age/flight),x=d*(1-(1-u)**2)
  if(age<.48){
    c.save();c.translate(f.x,f.y);c.rotate(a)
    c.globalCompositeOperation='lighter'
    c.globalAlpha=clamp((.48-age)/.31,0,1)
    const g=c.createLinearGradient(0,-r,0,r)
    g.addColorStop(0,'#07ffca00');g.addColorStop(.5,'#07ffca9c');g.addColorStop(1,'#07ffca00')
    c.beginPath();c.moveTo(0,0);c.lineTo(d,0)
    c.lineCap='round';c.strokeStyle=g;c.lineWidth=2*r;c.stroke()
    c.fillStyle='#affff4';c.fillRect(0,-1.5,d,3)
    for(const sign of [-1,1]){
      c.save();c.scale(1,sign)
      c.beginPath();c.moveTo(0,r*.75)
      c.quadraticCurveTo(x*.6,r*(1.45-u*.44),x,0)
      c.quadraticCurveTo(x*.68,r*.68,0,r*.75)
      c.fillStyle='#68ffeccf';c.fill()
      c.restore()
    }
    if(u<1){
      halo(c,x,0,85,'#15edd6')
      c.save();c.translate(x,0);c.scale(r/45,r/45)
      path(c,'M-28 -62Q44 0 -28 62Q22 0 -28 -62Z','#b0fff0','#fff',2)
      c.restore()
      c.globalCompositeOperation='source-over'
      c.drawImage(blade,x-86,-33,172,66)
    }else{
      const v=(age-flight)/.25
      circle(c,d,0,12+v*55,'#85fff1',4*(1-v))
      glint(c,d,0,45*(1-v))
    }
    c.restore()
    for(const e of hits){
      const v=(age-.13*clamp(dist(f,e)/(d||1),0,1))/.32
      if(v<0||v>=1)continue
      c.save();c.translate(e.x,e.y);c.rotate(a-.87)
      c.globalAlpha=1-v
      halo(c,0,0,62,'#ffbd39',.8)
      c.scale(1+v,1-v)
      path(c,'M-48 0L0 -4L48 0L0 4Z','#fffae1','#ffbd52',2)
      glint(c,0,0,28)
      c.restore()
    }
  }
}

export function recallCaption(c,f,h){
  c.save();c.translate(h.x,h.y-132-25*f.age)
  c.globalAlpha=clamp((f.life-f.age)*5,0,1)
  c.font='29px Brush,serif';c.textAlign='center';c.lineJoin='round'
  const label=f.hits.length===1?'回剑命中':'回剑 · 贯穿 '+f.hits.length+' 敌'
  c.lineWidth=6;c.strokeStyle='#05232e';c.strokeText(label,0,0)
  c.fillStyle='#fff1b4';c.fillText(label,0,0)
  c.restore()
}
