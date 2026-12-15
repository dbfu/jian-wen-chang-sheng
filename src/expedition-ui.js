import {rankTitle,schoolById} from './schools.js'
import {atlasHTML,detailHTML,panAtlas} from './atlas.js'
import {fortunesFor} from './fortunes.js'
import {tradition} from './traditions.js'
import {regions,rewards,chapterName,bossHint} from './regions.js'
import {clock} from './catalog.js'
import {freshBuild,rankAt,buildState,completed,claim,nextReward,place,bossLeg} from './campaign.js'
import {spell,loadoutGrid,boonCards,equipped} from './manual.js'
import {boonSpell} from './emblems.js'
import {difficulty} from './difficulty.js'
import {metrics} from './panel-ui.js'

export function titleScreen(b){
  const n=completed(b),r=b.checkpoint,i=Math.min(n,9)
  const first=!n&&!r
  document.querySelector('.start strong').textContent=first?'开始修行':n===10?'登仙长卷':'继续修行'
  const el=document.querySelector('#progressNote')
  el.hidden=first
  document.querySelector('.journey-actions').hidden=first||!b.school
  el.textContent=difficulty(b.difficulty).name+' · '+(schoolById(b.school)?.school||'尚未择道')+' · '+
    (n===10?'十境已破 · '+rankTitle(b.school,10):chapterName(i)+' '+regions[i].name+' · '+
    (nextReward(b.build,n)?'待选功法':r?place(r):rankTitle(b.school,n)))
}
export function scrollView(overlay,b,selected,showPortraits,fly=false,summary=''){
  const vertical=matchMedia('(orientation:portrait)').matches
  overlay.innerHTML=atlasHTML(b,selected,vertical,fly)
  overlay.querySelector('.scroll-map header').insertAdjacentHTML('beforeend',summary)
  const view=overlay.querySelector('.viewport'),strip=view.firstElementChild
  const list=[...view.querySelectorAll('.station')]
  function focus(i,instant=false){
    selected=Math.max(0,Math.min(9,i))
    list.forEach((p,k)=>p.setAttribute('aria-pressed',k===selected))
    const p=list[selected]
    overlay.querySelector('footer').innerHTML=detailHTML(b,selected)
    overlay.querySelector('.prev').disabled=selected===0
    overlay.querySelector('.next').disabled=selected===9
    view.scrollTo({left:p.offsetLeft-view.clientWidth/2,top:p.offsetTop-view.clientHeight/2,behavior:instant?'instant':'smooth'})
  }
  if(!vertical)view.addEventListener('wheel',e=>{
    if(Math.abs(e.deltaY)>Math.abs(e.deltaX)){e.preventDefault();view.scrollLeft+=e.deltaY}
  },{passive:false})
  strip.addEventListener('focusin',e=>{
    if(e.target.matches(':focus-visible')&&e.target.dataset.act==='point')focus(Number(e.target.dataset.value))
  })
  focus(selected,true)
  const layer=overlay.querySelector('.panorama')
  const motion=matchMedia('(prefers-reduced-motion: reduce)')
  let stopPan
  function syncMotion(){
    stopPan?.()
    stopPan=motion.matches?null:panAtlas(view,layer,vertical)
  }
  syncMotion()
  motion.addEventListener('change',syncMotion)
  showPortraits(view)
  return {focus,get index(){return selected},disconnect(){
    motion.removeEventListener('change',syncMotion)
    stopPan?.()
  }}
}
const action=(act,val,label,extra='')=>'<button data-act="'+act+'" data-value="'+val+'" '+extra+'>'+label+'</button>'
// Use each school's own painted techniques and heart arts for its nine pairs.
// Swords has an independent icon sheet, so those values are emblem ids.
const fortuneArt={
  swords:[[6,3],[4,2],[18,15],[17,14],[16,7],[9,19],[5,20],['boon-storm',1],['boon-life',0]],
  frost:[[0,2],['ward',6],[7,1],['mirror',10],[5,3],['freeze','chain'],['meteor',4],[8,9],['stars',13]],
  body:[[1,'shell'],[3,2],[8,9],[7,4],[10,5],[6,18],['guard','barrage'],[13,'quake'],[16,14]],
  phoenix:[[2,0],[15,8],[10,5],[7,6],[12,4],[11,3],[1,9],[13,16],[14,17]]
}
const phrases=text=>'<span>'+text.replaceAll('，','，</span><span>')+'</span>'
function fortuneCard(run,[name,text],i){
  const ref=fortuneArt[run.skill][run.index-1][i]
  const kit=tradition(run.skill)
  const emblem=run.skill==='swords'?ref:typeof ref==='string'?kit.rewards[run.skill+'-'+ref][2]:kit.skills[ref].icon
  const effect=phrases(text).replace(/(\d+(?:\.\d+)?%?)/g,'<em>$1</em>')
  return action('fortune',i,`<span class="fortune-art">${spell(emblem)}</span>
    <span class="fortune-seal" aria-hidden="true">${'壹贰'[i]}</span>
    <strong>${name}</strong><span class="fortune-effect">${effect}</span>`)
}
function guardianScene(index,detail){
  const area=regions[index]
  return `<div class="guardian-scene" style="--scenery:var(--art-${area.id});--accent:${area.accent}">
    <div class="guardian-portrait"><canvas width="512" height="512" data-region="${area.id}" aria-hidden="true"></canvas></div>
    <span>${chapterName(index)} · ${area.name}</span>
    <strong>${area.boss}</strong>${detail}
  </div>`
}
export function fortuneHTML(r){
  const thunder=r.index>=8?`<small>蓄雷 ${r.bolts} 道 · 主修合击唤雷</small>`:''
  return guardianScene(r.index,'<p>'+phrases(bossHint(r))+'</p>'+thunder)+`
  <p class="guardian-meta"><b>${schoolById(r.skill).school}</b>任选一项 · 再战保留</p>
  <div class="fortune-cards">${fortunesFor(r).map((option,i)=>fortuneCard(r,option,i)).join('')}</div>
  <button class="home-link" data-act="home">返回山门</button>`
}
function buildProfile(s,n,extra=''){
  if(!s)return '<aside class="build-profile"><h3>尚未择道</h3>'+extra+'</aside>'
  const rank=rankTitle(s.id,n)
  return `<aside class="build-profile" data-school="${s.id}">
    <div class="build-identity">
      <h3${rank.length>4?' class="long-rank"':''}><b>${s.school}</b>${rank}</h3>
      <span>已破 ${n} / ${regions.length} 境</span>
      <div class="build-ultimate">${spell(s.icon)}<small>绝技</small>${s.name}</div>
      <p>${s.gifts[n]||s.verse}</p>
    </div>${extra}
  </aside>`
}
function mainChoices(state,compact=false){
  const {skills}=state.kit
  return state.links.map(c=>{
    const main=state.isMain(c.id),label=main?'主修':'改修'
    const body=compact?label+' · '+c.name:
      `${spell('combo-'+c.id)}<strong>${c.name}</strong><b>${label}</b>
       <small>${skills[c.a].name} ＋ ${skills[c.b].name}</small>`
    return action('master',c.id,body,'aria-pressed="'+main+'"'+(main?' disabled':''))
  }).join('')
}
export function buildSummary(b,state=buildState(b)){
  const boons=[b.dan,b.soul,b.fate].map(id=>state.kit.rewards[id]).filter(Boolean)
  const row=(name,content)=>'<section class="build-row"><h3>'+name+'</h3>'+content+'</section>'
  const pairs=mainChoices(state)
  const gifts=boons.map(r=>'<span>'+boonSpell(r)+r[1]+'</span>').join('')
  return '<div class="build-summary">'+
    row('功法',loadoutGrid(state,null,'build-skills'))+
    row('合击',pairs?'<div class="build-pairs">'+pairs+'</div>':'<p>修习两门搭档功法后解锁合击</p>')+
    row('破境',gifts?'<div class="build-boons">'+gifts+'</div>':'<p>通过第二关后可选破境奖励</p>')+'</div>'
}
function trainingGrid(state,options){
  const cards=options.map(([id,name,icon,text])=>{
    const level=state.lv[id]
    const pairs=!level&&id<=10?state.kit.combos.filter(c=>
      c.a===id&&state.lv[c.b]||c.b===id&&state.lv[c.a]):[]
    const badge=pairs.length?pairs.map(c=>c.name).join('、'):id>10?'心法':level?'升至'+'一二三'[level]+'重':'新习'
    return action('claim',id,spell(icon)+'<b>'+name+'</b><small>'+badge+'</small><span>'+text+'</span>')
  }).join('')
  return '<div class="training">'+cards+'</div>'
}
export function buildEditor(b,draw,persist,done){
  const n=completed(b)
  let draft=structuredClone(b.build),reset=false
  function render(){
    const state=buildState(draft)
    const reward=nextReward(draft,n)
    const school=schoolById(b.school)
    const bonus=reward&&reward.key!=='cards'
    const links=reward?mainChoices(state,true):''
    const master=links?'<div class="master">'+links+'</div>':''
    const canSwitch=!reset&&state.links.some(c=>!state.isMain(c.id))
    const warning=canSwitch?'只改主修可保留存档点，确认重配会重打本关。':'确认重配会重打本关，关闭可保留存档点。'
    const note=b.checkpoint&&n?'<p class="checkpoint-note">'+warning+'</p>':''
    const confirm=reward?(reset?'取消重配':'稍后再选'):reset?(b.checkpoint?'确认并重打本关':'确认搭配'):'完成'
    const buttons='<div class="buttons">'+(n?action('rebuild',0,'重新分配','class="btn alt"'):'')+
      action('commit',0,confirm,'class="btn"')+'</div>'
    if(bonus){
      const gift=school?school.name+'　·　'+(school.gifts[n]||rankTitle(b.school,n)):''
      const body=`<p class="offer-stage">${school?.school||'尚未择道'} · 已破 ${n} 境</p>
        <p class="offer-meta">${gift}</p>${boonCards(reward.options)}
        ${equipped(state,true)}<div class="choiceFoot">${master}${buttons}</div>${note}`
      draw(reward.title,body,'offer')
      return
    }
    const profile=buildProfile(school,n,reward?equipped(state,true)+master:'')
    const content=reward?trainingGrid(state,reward.options):buildSummary(draft,state)
    const tip=n?note:'<p>通过第一关后，可在此免费重配功法。</p>'
    draw(reward?.title||'整理功法',profile+content+'<footer>'+tip+buttons+'</footer>',
      reward?'build-panel studying':'build-panel')
  }
  render()
  return (act,val)=>{
    if(act==='claim'){
      if(!claim(draft,n,val))return
      if(!reset){b.build=structuredClone(draft);persist()}
    }
    if(act==='rebuild'){reset=true;draft=freshBuild(b.school)}
    if(act==='master'&&buildState(draft).linked(val))draft.main=val
    if(act==='commit'){
      if(!nextReward(draft,n)){
        if(b.checkpoint&&reset)b.checkpoint=null
        else if(b.checkpoint&&buildState(draft).linked(draft.main))b.checkpoint.build.main=draft.main
        b.build=draft;persist()
      }
      done()
      return
    }
    render()
  }
}
function battleStats(w,level=w.level){
  return metrics([
    ['hourglass','本关用时',clock(w.run.seconds+w.time)],
    ['kill','斩妖总数',w.kills],
    ['tower','修行层数',level]
  ])
}

function primaryArt(w){
  return spell(w.linked(w.primary.id)?'combo-'+w.primary.id:w.kit.skills[0].icon)
}

function defeatAdvice(w){
  const tip=w.defeatTip||w.region.tactic
  const split=tip.indexOf(' · ')
  const move=split<0?'':`<strong>${tip.slice(0,split)}</strong>`
  const advice=split<0?tip:tip.slice(split+3)
  return `<div class="defeat-tip"><span>破招</span><div>${move}<p>${advice}</p></div></div>`
}

function bossDefeat(w,button){
  const ratio=Math.max(0,Math.min(1,w.boss.hp/w.boss.maxhp))
  const health=`<div class="guardian-hp">
    <div>剩余气血 <b>${Math.ceil(ratio*100)}%</b></div>
    <div class="guardian-bar" aria-hidden="true"><i style="width:${ratio*100}%"></i></div>
  </div>`
  const body=guardianScene(w.run.index,health)+`
    <p class="guardian-meta"><b>${w.difficulty.name}</b>${w.ultSkill.school} · ${primaryArt(w)}${w.primary.name}</p>
    <div class="defeat-report">
      ${defeatAdvice(w)}
      ${battleStats(w)}
    </div>
    <div class="buttons">${button('重打本关','restart','alt')}${button('再战首领','retry')}</div>
    <button class="home-link" data-act="home">返回山门</button>`
  return {title:'修行受挫',body,guardian:true}
}
export function resultHTML(w,b,button){
  const {index:i,replay}=w.run
  const won=w.mode==='won',r=w.region,n=completed(b)
  if(!won&&bossLeg(w.run))return bossDefeat(w,button)

  const cleared=won&&!replay,ending=cleared&&n===regions.length
  const title=!won?'修行受挫':replay?'重游告捷':ending?rankTitle(b.school,n):r.name+' · 已破'
  const caption=won?r.clear:'从 '+place(w.run)+' 开始重试'
  const stage=cleared&&!ending?chapterName(i):chapterName(i)+' · '+r.name
  let note,actions
  if(!won){
    note=defeatAdvice(w)
    actions=button('重打本关','restart','alt')+button('重试本波','retry')
  }else if(replay){
    note='<p>重游结束，主线进度不变。</p>'
    actions=button('登仙长卷','maps')
  }else{
    const gift=w.ultSkill.gifts[n]||rewards[i].split(' · ')[1]
    const progress=ending?'总用时 '+clock(b.total):'已开启 '+regions[n].name
    const rank=ending?`<b class="clear-seal">十境通关印 · ${w.ultSkill.school} · ${w.difficulty.name}</b>`:rankTitle(b.school,n)
    note=`<p><strong>${rank}</strong> · ${gift}</p><p>${progress}</p>`
    actions=ending?button('登仙长卷','maps'):
      button(nextReward(b.build,n)?'领取破境奖励':'前往'+regions[n].name,'proceed')
  }
  const body=`<div class="jade-body report">
      <div class="paper">
        <div class="report-meta"><span><b class="mode-seal">${w.difficulty.name}</b>${stage}</span>
          <span>${primaryArt(w)}${w.primary.name}</span></div>
        ${battleStats(w,cleared?rankAt(n):w.level)}
      </div>
      <div class="report-note">${note}</div>
    </div>
    <footer><div class="buttons">${actions}</div>
      ${cleared&&!ending?'<button class="home-link" data-act="maps">查看长卷</button>':''}
      <button class="home-link" data-act="home">返回山门</button>
    </footer>`
  return {title,caption,body}
}
