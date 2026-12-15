import {bloodMoon,bloodAscension} from './blood-art.js'
import {frostAscension,frostSeal} from './arcana-art.js'
import {lotusWheel,risingStone} from './martial-art.js'
import {circle,halo,path} from './brush.js'
import {TAU,clamp} from './geometry.js'

const {cos,sin}=Math
const ivory='#fff6ce'
function swords(c,t,k){
  for(let i=-3;i<=3;i++){
    const size=i===0?1:1-Math.abs(i)*.105
    c.save()
    c.rotate(i*(.21+.13*k)+.02*sin(t*2+i))
    c.translate(0,48-Math.abs(i)*3-12*k+4*cos(t*2+i))
    c.scale(size,size)
    path(c,'M0 -176L10 -131L7 5L0 17L-7 5L-10 -131Z','#168f94',ivory,2)
    path(c,'M0 -176L0 8L-7 0L-9 -129Z','#c2ffef')
    path(c,'M0 -144L4 -126L0 -18L-4 -126Z','#63ffec')
    path(c,'M-4 5H4V50L0 58L-4 50Z','#764424',ivory,1.5)
    path(c,'M-35 -12L-23 7L0 22L23 7L35 -12L9 3L0 -11L-9 3Z','#c38938',ivory,2)
    path(c,'M0 -5L8 5L0 14L-8 5Z','#77ffef',ivory)
    halo(c,0,-162,28,'#50ffea',.62)
    c.restore()
  }
}
const seals={swords,body:(c,t)=>lotusWheel(c,0,0,142,.22*t),frost:frostSeal,phoenix:bloodMoon}
// Draw at the same local scale in the picker, the promotion and the arena.
export function schoolSeal(c,s,x,y,r,t,k=1,art){
  c.save();c.translate(x,y);c.scale(r/160,r/160)
  const color=s.color
  halo(c,0,0,220,color,.46)
  circle(c,0,0,150,s.sky+'ce')
  circle(c,0,0,152,color,2)
  circle(c,0,0,140,color+'99',1.2)
  c.save();c.rotate(-t*.19)
  for(let i=0;i<80;i++){
    c.rotate(TAU/80)
    c.fillStyle=i%5?color+'b0':ivory
    c.fillRect(-1,-149,2,i%5?4:9)
    if(i%10===0)path(c,'M0 -168L5 -156L0 -147L-5 -156Z',ivory)
  }
  c.restore()
  seals[s.id](c,t,k,s.id==='phoenix'?art?.asura:art?.arcana)
  c.restore()
}
export function schoolAura(c,s,t,wide,lift,art){
  if(s.id==='phoenix')return bloodAscension(c,art.asura,t,wide,lift)
  if(s.id==='frost')return frostAscension(c,art.arcana,t,wide,lift)
  const k=clamp((t+.18)*1.9,0,1),r=215*wide
  c.save()
  c.globalAlpha=lift*(.48+.48*k)
  const color=s.color
  if(s.id==='body')risingStone(c,art.martial,t,k)
  for(const sign of [-1,1]){
    c.save();c.scale(sign,1)
    const x=r+17*sin(t*2),y=-95+19*cos(t*1.8)
    c.save();c.translate(x,y);c.scale(.64+.36*k,.64+.36*k)
    schoolSeal(c,s,0,0,72,t,k)
    if(s.id==='body'){
      c.scale(-1,1);c.rotate(.32)
      c.drawImage(art.martial.fist,-72,-53,144,106)
    }
    c.restore()
    c.globalCompositeOperation='lighter'
    for(let j=1;j<=8;j++){
      const u=(t*.54+2+j/8)%1
      c.save()
      if(s.id==='swords'){
        c.translate(x-90+19*j,177-495*u);c.rotate(.12)
        path(c,'M0 -52L4 -28V7L14 -1L0 15L-14 -1L-4 7V-28Z',color,ivory)
      }else if(s.id==='body'){
        c.translate(x+46*cos(j*4),110-347*u)
        c.rotate(u*4+j);c.globalAlpha*=sin(u*Math.PI)
        path(c,'M0 -9L3 0L0 9L-3 0Z','#ffdf86')
      }else{
        c.translate(x,142-u*373);c.rotate(-.45+.18*cos(t*3+j))
        path(c,'M0 0Q-51 -42 5 -103Q-15 -42 0 0','#ff263878','#ff5546',2)
      }
      c.restore()
    }
    c.restore()
  }
  c.restore()
}
export function trialArt(c,w,m,t){
  if(m.optional||m.pulse)return
  const a=m.altar||m.core||m,shade=w.ultSkill.color
  c.save()
  if(m.altar&&!m.refuge){
    circle(c,a.x,a.y,65,'#0065b798')
    circle(c,a.x,a.y,65,shade,3)
  }
  const r=m.altar?(m.refuge?.r||65)-5:w.school==='body'?42:35
  if(m.core){
    circle(c,a.x,a.y,r,'#11132985')
    circle(c,a.x,a.y,r,shade,2)
  }else circle(c,a.x,a.y,r,shade+'70',2)
  if(m.hold){
    c.beginPath();c.arc(a.x,a.y,r,-Math.PI/2,TAU*Math.min(1,m.hold/(m.altar?.5:.6))-Math.PI/2)
    c.strokeStyle=ivory;c.lineWidth=6;c.stroke()
  }
  if(m.altar&&m.refuge&&!m.counter){c.restore();return}
  c.textAlign='center';c.font='bold 29px Brush,serif'
  const text=m.counter?'破':m.altar?'引':w.school==='swords'?'斩':w.school==='body'?'守':m.delay<=.5?'吞':'蓄'
  c.lineWidth=5;c.strokeStyle='#041629'
  c.strokeText(text,a.x,a.y+10);c.fillStyle=m.counter?ivory:shade;c.fillText(text,a.x,a.y+10)
  c.restore()
}
