import {summit} from './summit.js'

export function scenery(canvas,images) {
  const ctx = canvas.getContext('2d')
  const landscape = document.querySelector('#landscape')
  const immortal = summit(document.querySelector('#summit'),images)
  const leaves = Array.from({length:20}, () => [Math.random(),Math.random(),Math.random()])
  const stars = Array.from({length:108}, () => [Math.random(),Math.random(),Math.random()])
  let tx=0,ty=0,mx=0,my=0
  addEventListener('pointermove',e=>{
    tx = 1-2*e.clientX/innerWidth
    ty = 1-2*e.clientY/innerHeight
  })
  const leaf = new Path2D('M0 0L-9 -1L-6 -3L-11 -8L-3 -5L-4 -10L-1 -8L2 -16L4 -6L10 -10L8 -5L14 -6L7 -1L9 2L2 1Q0 6 -3 9Q0 4 0 0Z')
  return time=>{
    immortal(time)
    const w=innerWidth, h=innerHeight, dpr=Math.min(2,devicePixelRatio)
    if(canvas.width!==Math.round(w*dpr)||canvas.height!==Math.round(h*dpr)){
      canvas.width=Math.round(w*dpr); canvas.height=Math.round(h*dpr)
    }
    ctx.setTransform(dpr,0,0,dpr,0,0)
    ctx.clearRect(0,0,w,h)
    const u=Math.min(w/1300,h/740)
    mx+=(tx-mx)*.028; my+=(ty-my)*.028
    landscape.style.transform=w>h?`translate(${mx*.44}%,${my*.43}%)`:''
    for(const [a,b,s] of leaves){
      const t=time*(.018+s*.022)
      const y=((b+t)%1)*1.2-.1, x=((a+t*.66)%1)*1.2-.1
      if(w>=h && x>.04 && x<.44 && y>.12 && y<.77)continue
      ctx.save()
      ctx.translate(x*w+Math.sin(a*40+time*.68)*36*u, y*h+Math.sin(time*.9+b*12)*u*12)
      ctx.rotate(s*12+time*(s-.48)*2)
      const size = (.46+s*.76)*Math.max(.56,u)
      ctx.scale(size,size*Math.sin(a*9+time*1.5))
      ctx.fillStyle=s>.6?'#9e1810':'#bc4121'
      ctx.globalAlpha=.58+s*.36
      ctx.fill(leaf)
      ctx.restore()
    }
    ctx.globalCompositeOperation='lighter'
    for(const [x,y,n] of stars) {
      const j = 1+Math.sin(n*150+time*(.8+n*2))
      const px = (x+time*.016)%1*w, py = (y+200-time*(.012+n*.017))%1*h
      ctx.globalAlpha=j*.39
      ctx.fillStyle='#ffbb4e'
      ctx.beginPath();ctx.arc(px,py,Math.max(.6,n*2.6*u),0,Math.PI*2);ctx.fill()
      if(j>1.88) {
        const k=(j-1.88)*u*76
        ctx.fillRect(px-.55,py-k,1.1,2*k); ctx.fillRect(px-k,py-.55,2*k,1.1)
      }
    }
    ctx.globalAlpha=1
    ctx.globalCompositeOperation='source-over'
  }
}
