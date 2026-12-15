import {difficulties,difficulty} from './difficulty.js'
import {completed,place} from './campaign.js'
import {chapterName,regions} from './regions.js'
import {schools,schoolById} from './schools.js'
import {jadeHeading} from './panel-ui.js'
import {highestStamp} from './profiles.js'

function progress(book){
  const n=completed(book),s=schoolById(book.school)?.school||''
  if(!n&&!book.checkpoint)return '尚未修行'
  if(n===10)return s+' · 十境已破'
  return [s,chapterName(n)+' '+regions[n].name,book.checkpoint&&place(book.checkpoint)].filter(Boolean).join(' · ')
}
const bonus=n=>n===100?'原值':(n>100?'+':'')+(n-100)+'%'

export function sealsHTML(slots,summary=false){
  if(summary){
    const earned=schools.filter(s=>highestStamp(slots,s.id))
    if(!earned.length)return ''
    return '<div class="stamp-summary">最高通关'+earned.map(s=>
      '<span>'+s.school+' <b>'+highestStamp(slots,s.id)+'</b></span>').join('')+'</div>'
  }
  return '<h3>十境通关印</h3><div class="seals">'+schools.map(s=>
    '<div><strong>'+s.school+'</strong>'+difficulties.map(d=>{
      const won=slots[d.id].records.stamps.includes(s.id)
      return '<span class="'+(won?'earned':'')+'" aria-label="'+s.school+d.name+(won?'已获得':'未获得')+'">'+d.name+'</span>'
    }).join('')+'</div>').join('')+'</div>'
}

export function showDifficulty(overlay,slots,id){
  const paths=overlay.querySelector('.school-picker')
  const school=schoolById(paths.dataset.school)
  const cards=difficulties.map(d=>`
    <button class="realm-card" data-act="level" data-value="${d.id}" style="--tier:${d.tier}">
      <span class="realm-art"></span>
      <small class="saved">有存档</small>
      <span class="realm-pips" aria-hidden="true">${'<i></i>'.repeat(d.tier+1)}</span>
      <strong>${d.name}</strong><span class="realm-hint">${d.hint}</span>
    </button>`).join('')
  paths.inert=true
  overlay.insertAdjacentHTML('beforeend',`
    <div class="difficulty-layer">
      <section class="difficulty" role="dialog" aria-modal="true" aria-labelledby="difficulty-title">
        <h2 id="difficulty-title">选择难度</h2>
        <p class="chosen-path" style="--tint:${school.color}"><b>${school.school}</b> · ${school.name}</p>
        <div class="realm-cards">${cards}</div>
        <div class="difficulty-rule" aria-live="polite"></div>
        <div class="slot-progress"><span></span><button data-act="resume-slot"></button></div>
        <div class="school-buttons">
          <button data-act="back">重选流派</button>
          <button class="btn" data-act="accept-level"></button>
        </div>
      </section>
      <section class="panel jade-panel replace-slot" role="alertdialog" aria-modal="true" aria-label="另启修行" aria-describedby="replace-note" hidden>
        ${jadeHeading('另启修行')}
        <div id="replace-note" class="jade-body paper message"><p></p><p></p><p>保留战绩和通关印，其他难度不受影响。</p></div>
        <footer class="buttons"><button class="btn alt" data-act="back">取消</button>
          <button class="btn" data-act="accept-level">确认重开</button></footer>
      </section>
    </div>`)
  const layer=overlay.querySelector('.difficulty-layer')
  const panel=layer.querySelector('.difficulty'),replace=layer.querySelector('.replace-slot')
  const start=panel.querySelector('[data-act=accept-level]'),resume=panel.querySelector('[data-act=resume-slot]')
  let mode
  function choose(value){
    mode=difficulty(value)
    const book=slots[mode.id].book
    for(const card of panel.querySelectorAll('.realm-card')){
      const selected=card.dataset.value===mode.id
      card.setAttribute('aria-pressed',selected)
      card.querySelector('.saved').hidden=!slots[card.dataset.value].book.school
      if(selected)card.focus({preventScroll:true})
    }
    panel.querySelector('.difficulty-rule').innerHTML=`
      <span>小怪气血 <b>×${mode.mobHealth/100}</b></span>
      <span>小怪移速 <b>${bonus(mode.mobSpeed)}</b></span>
      <span>首领气血 <b>${bonus(mode.health)}</b></span>
      <span>敌方伤害 <b>${bonus(mode.damage)}</b></span>
      <div class="rank-speed">
        <strong>精英与首领</strong>
        <span>移速 <b>${bonus(mode.eliteSpeed)}</b></span>
        <span>弹速 <b>${bonus(mode.eliteShotSpeed)}</b></span>
        <span>冷却 <b>${bonus(mode.eliteCooldown)}</b></span>
        <span>精英预警 <b>${bonus(mode.eliteWarning)}</b></span>
        <span>首领预警 <b>${mode.hideBossWarnings?'部分招式':bonus(mode.bossWindup)}</b></span>
      </div>`
    panel.querySelector('.slot-progress span').textContent=book.school?progress(book):'各难度进度独立保存'
    resume.hidden=!book.school
    resume.dataset.value=mode.id
    resume.textContent=completed(book)===10?'查看长卷':'继续旧档'
    start.textContent=book.school?'另启修行':'踏入仙途'
  }
  function confirm(open){
    if(open){
      const [old,next]=replace.querySelectorAll('p')
      old.textContent=mode.name+' · '+progress(slots[mode.id].book)
      next.textContent='将覆盖以上进度，以「'+school.school+'」从第一关重新开始。'
    }
    panel.hidden=open
    replace.hidden=!open
    const focus=open?replace.querySelector('[data-act=back]'):start
    focus.focus({preventScroll:true})
  }
  choose(id)
  return {
    choose,confirm,school:school.id,
    get id(){return mode.id},
    close(){
      layer.remove()
      paths.inert=false
      paths.querySelector('[data-act=enroll]').focus({preventScroll:true})
    }
  }
}
