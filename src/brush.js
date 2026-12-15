import {TAU} from './geometry.js'

export function buffer(w,h=w){
  const b=document.createElement('canvas')
  b.width=w;b.height=h
  return b.getContext('2d')
}
// Return the backing pixels immediately, including on WebViews that defer GC.
export function releaseCanvas(canvas){
  if(canvas){canvas.width=0;canvas.height=0}
}
// Full-screen effects repeatedly rotate and scale the same few atlas cells.
// Keep just the cells used by this run, cropped once at their source size.
export function atlasTiles(sheet,rects){
  const tiles=Object.create(null)
  function tile(key){
    if(!tiles[key]){
      const [x,y,w,h]=rects[key],c=buffer(w,h)
      c.drawImage(sheet,x,y,w,h,0,0,w,h)
      tiles[key]=c.canvas
    }
    return tiles[key]
  }
  tile.clear=()=>{
    for(const key in tiles){
      releaseCanvas(tiles[key])
      delete tiles[key]
    }
  }
  return tile
}
const cached = new Map()
export function clearHalos(){
  for(const image of cached.values())releaseCanvas(image)
  cached.clear()
}
export function halo(c,x,y,r,color,opacity=1){
  let img=cached.get(color)
  if(!img){
    const g=buffer(128)
    if(!g)return
    const grad=g.createRadialGradient(64,64,0,64,64,64)
    grad.addColorStop(0,color)
    grad.addColorStop(.23,color+'9a')
    grad.addColorStop(.54,color+'3c')
    grad.addColorStop(1,color+'00')
    g.fillStyle=grad;g.fillRect(0,0,128,128)
    img=g.canvas;cached.set(color,img)
  }
  const a=c.globalAlpha
  c.globalAlpha=a*opacity
  c.drawImage(img,x-r,y-r,r*2,r*2)
  c.globalAlpha=a
}
export function circle(c,x,y,r,color,lw) {
  c.beginPath();c.arc(x,y,r,0,TAU)
  if(lw){c.lineWidth=lw;c.strokeStyle=color;c.stroke()}
  else{c.fillStyle=color;c.fill()}
}
// Repeated status icons (flames, snowflakes, seals) share their geometry.
// Keep the cache bounded even if a caller supplies animated path data.
const shapes=new Map()
export function path(c,d,fill,stroke,width=1){
  let p=shapes.get(d)
  if(!p){
    p=new Path2D(d)
    if(shapes.size<128)shapes.set(d,p)
  }
  if(fill){c.fillStyle=fill;c.fill(p)}
  if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.stroke(p)}
}
