import {bloodMark} from './blood-art.js'
import {circle,halo,path} from './brush.js'
import {clamp,TAU,point,dist,direction} from './geometry.js'

const {sin,cos,PI}=Math
const gold='#ffe7a1',cyan='#b7fbff'
function arc(c,r,a,b,color,width){
  c.beginPath();c.arc(0,0,r,a,b)
  c.lineWidth=width;c.strokeStyle=color;c.stroke()
}
function shard(c,x,y,angle,size,tint){
  c.save();c.translate(x,y);c.rotate(angle);c.scale(size,size)
  path(c,'M-11 0L0 -4L12 0L0 4Z',tint,'#fffada',1.3)
  c.restore()
}

function sealLights(c,hits,color){
  for(let j=0;j<3;j++){
    const on=j<hits%3
    circle(c,(j-1)*15,0,5.6,on?color:'#290e1a')
    circle(c,(j-1)*15,0,5.6,on?'#fff6bc':'#d5984c',1.7)
  }
}

// The three lights count actual sword impacts on this particular target.
export function pursuit(c,w,t,view){
  const q=w.quarry
  if(!(q?.hp>0))return
  const r=q.r+11,rank=w.swordPath?w.lv[7]:1,hits=q.swordHits||0
  const big=rank===3&&hits%9>=6
  const color=!w.swordPath?w.ultSkill.color:big?'#ff7041':'#ffbf44'
  const dx=q.x-view.cam.x,dy=q.y-view.cam.y
  const edge=Math.max(1,Math.abs(dx)/(view.w*.5-46),Math.abs(dy)/(view.h*.5-68))
  c.save()
  if(edge>1){
    c.translate(view.cam.x+dx/edge,view.cam.y+dy/edge)
    c.save();c.rotate(Math.atan2(dy,dx))
    path(c,'M-13 -14L17 0L-13 14L-6 0Z','#a91c21',gold,2.5)
    c.restore()
    if(rank>=2){c.translate(0,dy>0?-23:23);sealLights(c,hits,color)}
    c.restore();return
  }
  c.translate(q.x,q.y)
  if(w.school==='phoenix'){
    bloodMark(c,view.art.asura,t,dy-q.size*.58-57 < -view.h/2?1:-1,q.size)
    c.restore();return
  }
  const pulse=clamp(1-(t-w.markedAt)*3,0,1)
  c.save();c.rotate(t*.4)
  for(let i=0;i<4;i++){
    c.rotate(PI/2)
    const d=r+12*pulse
    arc(c,d,-.42,.42,'#512011',6)
    arc(c,d,-.42,.42,color,3)
    path(c,'M'+(d+7)+' -6l-10 6 10 6Z',color,'#43161b',1.5)
  }
  c.restore()
  if(w.shadows.some(s=>s.pierced))circle(c,0,0,r+6,'#ffda7d',2)
  const side=dy-q.size*.58-57 < -view.h/2?1:-1
  c.translate(0,side*(q.size*.58+37)+sin(t*5)*2)
  halo(c,0,0,42,color,.53)
  c.save();c.rotate(sin(t*4)*.08)
  path(c,'M-12 -19H12V13L0 21L-12 13Z','#501314','#311917',5)
  path(c,'M-12 -19H12V13L0 21L-12 13Z',big?'#ed3419':'#941f20',gold,2)
  path(c,'M-8 -14H8M0 -16V-7L-6 -1L0 5L6 -1L0 -7M-7 9H7M0 5V15',null,gold,2.1)
  c.restore()
  if(rank>=2){c.translate(0,29);sealLights(c,hits,color)}
  c.restore()
}

export function sealBurst(c,f,u){
  const r=f.r*(.27+.73*(1-(1-u)**3))
  c.globalCompositeOperation='source-over'
  c.rotate(u*1.5)
  for(let i=0;i<(f.big?9:5);i++){
    c.rotate(TAU/(f.big?9:5))
    c.save();c.translate(r,0);c.rotate(.6+u)
    path(c,'M-20 -6H19L14 0L20 6H-20Z','#b42618',gold,1.6)
    path(c,'M-15 -4V4M-8 0L-2 -4L4 0L-2 4ZM3 0H12',null,gold,1.5)
    c.restore()
  }
}

export function mirror(c,w,h,t){
  const active=w.mirrorEnd>t
  const preparing=w.lv[9]&&w.arm&&w.still>0&&(t>=w.mirrorReady||w.retryEnd>t)
  if(!active&&!preparing)return
  c.save();c.translate(h.x,h.y)
  if(preparing&&!active){
    arc(c,69,-PI/2,-PI/2+TAU*clamp(w.still/.2,0,1),cyan,4)
    c.restore();return
  }
  const left=clamp((w.mirrorEnd-t)/.8,0,1)
  const r=76+3*sin(PI*left)
  c.scale(r/74,r/74)
  // Leave a window for the jade shield and the swords waiting to launch.
  const end=TAU*left-PI/2
  circle(c,0,0,75,'#00263dce',5)
  arc(c,75,-PI/2,end,'#76faff',3)
  halo(c,75*cos(end),75*sin(end),16,cyan,.95)
  circle(c,75*cos(end),75*sin(end),2.6,'#fff9ce')
  c.rotate(.08*sin(t*5))
  for(let j=0;j<8;j++){
    c.rotate(PI/4)
    path(c,'M-25 -66Q0 -77 25 -66L20 -57Q0 -63 -20 -57Z','#1084ce73',cyan,1)
    path(c,'M-24 -66Q-12 -71 0 -71L-12 -59L-20 -58Z M8 -70L13 -69L3 -60H-2Z','#ceffff9c')
    path(c,'M-23 -66Q0 -75 23 -66',null,'#efffff',1.6)
    if(j%2===0){
      halo(c,0,-71,16,'#1bdcff',.88)
      path(c,'M-10 -70L0 -84L10 -70L0 -63Z','#164970',gold,1.2)
      path(c,'M0 -81L6 -70L0 -66L-6 -70Z','#52dfff')
      path(c,'M0 -81V-66L-6 -70Z','#eaffff')
    }
  }
  c.restore()
}

export function parryFlash(c,f,u){
  c.globalCompositeOperation='source-over'
  const r=f.r*(.42+.58*(1-(1-u)**3))
  for(let j=0;j<12;j++){
    c.rotate(TAU/12)
    shard(c,r*(j%2?.84:1),0,u*(j%2?2:-2),1.4-u,'#52dfff')
  }
  if(f.label){
    c.rotate(-TAU)
    c.translate(0,-116-24*u)
    c.font='31px Brush,serif';c.textAlign='center';c.lineJoin='round'
    c.lineWidth=6;c.strokeStyle='#052436';c.strokeText(f.label,0,0)
    c.fillStyle=cyan;c.fillText(f.label,0,0)
  }
}

function lightning(c,from,to,t){
  c.beginPath();c.moveTo(from.x,from.y)
  for(let i=1;i<9;i++){
    const v=i/9,z=sin(i*424+Math.floor(t*21)*9)*9
    c.lineTo(from.x+(to.x-from.x)*v+z,from.y+(to.y-from.y)*v-z)
  }
  c.lineTo(to.x,to.y)
  c.strokeStyle='#821affb0';c.lineWidth=6;c.stroke()
  c.strokeStyle='#f4caff';c.lineWidth=2;c.stroke()
}

export function swordOrbit(c,w,h,t){
  const active=w.charged
  c.save();c.translate(h.x,h.y)
  const color=active?'#cf99ff':'#ffc344'
  for(const p of w.wards){
    const r=Math.abs(p.r),sign=Math.sign(p.r)
    const a=p.a,b=a-sign*(w.lv[4]===3?.96:1.19)
    const start=Math.min(a,b),end=Math.max(a,b)
    arc(c,r,start,end,active?'#b45cf75c':'#ffb42046',10)
    arc(c,r,start,end,color,1.8)
    arc(c,r+6,start+.12,end-.12,'#fff6c788',1)
    const x=cos(a)*r,y=sin(a)*r
    if(active)lightning(c,{x,y},point({x:0,y:0},b,r),t)
    c.save();c.translate(x,y);c.rotate(a+sign*PI/2)
    halo(c,0,0,49,color,.53)
    path(c,'M-19 -5L23 -4L44 0L23 4L-19 5Z',color,'#612e13',3)
    path(c,'M-19 -5L23 -4L44 0L23 4L-19 5Z',color,'#fff7c2',1.7)
    path(c,'M-19 -4L43 0H-19Z','#fffdec')
    path(c,'M-42 0L-37 -4L-33 -2H-21L-16 -13L-9 -9L-14 0L-9 9L-16 13L-21 2H-33L-37 4Z','#a85924',gold,1.4)
    c.restore()
  }
  c.restore()
}

const flags=['#163d59','#a32d24','#732e83']
function banner(c,p,t){
  const color=flags[p.order%3],wave=sin(t*5+p.x)*5
  c.save();c.translate(p.x,p.y)
  c.save();c.scale(1,.42)
  circle(c,0,0,35,'#07162099')
  circle(c,0,0,33,'#ffdd89',2)
  circle(c,0,0,25,'#ffd976',1)
  c.restore()
  c.fillStyle='#321918';c.fillRect(-3,-102,6,102)
  c.fillStyle='#ffd580';c.fillRect(-2,-102,2,102)
  shard(c,0,-101,PI/2,.96,'#ffad33')
  const v=wave
  path(c,'M2 -91Q28 -102 56 '+(-87+v)+'L47 '+(-65+v)+'L54 '+(-41+v)+'Q30 -54 2 -43Z',color,gold,2)
  path(c,'M7 -86Q29 -96 50 '+(-83+v)+'M7 -48Q33 -59 48 '+(-48+v),null,'#ffc76a',1.5)
  c.translate(26,-70+v*.43);c.rotate(.65*sin(t*2))
  circle(c,0,0,14,'#fff3c7')
  path(c,'M0 -14A14 14 0 0 0 0 14A7 7 0 0 0 0 0A7 7 0 0 1 0 -14','#0f223c')
  circle(c,-1,7,2.4,'#fff3c7');circle(c,1,-7,2.4,'#0f223c')
  c.restore()
}

export function flagsArt(c,w,h,t){
  if(!w.flags.length)return
  const barrier=w.mirrorEnd>t&&w.linked('barrier')
  c.save();c.globalCompositeOperation='source-over'
  if(w.lines.length===3){
    c.beginPath()
    for(const f of w.flags)c.lineTo(f.x,f.y)
    c.closePath();c.fillStyle='#368cbe49';c.fill()
    const x=w.flags.reduce((v,f)=>v+f.x/3,0),y=w.flags.reduce((v,f)=>v+f.y/3,0)
    c.save();c.translate(x,y)
    halo(c,0,0,45,'#b175ff',.65)
    path(c,'M1 -23L-14 4H-3L-7 23L15 -6H4L10 -23Z','#faf1ff','#7240a9',2)
    c.restore()
  }
  for(const l of w.lines){
    c.save();c.translate(l.a.x,l.a.y);c.rotate(direction(l.a,l.b))
    const d=dist(l.a,l.b),ready=t>=l.next
    c.fillStyle=barrier?'#73dfff80':'#03414885';c.fillRect(0,-13,d,26)
    c.fillStyle=barrier?'#fff8ff':ready?'#91ffed':'#7bbabc'
    c.fillRect(0,-1.5,d,3)
    for(const sign of [-1,1]){
      c.fillRect(0,sign*12,d,1.3)
      if(ready)for(let x=(t*165)%102;x<d;x+=102){
        c.save();c.translate(sign>0?x:d-x,sign*6)
        c.scale(sign,sign)
        path(c,'M-20 0L-6 -4L14 0L-6 4Z',gold,'#4a6c62',.9)
        c.restore()
      }
    }
    if(barrier)for(let x=28;x<d;x+=55){
      c.save();c.translate(x,0)
      path(c,'M-12 -13H12V1Q10 10 0 15Q-10 10 -12 1Z','#3d87db',cyan,2)
      path(c,'M0 -9V10Q-9 3 -8 -9Z','#c3f8ff')
      c.restore()
    }
    c.restore()
  }
  for(const f of w.flags)banner(c,f,t)
  if(w.nextFlag-t<.7){
    c.translate(h.x,h.y)
    arc(c,60,-PI/2,-PI/2+TAU*clamp(1-(w.nextFlag-t)/.7,0,1),gold,4)
  }
  c.restore()
}

export function bindingChain(c,d,f,u){
  c.save();c.globalCompositeOperation='source-over'
  for(let x=d*(u%1)%24;x<d;x+=24){
    c.beginPath();c.ellipse(x,0,16,7,0,0,TAU)
    c.lineWidth=6;c.strokeStyle='#142937';c.stroke()
    c.lineWidth=3;c.strokeStyle=f.color;c.stroke()
    c.fillStyle='#fff6b4';c.fillRect(x-6,-1.5,12,3)
  }
  c.translate(d*Math.min(u*1.7,1),0)
  path(c,'M-18 -17L17 0L-18 17L-7 0Z',f.color,'#fffdec',2)
  c.restore()
}
