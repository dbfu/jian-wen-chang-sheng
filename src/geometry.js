export const TAU = Math.PI*2
export const clamp = (v,min,max) => Math.min(max,Math.max(min,v))
export const roll = (min,max) => min+Math.random()*(max-min)
export const dist = (a,b) => Math.hypot(a.x-b.x,a.y-b.y)
export const dist2 = (a,b) => (a.x-b.x)**2+(a.y-b.y)**2
export const direction = (a,b) => Math.atan2(b.y-a.y,b.x-a.x)
export const point = (p,a,r) => ({x:p.x+Math.cos(a)*r,y:p.y+Math.sin(a)*r})
export const RADIUS = 810
export const WAVE = 36
export const WIND_RADIUS=35, WIND_LIFE=1.5
export const pos=({x,y})=>({x,y})
export const side=(a,b,p)=>(b.x-a.x)*(p.y-a.y)-(b.y-a.y)*(p.x-a.x)
export function onLine(p,a,b,r) {
  const dx=b.x-a.x,dy=b.y-a.y
  const u=clamp(((p.x-a.x)*dx+(p.y-a.y)*dy)/(dx*dx+dy*dy||1),0,1)
  return (a.x+dx*u-p.x)**2+(a.y+dy*u-p.y)**2<=r*r
}
export function crosses(a,b,p,q){
  return side(a,b,p)*side(a,b,q)<=0 && side(p,q,a)*side(p,q,b)<=0 &&
    side(a,b,p)!==side(a,b,q)
}
