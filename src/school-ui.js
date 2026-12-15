import {schools,schoolById} from './schools.js'
import './school.css'

// Sheet quadrant and face centre within it. Small avatars use a tighter crop.
const faces={
  swords:[0,0,.58,.43], frost:[1,0,.44,.43],
  body:[0,1,.56,.36], phoenix:[1,1,.45,.40]
}
export function portrait(canvas,{portraits},school,closeUp=false){
  const c=canvas.getContext('2d'),cell=portraits.naturalWidth/2
  const [col,row,x,y]=faces[school.id]
  const width=cell*(closeUp ? .65 : .98),height=width*canvas.height/canvas.width
  const cx=cell*(col+(closeUp?x:.5)),cy=cell*(row+(closeUp?y:.5))
  c.imageSmoothingQuality='high'
  c.drawImage(portraits,cx-width/2,cy-height/2,width,height,0,0,canvas.width,canvas.height)
}
export const playerPortrait=(art,s)=>portrait(document.querySelector('#portrait'),art,s,true)
export function libraryPortraits(panel,art){
  for(const canvas of panel.querySelectorAll('.school-guide canvas')){
    portrait(canvas,art,schoolById(canvas.parentElement.dataset.value),true)
  }
}
export function showSchools(overlay,art){
  const cards=schools.map((s,i)=>`
    <button type="button" class="path-option" data-act="equip" data-value="${s.id}" style="--tint:${s.color};--wash:${s.sky}" aria-pressed="false">
      <kbd>${i+1}</kbd><canvas width="440" height="422" aria-hidden="true"></canvas>
      <strong>${s.school}</strong><span class="path-style">${s.style}</span>
      <small class="path-gift">${s.shortGift??s.gifts[0]}</small>
      <span class="path-skill"><b>${s.name}</b><small>冷却 ${s.cooldown} 秒</small></span>
      <span class="path-description">${s.description}</span>
      <span class="path-ranks">${s.ranks[0]} → ${s.ranks[4]} → ${s.ranks[8]}<span class="path-title">${s.title}</span></span>
    </button>`).join('')
  overlay.hidden=false
  overlay.innerHTML=`<section class="school-picker" role="dialog" aria-modal="true" aria-label="选择修行流派">
    <h2>择道修行</h2>
    <p>四道择一，流派与绝技随你闯过十境</p>
    <div class="path-options">${cards}</div>
    <div class="school-buttons"><button data-act="home">返回山门</button><button data-act="enroll" class="btn" aria-live="polite"></button></div>
    </section>`
  overlay.querySelectorAll('canvas').forEach((canvas,i)=>portrait(canvas,art,schools[i]))
  highlight(overlay,schools[0])
}
export function highlight(overlay,s){
  const el=overlay.querySelector('.school-picker')
  el.dataset.school=s.id
  for(const button of el.querySelectorAll('[data-act=equip]'))button.setAttribute('aria-pressed',button.dataset.value===s.id)
  el.querySelector('[data-act=enroll]').textContent='选定流派 · '+s.school
  el.querySelector('[aria-pressed=true]').focus({preventScroll:true})
}
