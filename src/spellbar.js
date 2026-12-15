import {spell} from './emblems.js'

export function spellSlots(w){
  return [0,...w.studying].map(i=>{
    const linked=w.links.some(c=>w.isMain(c.id)&&(i===c.a||i===c.b))
    const {name,icon,text,title}=w.kit.skills[i],level=w.lv[i]
    const rank='一二三'[level-1]+'重'
    return `<div class="${linked?'linked':''}" tabindex="0" role="img" aria-label="${name} · ${rank}" aria-describedby="spell-tip-${i}">
      ${spell(icon)}<span>${level}</span>
    </div>
    <aside id="spell-tip-${i}" role="tooltip">
      <header><strong>${name}</strong><small>${rank}</small></header>
      <p>${text[0]}</p>
      ${level>=2?`<p><b>二重</b>${text[1]}</p>`:''}
      ${level>=3?`<p><b>${title}</b>${text[2]}</p>`:''}
    </aside>`
  }).join('')
}

export function setupSpellbar(bar,startDrag){
  let active,press
  function show(slot){
    active?.classList.remove('inspecting')
    active=slot
    active?.classList.add('inspecting')
  }
  function hide(){
    press=null
    show(null)
  }
  function pressSlot(e){
    if(e.button!==0||press)return
    if(e.pointerType==='mouse'){
      hide()
      return startDrag(e)
    }
    e.preventDefault()
    const slot=e.currentTarget
    slot.setPointerCapture(e.pointerId)
    press={slot,id:e.pointerId,x:e.clientX,y:e.clientY}
  }
  function draw(w){
    hide()
    bar.innerHTML=spellSlots(w)
    for(const slot of bar.querySelectorAll('div')){
      slot.onpointerdown=pressSlot
      slot.onpointerenter=e=>{
        if(e.pointerType==='mouse'&&!e.buttons&&!press)show(slot)
      }
      slot.onpointerleave=e=>{
        if(e.pointerType==='mouse'&&active===slot)hide()
      }
      slot.onfocus=()=>{
        if(!press&&slot.matches(':focus-visible'))show(slot)
      }
      slot.onblur=()=>{if(active===slot&&!press)hide()}
    }
  }
  bar.ownerDocument.addEventListener('pointerdown',e=>{
    if((active||press)&&!bar.contains(e.target))hide()
  })
  bar.oncontextmenu=e=>e.preventDefault()
  bar.onpointermove=e=>{
    if(press?.id!==e.pointerId)return
    const {x,y}=press
    if(Math.hypot(e.clientX-x,e.clientY-y)<=10)return
    // A swipe starting on a skill still controls the joystick.
    hide()
    startDrag(e,x,y)
  }
  bar.onpointerup=e=>{
    if(press?.id!==e.pointerId)return
    const {slot}=press
    press=null
    show(active===slot?null:slot)
  }
  bar.onpointercancel=bar.onlostpointercapture=e=>{
    if(press?.id===e.pointerId)hide()
  }
  return {draw,hide}
}
