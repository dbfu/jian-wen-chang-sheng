import {buffer,circle,halo,path,releaseCanvas} from './brush.js'
import {TAU} from './geometry.js'
import {ease,pulse} from './motion.js'
import {light as frostLight} from './arcana-art.js'
import {light as goldLight} from './martial-art.js'

const {cos,sin,PI}=Math
const styles={
  swords:{ink:'#004048',glow:'#08e8bb',light:'#bcfff3',count:3,speed:.72,scale:.93,draw:jadeBlade},
  frost:{ink:'#132973',glow:'#439aff',light:'#c5faff',count:6,speed:-.32,scale:.78,draw:iceCrystal},
  body:{ink:'#712303',glow:'#ff9b13',light:'#fff3ab',count:8,speed:.18,scale:.83,draw:lotusPlate},
  phoenix:{ink:'#57052f',glow:'#ff294b',light:'#ffcb73',count:3,speed:-.62,scale:1,draw:flameFeather}
}

function jadeBlade(c){
  // The trailing edge peels away from the sphere like a brush stroke.
  path(c,'M-80 18Q-77 -49 -21 -65L-8 -65Q-77 -37 -80 18','#32ffdb97')
  path(c,'M-76 1Q-62 -54 -23 -66Q-58 -52 -76 1 M-42 -60Q-30 -70 -4 -74L-22 -69Z','#a6ffed')
  path(c,'M-69 -11Q-73 -50 -35 -64Q-65 -44 -69 -11 M-48 -60Q-26 -81 14 -78Q-26 -76 -48 -60','#75ffdbc0')
  path(c,'M-23 -70L-14 -76L-8 -75L-16 -71Z M-49 -55L-45 -62L-42 -60Z','#ffeebb')
  halo(c,3,-65,22,'#16ffc5',.86)
  path(c,'M-27 -66H-10V-63H-27L-32 -65Z','#b67027','#ffe598',1)
  path(c,'M-12 -68L16 -67L35 -63L16 -61L-12 -62Z','#00cdad','#084544',1.5)
  path(c,'M-12 -68L16 -67L35 -63L-11 -65Z','#f5fff8')
  path(c,'M-12 -62L16 -61L35 -63L-10 -64Z','#74ffe0')
  path(c,'M-6 -74Q-18 -73 -15 -65Q-18 -57 -6 -56L-11 -65Z','#d98a2a','#fff0ad',1.2)
  path(c,'M-17 -65L-12 -68L-8 -65L-12 -62Z','#f7ffdd')
}

function iceCrystal(c){
  halo(c,0,-66,24,'#58cfff',.82)
  path(c,'M-30 -56L-10 -67L0 -61L10 -67L30 -56L16 -57L0 -53L-16 -57Z','#418cfc6a','#92ecff',.9)
  for(const side of [-1,1]){
    c.save();c.scale(side,1)
    path(c,'M2 -58L9 -68L22 -74L12 -61Z','#407fff','#b3f9ff',1)
    path(c,'M2 -58L22 -74L12 -61Z','#81e8ff')
    path(c,'M10 -60L25 -64L18 -58Z','#ecffff')
    c.restore()
  }
  path(c,'M0 -89L7 -66L0 -53L-7 -66Z','#3a83f7','#d4ffff',1.2)
  path(c,'M0 -87L-7 -66L0 -63L7 -66Z','#71c8ff')
  path(c,'M0 -87L-7 -66L0 -63Z M0 -63L7 -66L0 -53Z','#eefeff')
  path(c,'M0 -82L2 -67L0 -63Z','#a9ffff')
}

function lotusPlate(c){
  // Scalloped lamellae, gold edging and a raised lotus bud.
  path(c,'M-24 -59Q-11 -60 0 -72Q11 -60 24 -59L17 -55Q7 -55 0 -50Q-7 -55 -17 -55Z','#7e310bde','#ffcd56',1.4)
  path(c,'M-23 -59Q-10 -58 0 -69Q10 -58 23 -59Q9 -56 0 -53Q-9 -56 -23 -59','#ed8818')
  for(const side of [-1,1]){
    c.save();c.scale(side,1)
    path(c,'M2 -55Q4 -66 19 -67Q14 -57 2 -55Z','#ad490b','#ffe884',1)
    path(c,'M4 -56L17 -66Q12 -57 4 -56','#ffce46')
    c.restore()
  }
  halo(c,0,-66,19,'#ffb01e',.84)
  path(c,'M0 -78Q-14 -65 0 -54Q14 -65 0 -78Z','#ffad17','#fff4a5',1.3)
  path(c,'M0 -77Q-12 -65 0 -55Z','#fff198')
  path(c,'M0 -71L4 -64L0 -58L-4 -64Z','#a53e0e','#fff594',.9)
  circle(c,0,-64,1.9,'#fffde3')
}

function flameFeather(c){
  halo(c,4,-65,29,'#ff2044',.88)
  path(c,'M-36 -50Q-9 -74 17 -69Q41 -65 57 -33Q37 -55 20 -51Q-12 -64 -36 -50','#9d0d36')
  path(c,'M-36 -50Q-13 -76 18 -68Q6 -75 -1 -74C27 -86 37 -53 54 -56Q51 -51 43 -52Q57 -44 63 -22Q37 -61 17 -57Q-14 -64 -36 -50','#f02a3e','#ff8551',1)
  path(c,'M-32 -54Q-11 -71 12 -64Q2 -70 -7 -69Q14 -74 34 -56Q7 -65 -7 -57Q-17 -59 -32 -54 M18 -72Q38 -60 47 -58Q29 -56 18 -72','#ffbb48')
  path(c,'M-28 -55Q-6 -68 14 -63Q-7 -64 -28 -55 M22 -54Q51 -50 63 -20Q43 -44 22 -54','#fff2aa')
  path(c,'M17 -79C30 -77 35 -61 52 -66C39 -58 31 -69 17 -79 M49 -51Q70 -43 68 -17Q65 -37 49 -51','#ff5654')
  path(c,'M-10 -60Q2 -58 20 -53Q1 -54 -10 -60','#ffc767')
}

// Only the current school needs a texture. Bake the facets and the translucent
// edge once, leaving the face and torso completely clear even during a flash.
const extent=96
let texture
export function clearShield(){
  releaseCanvas(texture?.canvas)
  texture=null
}
function shieldTexture(style){
  if(texture?.style===style)return texture.canvas
  clearShield()
  const c=buffer(extent*4)
  if(!c)return
  c.scale(2,2);c.translate(extent,extent);c.lineJoin='round'
  const {ink,glow,light,count,draw,scale}=style
  const g=c.createRadialGradient(0,0,37,0,0,85)
  g.addColorStop(0,ink+'00')
  g.addColorStop(.28,ink+'32')
  g.addColorStop(.47,glow+'43')
  g.addColorStop(.54,glow+'b8')
  g.addColorStop(.57,light)
  g.addColorStop(.61,ink+'c4')
  g.addColorStop(.65,glow+'41')
  g.addColorStop(1,glow+'00')
  circle(c,0,0,85,g)
  circle(c,0,0,63,light,1.15)
  circle(c,0,0,58,light+'74',.75)
  for(let j=0;j<count;j++){
    c.save();c.translate(0,-65*(1-scale));c.scale(scale,scale)
    draw(c)
    c.restore()
    c.rotate(TAU/count)
  }
  // Uneven highlights keep each facet distinct against bright scenery.
  c.globalCompositeOperation='source-atop'
  const sheen=c.createLinearGradient(-52,-60,52,60)
  sheen.addColorStop(0,light+'96')
  sheen.addColorStop(.19,glow+'00')
  sheen.addColorStop(.44,ink+'58')
  sheen.addColorStop(.62,glow+'00')
  sheen.addColorStop(.8,light+'5a')
  sheen.addColorStop(1,ink+'42')
  c.fillStyle=sheen;c.fillRect(-extent,-extent,extent*2,extent*2)
  texture={style,canvas:c.canvas}
  return c.canvas
}

// The glints travel independently of the ornaments. On a dodge or revival
// only the thin gold light remains, so immunity cannot be mistaken for armor.
function glints(c,t,color,bright){
  c.save();c.globalCompositeOperation='lighter'
  c.rotate(t*1.34)
  for(let j=0;j<2;j++){
    c.rotate(PI)
    path(c,'M-52 -32Q-34 -62 0 -62Q-35 -59 -52 -32',bright?'#fff2ab':'#bffaff8a')
    halo(c,0,-61,bright?20:14,color,.84)
    path(c,'M-9 -61L-2 -62L0 -68L1 -62L9 -61L1 -60L0 -54L-2 -60Z','#ffffe8')
  }
  c.restore()
}

export function drawShield(c,w,h,t,art){
  const hero=w.hero,armor=w.armor
  if(!armor&&!hero.invincible)return
  const style=styles[w.school]
  c.save();c.translate(h.x,h.y-4)
  if(armor){
    let end=0
    for(const layer of hero.shields)if(layer.value>0)end=Math.max(end,layer.end)
    const age=t-hero.motion.shieldAt
    const open=ease(age/.16),flash=pulse(age,.16,.48)
    const strength=Math.min(1,armor/24)
    const size=.86+.14*open+.055*flash+.012*sin(3*t)
    c.scale(size,size)
    c.save()
    c.globalAlpha*=(.35+.65*open)*(.72+.22*strength)*(.38+.62*ease((end-t)/.4))
    if(w.school==='phoenix')goldLight(c,art.martial,'flame',0,0,178,178,.51,t*.79)
    const rim=shieldTexture(style)
    c.save();c.rotate(t*style.speed-.34*(1-open))
    if(rim)c.drawImage(rim,-extent,-extent,extent*2,extent*2)
    else circle(c,0,0,64,style.light,2)
    c.restore()
    if(w.school==='frost')frostLight(c,art.arcana,'frost',0,0,168,168,.59,t*.54)
    if(w.school==='body')goldLight(c,art.martial,'charm',0,0,162,162,hero.ultGuard?.14:.29,-t*.35)
    if(flash>0){
      c.save();c.globalAlpha*=flash
      circle(c,0,0,64+15*ease(age/.46),style.light,1.8)
      c.restore()
    }
    const base=c.globalAlpha
    for(let j=0;j<14;j++){
      const v=(t*(.56+.1*(j%4))+j*.618)%1
      const a=2.4*j+t*style.speed*.72,r=65+v*(9+j%5*3)
      const x=cos(a)*r,y=sin(a)*r
      c.globalAlpha=base*sin(PI*v)
      if(j%3===0)halo(c,x,y,9,style.glow,.8)
      circle(c,x,y,1+j%3*.36,style.light)
    }
    if(!hero.invincible){
      c.globalAlpha=base
      glints(c,t,style.glow,false)
    }
    c.restore()
  }
  if(hero.invincible>0){
    c.globalAlpha*=.3+.7*ease(hero.invincible/.18)
    if(armor)c.scale(.9,.9)
    circle(c,0,0,61,'#fff4bb94',1.3)
    glints(c,t,'#ffca54',true)
  }
  c.restore()
}

export function shieldImpact(c,f){
  const u=f.age/f.life,broken=f.kind==='shards'
  c.save();c.translate(f.x,f.y-4);c.rotate(f.a)
  c.globalAlpha*=1-u
  c.globalCompositeOperation='lighter'
  const r=f.r+(broken?38:14)*(1-(1-u)**3)
  c.save();c.scale(r/66,r/66)
  path(c,'M28 -60C84 -33 84 33 28 60C74 30 74 -30 28 -60',f.color)
  path(c,'M45 -48Q87 0 45 48Q82 0 45 -48','#fffce7')
  halo(c,66,0,38,f.color)
  c.restore()
  const n=broken?20:8
  for(let j=0;j<n;j++){
    const a=(broken?j*TAU/n:(j-3.5)*.16)+.11*sin(j*13)
    const d=f.r+u*(broken?76:35)*(1+.48*sin(j*17))
    c.save();c.translate(cos(a)*d,sin(a)*d)
    c.rotate(a+(j%2?1:-1)*u*(broken?6:1))
    const size=(1-u*.7)*(.74+.32*cos(j*9))
    c.scale(size,broken?size:size*.43)
    if(j%3===0)halo(c,0,0,17,f.color)
    path(c,'M-10 0L-3 -4L13 0L1 3Z',f.color,'#fff9db',1.2)
    c.restore()
  }
  c.restore()
}
