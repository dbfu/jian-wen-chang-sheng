import {atlasTiles,buffer,circle,halo,path} from './brush.js'
import {TAU,clamp,dist,direction} from './geometry.js'
import {ease,pulse} from './motion.js'

const {sin,cos,PI}=Math
const gold='#ffb132',ivory='#fff6b0',ember='#ff6818'
const sat=u=>clamp(u,0,1)
const sides=[-1,1]
const atlas={
  fist:[2,57,412,304],tiger:[422,5,411,389],bell:[853,1,394,400],
  dragon:[1,417,408,382],lion:[424,417,409,381],hammer:[935,410,232,390],
  palm:[28,801,353,433],post:[497,801,249,437],iron:[842,814,410,420]
}
// Painted on black. Additive blending keeps transparent gaps between sparks.
const luminous={
  fault:[0,0,411,396],slash:[419,0,407,396],flame:[834,0,420,396],
  coil:[0,401,414,382],lotus:[420,401,410,382],rush:[836,508,418,182],
  hit:[0,786,414,400],charm:[421,786,410,389],shards:[835,793,419,346]
}
export function light(c,art,key,x,y,w,h,alpha,a=0){
  if(w<1||h<1||alpha<=0)return
  c.save();c.translate(x,y);c.rotate(a)
  c.globalCompositeOperation='lighter';c.globalAlpha*=alpha
  // Only the two expanding shockwaves benefit from separate textures on
  // both renderers. Small impact sprites are faster straight from the atlas.
  if(key==='fault'||key==='flame')c.drawImage(art.lightTile(key),-w/2,-h/2,w,h)
  else c.drawImage(art.light,...luminous[key],-w/2,-h/2,w,h)
  c.restore()
}
export function prepareMartial(images){
  const light=images['martial-light']
  const art={vajra:images.vajra,light,lightTile:atlasTiles(light,luminous)}
  for(const [key,[x,y,w,h]] of Object.entries(atlas)){
    const c=buffer(w,h)
    c.drawImage(images['martial-arts'],x,y,w,h,0,0,w,h)
    // The atlas has a faint paper wash in its alpha channel. Key only that
    // layer, leaving the opaque highlights and translucent flame tips intact.
    const pixels=c.getImageData(0,0,w,h),d=pixels.data
    for(let i=3;i<d.length;i+=4){
      const warmth=ease((d[i-3]-d[i-1]-36)/96)
      d[i]*=ease((d[i]-191)/54)*Math.max(warmth,ease((d[i]-226)/19))
    }
    c.putImageData(pixels,0,0)
    art[key]=c.canvas
  }
  return art
}
function sprite(c,img,x,y,size){
  const h=size*img.height/img.width
  c.drawImage(img,x-size/2,y-h/2,size,h)
}

// A gilded lotus wheel, rendered once and rotated independently of the figure.
let wheel
export function lotusWheel(c,x,y,r,angle,opacity=1){
  if(!wheel){
    const b=buffer(768)
    b.translate(384,384)
    const petal=new Path2D('M0 -198Q-68 -247 0 -349Q68 -247 0 -198Z')
    for(let j=0;j<16;j++){
      b.rotate(TAU/16)
      b.fillStyle='#da661634';b.fill(petal)
      b.strokeStyle='#ffc54ed9';b.lineWidth=3;b.stroke(petal)
      path(b,'M0 -246Q-31 -264 0 -321Q31 -264 0 -246L0 -299','#ffc04469','#fff1a8',2)
      path(b,'M0 -332L6 -347L0 -379L-6 -347Z','#ffdb75',ivory,2)
      circle(b,0,-226,6,ivory)
    }
    for(const radius of [180,187,204,333,338])circle(b,0,0,radius,'#ffdc82cf',2)
    for(let j=0;j<128;j++){
      b.rotate(TAU/128)
      b.fillStyle=ivory;b.fillRect(-1.5,-196,3,j%4?5:11)
    }
    wheel=b.canvas
  }
  c.save();c.translate(x,y);c.rotate(angle);c.globalAlpha*=opacity
  c.drawImage(wheel,-r,-r,2*r,2*r);c.restore()
}
function cinders(c,t,width,height,count){
  c.save()
  const alpha=c.globalAlpha
  for(let i=0;i<count;i++){
    const u=(i*.618+t*(.42+.08*(i%5)))%1
    const x=width*sin(i*23.3)*(.54+u*.5)+15*cos(t*4+i)
    c.globalAlpha=alpha*sin(PI*u)
    c.fillStyle=i%3?ivory:gold
    c.fillRect(x,-height*u,1.4+i%3,3+i%8)
    if(i%4===0)halo(c,x,-height*u,14,ember)
  }
  c.restore()
}
export function risingStone(c,art,t,k){
  c.save();c.translate(0,111)
  light(c,art,'fault',0,0,733*k,213*k,.86)
  light(c,art,'flame',0,0,652*k,185*k,.49)
  c.translate(0,-8);cinders(c,Math.max(0,t),319,285,48)
  c.restore()
}
export function drawVajra(c,art,x,y,size,t,opacity){
  c.save();c.translate(x,y);c.scale(size/400,size/400)
  c.globalAlpha*=opacity
  c.globalCompositeOperation='source-over'
  halo(c,0,-38,279,'#f6800f',.96)
  light(c,art,'charm',0,-68,422,422,.84,t*.25)
  sprite(c,art.vajra,0,0,400)
  c.globalCompositeOperation='lighter'
  for(const sign of sides){
    halo(c,sign*12,-104,9+sin(t*8)*2,ivory,.8)
    halo(c,sign*168,-70,56,gold,.46+.21*sin(t*9))
  }
  c.translate(0,116);cinders(c,t,237,344,53)
  c.restore()
}
export function goldBody(c,art,w,h,t){
  const age=t-w.hero.motion.ultAt
  const remaining=Math.max(2.24-age,w.formEnd-t)
  if(age<0||remaining<=0)return
  const lift=ease(age/.27),fade=ease(remaining/.42)
  const attack=pulse(age-1.53,.19,.52)
  const rest=ease((age-1.83)/.5)
  c.save();c.translate(h.x,h.y)
  c.globalAlpha*=fade
  const radius=w.ultSkill.radius
  c.save();c.globalAlpha*=lift*(1-rest)
  c.globalCompositeOperation='source-over'
  halo(c,0,-85,520,'#451006',.64)
  circle(c,0,0,radius,'#ffb23357',1.7)
  light(c,art,'lotus',0,0,radius*2.26,radius*2.26,.29+.31*attack,-.12*t)
  light(c,art,'charm',0,0,radius*2.08,radius*2.08,.47+.23*attack,.2*t)
  c.restore()
  const y=-62-lift*65+sin(age*5)*6+attack*35+rest*20
  drawVajra(c,art,0,y,345+lift*57-144*rest,age,lift*(.88-rest*.45))
  // Alternate descending punches on the three ripples. The last two land together.
  for(const [i,at] of [.36,.87,1.38,1.72].entries()){
    const dt=age-at
    if(dt<-.2||dt>.16)continue
    const done=ease((dt+.2)/.2),big=i===3
    for(const side of big?sides:[i%2?1:-1]){
      c.save();c.translate(side*(170-done*59),y-53+done*191)
      c.globalAlpha*=ease((dt+.2)/.1)*(1-ease(dt/.16))
      c.rotate(PI/2+.44*side)
      halo(c,0,0,125,ember,.72)
      c.globalCompositeOperation='source-over'
      sprite(c,art.fist,0,0,(big?163:130)*(.55+.45*done))
      c.restore()
    }
  }
  c.restore()
}

export function fistGauge(c,h,w,t){
  c.save();c.translate(h.x,h.y)
  // Two beads light up on confirmed hits. The bright central seal signals a heavy fist.
  c.globalCompositeOperation='source-over'
  c.translate(0,47)
  const full=w.fistPower===2
  if(full)halo(c,0,0,33,ember,.76+.18*sin(10*t))
  path(c,'M-22 0L0 4L22 0L0 6Z','#764423','#ffd27c',1)
  for(const s of sides){
    const x=s*12,lit=w.fistPower>=(s<0?1:2)
    circle(c,x,2,5.7,'#1e1111')
    circle(c,x,2,4.5,lit?gold:'#4d2818')
    circle(c,x,2,4.7,'#ffe69b',1.1)
    if(lit){halo(c,x,2,12,gold);circle(c,x-1,1,1.9,ivory)}
  }
  path(c,'M0 -6L5 2L0 11L-5 2Z',full?ivory:'#4d2818','#ffe698',1.2)
  c.restore()
}
export function stoneField(c,art,z){
  const u=z.age,lift=ease(u/.14),r=z.r
  c.save();c.translate(z.x,z.y)
  c.globalAlpha*=ease((z.life-u)/.28)
  light(c,art,'charm',0,0,r*2.15,r*2.15,.88,u*.26)
  circle(c,0,0,r,'#ffbd5c',1.3)
  const tick=1-sat(z.tick/.39)
  circle(c,0,0,r*tick,'#ffdc8477',1+4*(1-tick))
  halo(c,0,0,170,gold,.3)
  for(let j=0;j<4;j++){
    const a=(j+.5)*TAU/4
    c.save();c.translate(cos(a)*r*.83,sin(a)*r*.83+15)
    halo(c,0,-10,44,ember,.62)
    c.scale(1,lift)
    sprite(c,art.post,0,-32,40)
    c.restore()
  }
  c.restore()
}
// Irregular fissures and ballistic chips share the radius of the actual hit.
function debris(c,r,u){
  for(let j=0;j<22;j++){
    const a=j*2.4,d=(r*.32+r*(j%6)/10)*(.5+u)
    const flight=4*u*(1-u)
    const x=cos(a)*d,y=sin(a)*d
    c.save();c.translate(x,y)
    circle(c,0,0,4,'#261a1966')
    c.translate(0,-flight*(27+64*(j%4)/3));c.rotate(a+u*(5+j%4))
    const size=(.51+j%3*.3)*(1-u)*Math.min(1.5,r/190)
    c.scale(size,size)
    path(c,'M-8 -2L-2 -8L6 -5L9 4L0 8L-5 4Z','#542f24','#ffcd66',1)
    path(c,'M-8 -2L-2 -8L6 -5L-1 2Z','#eb9645')
    c.restore()
  }
}

function shock(c,art,f,u){
  const r=f.r,solid=f.kind==='quake'||f.kind==='finale',roar=f.kind==='roar'
  const front=1-(1-u)**4,final=f.kind==='finale'
  const fade=1-ease((u-.23)/.77)
  if(solid){
    const size=r*2.24*(1-(1-u)**8)
    light(c,art,'fault',0,0,size,size,.96*fade,f.x*.17)
    if(final){
      const height=267*pulse(u,.23,.94)
      for(const side of sides){
        c.save();c.scale(side,1)
        light(c,art,'shards',151,58-height*.45,319,height,.81*fade)
        c.restore()
      }
    }
    debris(c,r,u)
  }
  if(roar){
    for(let j=0;j<3;j++){
      const d=r*Math.max(0,front-.15*j)
      circle(c,0,0,d,'#ffe796b3',3*(1-u))
    }
  }
  const size=r*front*2.32
  light(c,art,'flame',0,0,size,size,(solid?.96:.65)*fade,u*1.23)
  if(f.kind==='counter')light(c,art,'charm',0,0,size*.91,size*.91,fade*.61,-u*.73)
  c.save();c.globalCompositeOperation='lighter';c.globalAlpha*=1-u
  halo(c,0,0,r,ember,.38)
  for(let i=0;i<28;i++){
    c.rotate(TAU/28)
    const d=r*(.7+.22*cos(i*37))*front
    c.fillStyle=i%2?'#ffea87':'#ff791b'
    c.fillRect(d,-1,2+r*(1-u)*.18,1.25+i%3)
  }
  c.restore()
}
function sparks(c,art,f,u){
  const size=f.r*(1.5+1.24*ease(u/.28))
  light(c,art,'hit',0,0,size,size,1-u,f.a)
  c.rotate(f.a)
  c.globalCompositeOperation='lighter'
  c.globalAlpha*=1-u
  halo(c,0,0,f.r*1.32,ember)
  for(let i=0;i<10;i++){
    c.rotate(2.4)
    const d=f.r*(.23+(i%5)*.24)
    c.beginPath();c.moveTo(d*u,0);c.lineTo(d*(u+.32),0)
    c.lineWidth=i%3+1;c.strokeStyle=i%3?ivory:gold;c.stroke()
  }
}
function sweep(c,art,f,u){
  const side=f.index===1?-1:1
  const turn=f.a+side*(u*5-2.1),size=f.r*(1.92+.52*ease(u/.48))
  const fade=1-ease((u-.12)/.88)
  c.scale(1,.82)
  light(c,art,'slash',0,0,size,size,fade,turn)
  light(c,art,'slash',0,0,size*.89,size*.89,fade*.6,turn+PI-.44*side)
  if(f.index===2)light(c,art,'flame',0,0,size,size,fade*.72,-turn)
  c.rotate(turn)
  for(const s of sides){
    c.save();c.scale(s,s)
    for(let j=0;j<13;j++){
      const a=PI+(.093*j-1.4)*side,d=size*(.34+.048*cos(j*25))
      const x=d*cos(a),y=d*sin(a)
      halo(c,x,y,13+j%5*3,gold,fade*.7)
      circle(c,x,y,1.9,'#ffdc8490')
    }
    c.restore()
  }
}
function trail(c,art,length,width){
  light(c,art,'rush',-length*.48,0,length,width*2,.94)
  light(c,art,'rush',-length*.51,0,length*.86,width,.42,-.09)
}
function flying(c,art,f){
  const d=dist(f.origin,f.tip),size=f.kind==='dash'?95:
    f.kind==='fist'?f.heavy?147:f.r===65?105:78:f.kind==='tiger'?f.r*1.77:95
  c.globalAlpha*=sat((f.life-f.age)/.12)*ease(d/58)
  c.translate(f.tip.x-f.x,f.tip.y-f.y)
  c.rotate(f.a)
  trail(c,art,Math.min(d,306),size*.48)
  if(f.kind==='dash')return
  c.scale(1,cos(f.a)<0?-1:1)
  const x=-Math.min(size*.25,d*.26)
  halo(c,x,0,size*.9,ember,.65)
  if(f.kind==='palm'){
    c.translate(x,0);c.rotate(-f.a*(cos(f.a)<0?-1:1))
    light(c,art,'lotus',0,0,size*1.74,size*1.74,.77,f.age*5)
    sprite(c,art.palm,0,0,size)
  }else sprite(c,art[f.kind],x,0,size)
}
function anchor(c,art,f,u){
  const p=f.follow,e=f.target,reach=ease(f.age/.15)
  c.rotate(direction(p,e))
  const length=dist(p,e)*reach
  const amplitude=f.sign*Math.min(61,length*.3)
  const curl=amplitude*sin(PI*reach)
  c.globalAlpha*=1-ease((u-.72)/.28)
  // Tapered undulating strands meet at the gripping claw on the catch frame.
  c.save();c.globalCompositeOperation='lighter'
  for(let j=-1;j<=1;j++){
    c.beginPath();c.moveTo(0,0)
    for(let i=1;i<=20;i++){
      const t=i/20
      const y=curl*t+sin(PI*t)*(j*11+amplitude*sin(t*6-u*7)*.58)
      c.lineTo(t*length,y)
    }
    c.strokeStyle=j===0?'#ffdc82cd':'#33e1bf88';c.lineWidth=j===0?1.9:3;c.stroke()
  }
  c.restore()
  c.translate(length,curl);c.scale(1,e.x<p.x?-1:1)
  halo(c,0,0,65,'#25c896',.83)
  sprite(c,art.dragon,0,0,f.r)
}
export function drawMartial(c,art,f){
  const p=f.follow||f,u=sat(f.age/f.life),r=f.r
  c.save();c.imageSmoothingQuality='high';c.translate(p.x,p.y)
  if(f.flight)flying(c,art,f)
  else switch(f.kind){
    case 'spark':sparks(c,art,f,u);break
    case 'sweep':sweep(c,art,f,u);break
    case 'dragon':anchor(c,art,f,u);break
    case 'coil':{
      const size=r*(1.23+.98*pulse(u,.32,1))
      light(c,art,'coil',0,-13,size,size*.9,ease(u/.15)*(1-ease((u-.4)/.6)),u*4.7-1.8)
      break
    }
    case 'hammer':{
      const y=295*(1-sat(2*u)**2)
      light(c,art,'charm',0,0,296,296,.92*(1-u),u*2)
      light(c,art,'rush',0,-y-150,321,113,1-u,PI*.5)
      c.globalAlpha*=sat((1-u)*2)
      halo(c,0,-y,80,gold)
      sprite(c,art.hammer,0,-y-r*.46,r*.59)
      break
    }
    case 'iron':case 'lion':case 'bell':{
      const lion=f.kind==='lion',bell=f.kind==='bell'
      c.globalAlpha*=ease(u/.15)*(1-ease((u-.38)/.62))*(lion?.89:.71)
      if(!lion&&!bell){
        // Build the breastplate from both shoulders, then lock at the centre.
        const size=132+45*ease(u/.31)
        light(c,art,'lotus',0,0,size,size,.8,-u*.6)
        cinders(c,u,87,151,25)
      }
      c.translate(0,lion?-91-36*u:bell?-29-65*(1-ease(u/.24)):-44*u)
      if(bell)light(c,art,'charm',0,0,r*1.68,r*1.68,.9,u*1.25)
      if(bell)c.rotate(sin(u*30)*.055*(1-u))
      halo(c,0,0,r*1.16,gold,.77)
      if(lion||bell)sprite(c,art[f.kind],0,0,r*(.89+.2*ease(u/.3)))
      else for(const side of sides){
        const img=art.iron,dx=61*(1-ease(u/.33)),width=r*.61
        c.drawImage(img,side>0?img.width/2:0,0,img.width/2,img.height,
          side>0?dx:-width-dx,-width,width,width*2)
      }
      break
    }
    default:shock(c,art,f,u)
  }
  c.restore()
}
