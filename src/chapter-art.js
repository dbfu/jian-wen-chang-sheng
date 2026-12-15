import {buffer,circle,halo,path} from './brush.js'
import {TAU} from './geometry.js'
import {ease,motionFor} from './motion.js'
import {regions} from './regions.js'

export function bossArrival(run,reduced=false){
  const unit={type:5,skin:regions[run.index].art+5,x:0,y:0,timer:4,seed:1.6}
  unit.motion=motionFor(unit,1)
  const reveal=reduced?1.25:1.85
  return {run,unit,reduced,age:0,reveal,duration:reveal+(reduced?.25:.52)}
}

// The two battlefields meet under the same painted backdrop. The portrait
// has its own pose so it never advances the guardian's first attack.
export function drawArrival(view,w){
  const {c,w:width,h:height}=view
  const {age,reveal,duration,reduced,unit}=w.arrival
  const {accent,aura,boss,hint}=w.region
  const t=reduced?0:age
  const rise=ease(age/(reduced?.2:.65))
  const fade=w.boss?ease((duration-age)/(duration-reveal)):1
  const wide=width>height*1.21
  const scale=wide?Math.min(width/1200,height/650):Math.min(width/620,height/930)
  const map=view.art.maps[w.run.index],size=Math.max(width,height)*1.06
  c.save()
  c.globalAlpha=rise*fade
  c.drawImage(map,(width-size)/2,(height-size)/2,size,size)
  const shade=c.createLinearGradient(0,0,0,height)
  shade.addColorStop(0,'#020d1aef');shade.addColorStop(.43,'#06101ec7');shade.addColorStop(1,'#020b13f9')
  c.fillStyle=shade;c.fillRect(0,0,width,height)
  c.translate(width/2,height/2)
  c.scale(scale,scale)
  c.save()
  const x=wide?-263:0,y=wide?0:-170
  const land=w.boss&&!reduced?1-fade:0
  c.translate(x*(1-land)+(w.boss?.x??0)*land/scale,
    y*(1-land)+((w.boss?.y??0)-4)*land/scale)
  const enter=reduced?1:ease((t-.14)/.62)
  const portrait=475+84*(1-enter)
  const actorSize=portrait*(1-land)+(w.boss?.size??0)*land/scale
  c.save()
  c.scale(actorSize/portrait,actorSize/portrait)
  halo(c,0,0,420,aura,.65)
  c.globalCompositeOperation='lighter'
  view.ring({x:0,y:0},300+68*(1-enter),.18*t,true,.48)
  for(let j=0;j<54;j++){
    const a=j*2.4,r=155+(j*79+t*75)%225
    const x=r*Math.cos(a),y=r*Math.sin(a)
    const light=Math.sin(Math.PI*(r-155)/225)
    halo(c,x,y,10,accent,light)
    circle(c,x,y,light*2,'#fff3cc')
  }
  c.restore()
  c.globalAlpha=rise*(reduced?fade:1)
  view.actors.portrait(unit,0,30*(1-enter),actorSize,t,land,w.boss)
  c.restore()
  c.translate(wide?259:0,wide?0:287)
  c.textAlign='center'
  c.globalAlpha=rise*fade
  c.font='27px Song,serif';c.fillStyle=accent
  c.fillText('妖 潮 退 散',0,-89)
  for(const sign of [-1,1]){
    c.save();c.scale(sign,1);c.translate(92,-99)
    path(c,'M0 0L7 -5L14 0L7 5Z M18 0L21 -3L24 0L21 3Z M28 -1L128 0L28 1Z',accent)
    c.restore()
  }
  const ink=c.createLinearGradient(0,-50,0,47)
  ink.addColorStop(0,'#fffbe1');ink.addColorStop(.54,'#ffe1a1');ink.addColorStop(1,'#de8940')
  c.font='99px Brush,serif'
  c.fillStyle=ink
  c.shadowColor='#180808';c.shadowBlur=9
  for(let i=0;i<boss.length;i++){
    const u=reduced?rise:ease((age-.29-i*.066)/.29)
    c.globalAlpha=u*fade
    c.fillText(boss[i],(i-(boss.length-1)*.5)*106,36+(reduced?0:18*(1-u)))
  }
  c.globalAlpha=(reduced?rise:ease((age-.61)/.24))*fade
  c.font='29px Song,serif';c.fillStyle='#fff4dc'
  c.fillText(hint,0,115,497)
  c.restore()
}

// Each guardian occupies a single square on the transparent sheet.
export function guardianTile(sheet,n){
  const c=buffer(512),w=sheet.width/4,h=sheet.height/2
  c.imageSmoothingQuality='high'
  c.drawImage(sheet,n%4*w+1,Math.floor(n/4)*h+1,w-2,h-2,0,0,512,512)
  const p=c.getImageData(0,0,512,512)
  for(let j=3;j<p.data.length;j+=4)p.data[j]=(p.data[j]-132)*2.2
  c.putImageData(p,0,0)
  return c.canvas
}
