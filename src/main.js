import './style.css'
import {schools,schoolById,currentRealm,rankTitle} from './schools.js'
import {showSchools,highlight,playerPortrait,libraryPortraits} from './school-ui.js'
import {icon, drawButton} from './icons.js'
import {scenery} from './home.js'
import {Realm,realmName,ultimates,clock,WAVE,clamp} from './realm.js'
import {promotionFor,advancePromotion} from './breakthrough-art.js'
import {createPreloader} from './assets.js'
import {baseAssets,bossArt} from './boss-art.js'
import {mapArt} from './map-art.js'
import {enterMap} from './map-entry.js'
import './map-entry.css'
import {Painter,prepareArt,enemyPortrait} from './paint.js'
import {bossArrival} from './chapter-art.js'
import {comboGuide} from './boss-combos.js'
import {COUNTDOWN_SECONDS,CUE_FADE,beginCountdown,advanceCountdown} from './countdown.js'
import {ease} from './motion.js'
import {verses,stormCue} from './tribulation.js'
import {waveSweep} from './sweep.js'
import {regions,regionById,chapterName,waves,inDanger,bossHint} from './regions.js'
import {fortunesFor} from './fortunes.js'
import {startRun,clearMap,nextLeg,rankAt,completed,unlocked,place,bossLeg,nextReward} from './campaign.js'
import {practiceReplay} from './practice.js'
import {difficulty,difficulties,tacticFor,swordScar} from './difficulty.js'
import {loadSlots,saveSlot,refreshSlot,slotKey,restartSlot,recordOutcome} from './profiles.js'
import {showDifficulty,sealsHTML} from './difficulty-ui.js'
import {titleScreen,scrollView,resultHTML,fortuneHTML,buildEditor} from './expedition-ui.js'
import './atlas.css'
import './difficulty.css'
import './landscape.css'
import './scripture.css'
import './build.css'
import './offer.css'
import './fortune.css'
import './defeat.css'
import './panels.css'
import {jadeHeading,metrics} from './panel-ui.js'
import {paginatePanel} from './panel-pages.js'
import {selection,guideText,libraryBody,loadout} from './manual.js'
import {setupSpellbar} from './spellbar.js'
import {Sound} from './audio.js'
import {startFrameLoop} from './frame-loop.js'

const $ = s=>document.querySelector(s)
const setText=(el,val)=>{if(el.textContent!==String(val))el.textContent=val}
const world=$('#world'),home=$('#home'),hud=$('#hud'),overlay=$('#overlay'),battle=$('#battle')
document.querySelectorAll('[data-icon]').forEach(el=>el.innerHTML=icon(el.dataset.icon))
drawButton()
function load(key,fallback){
  try{return JSON.parse(localStorage.getItem('wdqm-'+key))??fallback}catch{return fallback}
}
function save(key,data){
  try{localStorage.setItem('wdqm-'+key,JSON.stringify(data))}catch{}
}
const settings={music:true,sfx:true,shake:true,numbers:true,mute:false,...load('settings',{})}
let storage
try{storage=window.localStorage}catch{}
const slots=loadSlots(storage)
let active=difficulty(load('difficulty','easy')).id,book=slots[active].book
let viewing=book.school||'swords',shelf=0
let picker,preferredDifficulty
let pendingRun,atlas,edit,fly=false
let panelPages
function persist(){
  try{
    if(!saveSlot(storage,slots[active])){
      $('#saveAlert').textContent='另一页面已更新存档，请刷新以载入最新进度'
      $('#saveAlert').hidden=false
      return
    }
    $('#saveAlert').hidden=true
  }catch{$('#saveAlert').textContent='浏览器无法保存进度，请勿关闭页面';$('#saveAlert').hidden=false}
  titleScreen(book)
}
titleScreen(book)
function syncBook(){
  for(const {id} of difficulties)refreshSlot(storage,slots,id)
  if(slots[active].book!==book){
    book=slots[active].book
    titleScreen(book)
    $('#saveAlert').hidden=true
  }
}
addEventListener('storage',e=>{
  if(difficulties.some(d=>slotKey(d.id)===e.key)&&!game&&!modal)syncBook()
})
const sound=new Sound(settings)
const button=(text,action,kind='')=>`<button class="btn ${kind}" data-act="${action}">${text}</button>`
const keys=new Set(),joystick=$('#joy')
const spellbar=setupSpellbar($('#spellbar'),startDrag)
let drag=null,game=null,renderer=null,modal='',previous=0,acc=0,noticeUntil=0
let intro,art
let portraits=[],portraitObserver
let lastHud='',lastRank=0
let recallHints=0,recallHintUntil=0
function updateSound(){
  const btn=$('[data-act=sound]')
  const muted=settings.mute||(!settings.music&&!settings.sfx)
  btn.innerHTML=icon(muted?'mute':'music')
  btn.title=muted?'开启声音':'关闭声音'
  btn.setAttribute('aria-label',btn.title)
  sound.update()
  save('settings',settings)
}
updateSound()
function stopDrag(){
  drag=null
  joystick.classList.remove('active')
  joystick.firstElementChild.style.transform=''
}
function resetInput(){
  keys.clear()
  stopDrag()
  spellbar.hide()
}
function clearPanel(){
  panelPages?.disconnect()
  panelPages=null
  portraitObserver?.disconnect()
  portraitObserver=null
  portraits=[]
  atlas?.disconnect()
  atlas=null
}
function close(){
  clearPanel()
  modal=''
  picker=null
  overlay.hidden=true;overlay.innerHTML=''
  resetInput();previous=performance.now()
}
function panel(name,title,body,canClose=true,extra='',caption=''){
  modal=name;resetInput()
  clearPanel()
  overlay.hidden=false
  overlay.innerHTML=`<section class="panel ${extra||'jade-panel'}" data-panel="${name}" role="dialog" aria-modal="true" aria-label="${title}">
    ${canClose?`<button class="close" data-act="close" title="关闭" aria-label="关闭">${icon('close')}</button>`:''}
    ${extra?`<h2>${title}</h2>`:jadeHeading(title,caption)}${body}</section>`
  panelPages=paginatePanel(overlay.firstElementChild)
  overlay.querySelector('button')?.focus({preventScroll:true})
}
const settingOn=key=>settings[key]&&(!['music','sfx'].includes(key)||!settings.mute)
function settingsPanel(){
  let opts=''
  for(const [key,title] of Object.entries({music:'背景乐曲',sfx:'战斗音效',shake:'画面震动',numbers:'伤害数字'})){
    opts+=`<button class="setting" data-act="toggle" data-value="${key}" role="switch" aria-checked="${settingOn(key)}">${icon(key)}${title}<i></i></button>`
  }
  panel('settings','游戏设置',`<div class="jade-body paper rows">${opts}</div>`)
}
function library(index=0){
  shelf=index
  panel('library','功法图鉴',libraryBody(index,viewing)+button('收起图鉴','close'),true,'wide scripture')
  libraryPortraits(overlay,art)
}
function guide(){
  panel('guide','玩法指南',`<div class="jade-body paper guide-book">${guideText}</div><footer>${button('明白了','close')}</footer>`)
}
function historyPanel(id=active){
  syncBook()
  const saved=slots[id].book
  const label=saved.school?(completed(saved)===10?'查看长卷':'继续修行')+' · '+schoolById(saved.school).school:'开始修行'
  const {recent,best,runs,wins}=slots[id].records
  const tabs=difficulties.map(d=>`<button data-act="history-mode" data-value="${d.id}" aria-pressed="${id===d.id}">${d.name}</button>`).join('')
  const stats=metrics([['retry','修行次数',runs],['tower','破关次数',wins],['kill','最高斩妖',best]])
  const body=recent.map(r=>{
    const rank=r.won&&r.region==='gate'?rankTitle(r.school,10):
      r.region==='gate'||r.won&&r.region==='storm'?rankTitle(r.school,9):realmName(r.level,r.school)
    return `<div class="run"><strong class="${r.won?'win':''}">${r.won?(r.region==='gate'?'飞升':'已破'):'陨落'}</strong>
      <span>${regionById(r.region).name}</span><span>${rank}</span><span>斩妖 ${r.kills}</span><span>${clock(r.time)}</span></div>`
  }).join('')
  panel('records','修行战绩',`<nav class="jade-tabs history-tabs" aria-label="修行难度">${tabs}</nav>
    <div class="jade-body paper history-book">
      <div class="history-runs">${stats}<h3>最近修行</h3>
        ${body||'<p class="empty-runs">'+icon('scroll')+'此难度尚无战绩</p>'}
      </div><div class="history-stamps">${sealsHTML(slots)}</div>
    </div><footer><button class="btn" data-act="resume-slot" data-value="${id}">${label}</button></footer>`)
  overlay.querySelector('.history-tabs [aria-pressed=true]').focus({preventScroll:true})
}
function canControl(){
  return !world.inert&&!surfaceLost&&(game?.mode==='play'||game?.mode==='countdown')
}
function pause(){
  if(!canControl()||(modal&&modal!=='pause'))return
  const wave=game.stage<8?'妖潮 '+(game.run.leg+1)+' / '+waves[game.run.index]:
    game.stage===8?'天雷 '+game.trial.hits.length+'/9':'首领战'
  const caption=`${game.difficulty.name} · ${game.region.name}　${game.phase}`
  panel('pause','修行暂停',`<div class="jade-body paper pause-book">
    <div class="pause-meta"><strong>${game.ultSkill.school} · ${currentRealm(game)}</strong>
      <span>${wave}</span><span>${icon('hourglass')}${clock(game.time+game.run.seconds)}</span><span>${icon('kill')}斩妖 ${game.kills}</span>
    </div>
    ${loadout(game)}
    </div><footer class="buttons">${button('退出修行','quit','alt')}${button('继续修行','close')}</footer>`,true,'',caption)
}
function finish(){
  sound.trial=false
  const {title,body,guardian,caption}=resultHTML(game,book,button)
  panel('over',title,body,false,guardian?'guardian-panel defeat-panel':'',caption)
  if(guardian){
    art.bosses.select(game.region)
    showPortraits()
  }
}
function showFortunes(){
  panel('fortune','本境机缘',fortuneHTML(pendingRun),false,'guardian-panel fortune-panel')
  showPortraits()
}
function saveOutcome(){
  if(game.outcomeSaved)return
  game.outcomeSaved=true
  const won=game.mode==='won'
  const region=game.region
  const result={school:game.school,region:region.id,level:won&&!game.run.replay?rankAt(completed(book)):game.level,kills:game.kills,time:game.run.seconds+game.time,won}
  recordOutcome(slots[active],result,won&&fly)
  persist()
}
function regionStyle(r){
  return `--accent:${r.accent};--scenery:var(--art-${r.id})`
}
function showPortraits(view){
  const canvases=[...overlay.querySelectorAll('canvas[data-region]')]
  portraits=canvases.map(canvas=>enemyPortrait(canvas,art,regionById(canvas.dataset.region),Number(canvas.dataset.type)||5))
  if(!view||typeof IntersectionObserver!=='function')return
  // Give every station a first frame for fast flings, then animate only near the viewport.
  const offscreen=new Set()
  portraitObserver=new IntersectionObserver(entries=>{
    for(const {target,isIntersecting} of entries){
      if(isIntersecting)offscreen.delete(target)
      else offscreen.add(target)
    }
  },{root:view,rootMargin:'80px'})
  portraits=portraits.map((paint,i)=>{
    const canvas=canvases[i]
    paint(performance.now()/1000)
    portraitObserver.observe(canvas)
    return t=>{if(!offscreen.has(canvas))paint(t)}
  })
}
function mapPicker(index=Math.min(9,completed(book))){
  goHome()
  modal='maps'
  overlay.hidden=false
  atlas=scrollView(overlay,book,index,showPortraits,fly,sealsHTML(slots,true))
  fly=false
}
function training(){
  goHome()
  edit=buildEditor(book,(heading,body,style='wide')=>panel('build',heading,body,true,style),persist,()=>mapPicker())
}
function enter(i=completed(book)){
  if(i===10){mapPicker();return}
  if(!unlocked(book,i))return
  if(!book.school){schoolPicker();return}
  if(nextReward(book.build,completed(book))){training();return}
  if(i===completed(book)&&book.checkpoint)resume(book.checkpoint)
  else resume(startRun(book,i))
}
function bestiary(id){
  const region=regionById(id)
  art.bosses.select(region)
  const tabs=regions.map(r=>`<button data-act="bestiary" data-value="${r.id}" aria-pressed="${r===region}">${r.name}</button>`).join('')
  const list=region.monsters.map(([name,description],index)=>`
    <div class="entry">
      <canvas width="184" height="184" data-region="${region.id}" data-type="${index+1}" aria-hidden="true"></canvas>
      <div><h3>${name}${index===3?'<small>精英</small>':''}</h3><p>${description}</p></div>
    </div>`).join('')
  panel('bestiary','妖兽图鉴',`
    <nav class="jade-tabs region-tabs" aria-label="秘境">${tabs}</nav>
    <div class="jade-body paper bestiary" style="${regionStyle(region)}">
      <div class="lord">
        <canvas width="512" height="512" data-region="${region.id}" aria-hidden="true"></canvas>
        <h3>${region.boss}</h3><p>${active==='easy'?region.tactic:region.hint+'。'}${tacticFor(regions.indexOf(region),active)}</p>
        <p>${comboGuide(region)}</p>
      </div>
      <div class="foes">${list}</div>
    </div>
    <footer class="buttons">${button('返回长卷','maps','alt')}
      <button class="btn" data-act="enter" data-value="${region.id}" ${unlocked(book,regions.indexOf(region))?"":"disabled"}>${unlocked(book,regions.indexOf(region))?"挑战此境":"尚未解锁"}</button>
    </footer>`,false)
  $('.region-tabs [aria-pressed=true]').focus({preventScroll:true})
  showPortraits()
}
function schoolPicker(id=active){
  goHome()
  modal='schools'
  preferredDifficulty=id
  showSchools(overlay,art)
}
function difficultyPicker(){
  if(modal!=='schools')return
  syncBook()
  modal='difficulty'
  picker=showDifficulty(overlay,slots,preferredDifficulty)
}
function activate(id){
  active=id
  book=slots[id].book
  save('difficulty',id)
  titleScreen(book)
}
function resumeSlot(id){
  syncBook()
  if(!slots[id].book.school){schoolPicker(id);return}
  activate(id)
  enter()
}
function acceptDifficulty(){
  const {id,school}=picker
  // A newer save must be shown before the player can replace it.
  if(refreshSlot(storage,slots,id)){
    modal='difficulty'
    picker.confirm(false)
    picker.choose(id)
    return
  }
  if(slots[id].book.school){
    if(modal!=='replace'){
      modal='replace'
      picker.confirm(true)
      return
    }
    restartSlot(slots[id])
  }
  activate(id)
  if(nextReward(book.build,completed(book))){
    book.school=book.build.school=school
    persist();training();return
  }
  const run=startRun(book,completed(book),school)
  if(run)resume(run)
}
function dismiss(){
  if(modal==='replace'){
    modal='difficulty'
    picker.confirm(false)
  }else if(modal==='difficulty'){
    preferredDifficulty=picker.id
    picker.close()
    picker=null
    modal='schools'
  }else if(['bestiary','build'].includes(modal))mapPicker()
  else if(!['choose','over','fortune','error'].includes(modal))close()
}
function choices(){
  modal='choose';resetInput();overlay.hidden=false
  overlay.innerHTML=selection(game)
}
function notice(text,duration=1.68){
  const n=$('#notice')
  n.classList.remove('body-ultimate','frost-ultimate','phoenix-ultimate')
  n.textContent=text;n.classList.remove('show')
  void n.offsetWidth
  n.classList.add('show');noticeUntil=game.time+duration
}
function onEvent(id,mobs){
  if(id==='sweep'){
    game.sweep=waveSweep(game.hero,mobs,matchMedia('(prefers-reduced-motion: reduce)').matches)
    return
  }
  if(id==='win')fly=!game.run.practice&&clearMap(book,game)
  if((id==='win'||id==='lose')&&!game.run.practice)saveOutcome()
  if(id==='win'||id==='level'){
    game.promotion=promotionFor(game,fly,matchMedia('(prefers-reduced-motion: reduce)').matches)
    if(game.promotion){
      resetInput()
      hud.inert=true
    }
  }
  sound.event(id==='ult'?game.ultSkill.id:id,id==='win'?game.promotion?.stage:undefined)
  if(id==='dash'&&game.swordPath&&game.stage<2&&recallHints<2){
    recallHints++;recallHintUntil=game.time+2.6
  }
  if(id==='message')notice(game.message)
  if(id==='resonate'&&game.firstLink&&game.time>=noticeUntil)notice(game.primary.name+(game.swordPath?' · 引剑':' · 合击'),1.25)
  if(id==='ult'){
    notice(game.ultSkill.name,1)
    if(game.school==='body')ui.notice.classList.add('body-ultimate')
    if(game.school==='frost')ui.notice.classList.add('frost-ultimate')
    if(game.school==='phoenix')ui.notice.classList.add('phoenix-ultimate')
  }
  if(id==='phase')sound.trial=game.stage===8
}
function saveCheckpoint(run){
  if(!run.replay){
    book.checkpoint=run
    persist()
  }
}
let loadedMap=-1
async function resume(run,arrival=null){
  if(!run||world.inert)return
  saveCheckpoint(run)
  if(loadedMap===run.index)return beginLeg(run,arrival)
  world.inert=true
  close()
  if(loadedMap!==-1)renderer.releaseBattle()
  try{
    await enterMap(art,run,()=>{
      loadedMap=run.index
      beginLeg(run,arrival,true)
    })
    // Show the heading and play its sound only after the cover has faded.
    if(!modal&&game?.run===run&&!arrival){
      startCue(game)
      drawCountdown(game)
    }
  }finally{
    world.inert=false
    previous=performance.now()
    if(document.hidden)pause()
  }
}
function startCue(w){
  beginCountdown(w)
  if(import.meta.env.DEV&&w.run.practice&&w.run.gateDrill){
    w.boss.hp=Math.floor(w.boss.maxhp*.15)
    w.countdown.label='终式'
    w.countdown.title='天门问剑'
  }
}
function beginLeg(run,arrival,entering=false){
  const needsFortune=bossLeg(run)&&run.index>0&&run.fortune===null
  if(!entering)art.bosses.select(regions[run.index],{battle:bossLeg(run),portrait:needsFortune||run.index<8&&(!bossLeg(run)||!!arrival)})
  if(needsFortune){
    pendingRun=run
    showFortunes()
    return
  }
  const skill=ultimates.find(s=>s.id===run.skill)
  try {
    close()
    game=new Realm(onEvent,regions[run.index].id,skill,run)
    playerPortrait(art,skill)
    hud.style.setProperty('--school-color',skill.color)
    sound.trial=game.stage===8
    renderer.cam={x:0,y:0}
    if(arrival){
      game.arrival=arrival
      game.mode='arrival'
      game.boss.entered=true
      sound.event('phase')
    }else if(!entering)startCue(game)
    lastHud='';lastRank=0;acc=0;noticeUntil=0
    recallHints=0;recallHintUntil=0
    home.hidden=true;battle.hidden=hud.hidden=false
    hud.inert=!!arrival
    setText($('#boss-name'),game.region.boss)
    ui.dash.querySelector('i').className=skill.id==='body'?'spell martial-icon martial-step':skill.id==='frost'?'spell arcana-icon arcana-step':skill.id==='phoenix'?'spell asura-icon asura-step':'spell s10'
    ui.ult.setAttribute('aria-label',skill.name)
    ui.ult.style.setProperty('--accent',skill.color)
    ui.ult.querySelector('i').className='spell s'+skill.icon
    ui.ult.querySelector('span').innerHTML=`${skill.name} <kbd>E</kbd>`
    $('#runes').innerHTML=''
    $('#hint').hidden=false
    drawHud();renderer.paint(game,settings)
    previous=performance.now()
  }catch(e){
    console.error(e)
    panel('error','灵气未聚',`<p class="jade-body paper message">画面载入失败，请重新载入后再试。</p><footer>${button('重新载入','reload')}</footer>`)
  }
}
function goHome(){
  loadedMap=-1
  renderer.releaseBattle()
  close();game=null;sound.trial=false;home.hidden=false;battle.hidden=hud.hidden=true;syncBook();titleScreen(book)
}
function input(){
  const has=(a,b)=>Number(keys.has(a)||keys.has(b))
  return {x:has('KeyD','ArrowRight')-has('KeyA','ArrowLeft')+(drag?.dx||0),
    y:has('KeyS','ArrowDown')-has('KeyW','ArrowUp')+(drag?.dy||0)}
}
function select(i){
  if(game.choose(i)){close();hud.inert=false;lastRank='';drawHud()}
}
function action(act,val){
  if(!['sound','toggle','equip','dash','ult'].includes(act))sound.event('tap')
  switch(act){
    case 'reload':location.reload();break
    case 'sound':
      if(!settings.music&&!settings.sfx){settings.music=settings.sfx=true;settings.mute=false}
      else settings.mute=!settings.mute
      updateSound();sound.event('tap');break
    case 'toggle':
      if(settings.mute&&['music','sfx'].includes(val)){
        settings.mute=false;settings.music=false;settings.sfx=false
      }
      settings[val]=!settings[val];updateSound()
      for(const row of overlay.querySelectorAll('.setting'))row.setAttribute('aria-checked',settingOn(row.dataset.value))
      sound.event('tap');break
    case 'settings':settingsPanel();break
    case 'library':viewing=book.school||'swords';library();break
    case 'view-school':viewing=val;library(shelf);break
    case 'inspect-entry':
      for(const btn of overlay.querySelectorAll('[data-act=inspect-entry]'))btn.setAttribute('aria-pressed',btn.dataset.value===val)
      for(const leaf of overlay.querySelectorAll('[data-entry]'))leaf.hidden=leaf.dataset.entry!==val
      break
    case 'anew':schoolPicker();break
    case 'resume-slot':resumeSlot(val);break
    case 'back':dismiss();break
    case 'level':picker.choose(val);break
    case 'accept-level':acceptDifficulty();break
    case 'history-mode':historyPanel(val);break
    case 'shelf':library(Number(val));break
    case 'primary':
      game.setMain(val);lastRank=''
      if(!game.run.replay&&game.run.build.cards.length===game.cards.length){game.run.build.main=game.main;persist()}
      if(modal==='choose')choices()
      else pause()
      break
    case 'records':historyPanel();break
    case 'guide':guide();break
    case 'topic':
      for(const tab of overlay.querySelectorAll('[data-act=topic]'))tab.setAttribute('aria-pressed',tab.dataset.value===val)
      for(const section of overlay.querySelectorAll('.instructions section'))section.classList.toggle('current',section.dataset.topic===val)
      overlay.querySelector('.instructions').scrollTop=0
      break
    case 'start':case 'proceed':syncBook();enter();break
    case 'maps':mapPicker();break
    case 'point':atlas.focus(Number(val));break
    case 'turn':atlas.focus(atlas.index+Number(val));break
    case 'build':training();break
    case 'claim':case 'master':case 'commit':case 'rebuild':edit(act,val);break
    case 'fortune':
      if(modal==='fortune'&&fortunesFor(pendingRun)[val])resume({...pendingRun,fortune:Number(val)},game?.arrival)
      break
    case 'bestiary':bestiary(val);break
    case 'enter':enter(regions.findIndex(r=>r.id===val));break
    case 'retry':resume(game.run);break
    case 'restart':resume(game.run.practice?practiceRun:startRun(book,game.run.index));break
    case 'practice':if(import.meta.env.DEV&&practiceRun)resume(practiceRun);break
    case 'practice-boss':if(import.meta.env.DEV&&modal==='practice')offerPractice(Number(val));break
    case 'equip':highlight(overlay,schoolById(val));break
    case 'enroll':difficultyPicker();break
    case 'pause':pause();break
    case 'close':close();break
    case 'quit':{
      const tip=game.run.replay?'离开重游，主线不变。':'下次从「'+game.region.name+' · '+place(game.run)+'」继续。'
      panel('quit','退出修行',`<p class="jade-body paper message">${tip}</p>
        <footer class="buttons">${button('退出','home','alt')}${button('继续修行','close')}</footer>`)
      break
    }
    case 'home':goHome();break
    case 'choose':select(Number(val));break
    case 'dash':case 'ult':if(!modal&&canControl())game.cast(act,input());break
  }
}
// Touch actions must also fire from the second finger while the joystick is held.
$('#moves').addEventListener('pointerdown',e=>{
  const btn=e.target.closest('button')
  if(btn && e.button===0)action(btn.dataset.act)
})
$('#world').addEventListener('click',e=>{
  const btn=e.target.closest('button')
  if(btn && e.detail>0 && btn.closest('#moves'))return
  if(btn&&!btn.disabled&&(!modal||overlay.contains(btn))) {
    sound.start()
    action(btn.dataset.act,btn.dataset.value)
  }else if(e.target===overlay||e.target.matches('.difficulty-layer'))dismiss()
})
addEventListener('keydown',e=>{
  if(world.inert||e.metaKey||e.ctrlKey||e.altKey)return
  if(e.code==='Tab'&&modal){
    const buttons=[...overlay.querySelectorAll('button:enabled,input:enabled,[tabindex="0"]')].filter(b=>!b.closest('[inert]')&&b.getClientRects().length)
    const i=buttons.indexOf(document.activeElement)
    e.preventDefault()
    buttons[(i+(e.shiftKey?-1:1)+buttons.length)%buttons.length]?.focus()
    return
  }
  if(e.repeat)return
  if(e.code==='Escape'){
    if(modal)dismiss()
    else pause()
    return
  }
  if(modal==='difficulty'&&/^Digit[1-4]$/.test(e.code)){
    picker.choose(difficulties[Number(e.code.at(-1))-1].id)
    return
  }
  if(modal==='schools'&&/^Digit[1-4]$/.test(e.code)){
    highlight(overlay,schools[Number(e.code.at(-1))-1])
    return
  }
  if(e.code==='Enter'&&['schools','difficulty'].includes(modal)&&
      (!overlay.contains(document.activeElement)||document.activeElement.matches('[data-act=equip],[data-act=level]'))){
    e.preventDefault()
    if(modal==='schools')difficultyPicker()
    else acceptDifficulty()
    return
  }
  if(['maps','choose'].includes(modal)&&['Digit1','Digit2','Digit3'].includes(e.code)){
    const index=Number(e.code.at(-1))-1
    if(modal==='maps')atlas.focus(index)
    else if(game.options[index]!==undefined)select(game.options[index])
    return
  }
  if(modal||!canControl())return
  if(e.code==='Space'||e.code==='KeyE'){
    e.preventDefault()
    game.cast(e.code==='Space'?'dash':'ult',input())
  }else if(e.code==='KeyP')pause()
  else keys.add(e.code)
})
addEventListener('keyup',e=>keys.delete(e.code))
function startDrag(e,x=e.clientX,y=e.clientY){
  if(drag||modal||!canControl())return
  battle.setPointerCapture(e.pointerId)
  drag={id:e.pointerId,x,y,dx:0,dy:0}
  joystick.classList.add('active')
  joystick.style.left=x+'px';joystick.style.top=y+'px'
  moveDrag(e)
}
function moveDrag(e){
  if(drag?.id!==e.pointerId)return
  const dx=e.clientX-drag.x,dy=e.clientY-drag.y,d=Math.max(44,Math.hypot(dx,dy))
  drag.dx=dx/d;drag.dy=dy/d
  joystick.firstElementChild.style.transform=`translate(${drag.dx*37}px,${drag.dy*37}px)`
}
battle.addEventListener('pointerdown',e=>{if(e.button===0)startDrag(e)})
battle.addEventListener('pointermove',moveDrag)
battle.addEventListener('lostpointercapture',e=>{
  if(drag?.id===e.pointerId)stopDrag()
})
addEventListener('blur',()=>{resetInput();pause()})
document.addEventListener('visibilitychange',()=>{
  if(document.hidden){pause();sound.ctx?.suspend()}
  else if(sound.ctx)sound.start()
})
let surfaceLost=false,restoreTimeout
function frameError(error){
  console.error('游戏画面中断',game?.region.id,game?.wave,game?.time,error)
  if(modal==='error')return
  const retry=game?.mode==='play'&&!surfaceLost
  panel('error','画面中断',`<p class="jade-body paper message">${retry?'战斗已暂停，可以从本波开头重试。':'请重新载入游戏。'}</p>
    <footer class="buttons">${button('重新载入','reload',retry?'alt':'')}${retry?button('重试本波','retry'):''}</footer>`,false)
}
battle.addEventListener('contextlost',()=>{
  surfaceLost=true
  resetInput()
  clearTimeout(restoreTimeout)
  restoreTimeout=setTimeout(()=>frameError(new Error('战场画布未恢复')),3000)
})
battle.addEventListener('contextrestored',()=>{
  clearTimeout(restoreTimeout)
  surfaceLost=false
  previous=performance.now()
  try{
    renderer?.recover()
    if(game)renderer.paint(game,settings)
  }catch(error){frameError(error)}
})
addEventListener('resize',()=>{
  if(!renderer||surfaceLost)return
  try{
    renderer.resize()
    if(modal==='maps')mapPicker(atlas.index)
    if(game)renderer.paint(game,settings)
  }catch(error){frameError(error)}
})

const ui=Object.fromEntries(['rank','hp','kills','phase','timer','boss','dash','ult','hint','controls','recallHint','notice'].map(id=>[id,$('#'+id)]))
const life=$('.life i'),xp=$('.xp i'),xpRow=$('.xp-row'),xpValue=$('#xp-value'),bossHP=$('#boss i')
const comboLabel=$('#boss-combo')
const nextRealm=document.createElement('small')
$('.wave').append(nextRealm)
const insight=$('#insight'),memo=$('#memo'),status=$('#status span'),scars=$('#scars')
const countdown=$('#countdown'),caption=$('#countdown span'),cueTitle=$('#countdown strong'),moves=$('#moves')
function drawCountdown(w){
  const cue=w.countdown
  if(countdown.hidden&&!cue)return
  countdown.hidden=!cue
  if(!cue){
    moves.inert=false
    hud.classList.remove('counting')
    return
  }
  const counting=w.mode==='countdown'
  if(moves.inert!==counting)moves.inert=counting
  hud.classList.toggle('counting',counting)
  setText(caption,cue.label)
  setText(cueTitle,cue.title)
  // Drive the light trails and fade from the same pausable clock as the controls.
  const progress=Math.min(1,cue.age/COUNTDOWN_SECONDS)
  countdown.style.setProperty('--enter',ease(progress/.18))
  countdown.style.setProperty('--gather',progress)
  countdown.style.setProperty('--release',ease((cue.age-COUNTDOWN_SECONDS)/CUE_FADE))
}
const moveUI=['dash','ult'].map(key=>{
  const btn=ui[key],charges=document.createElement('em')
  btn.append(charges)
  return {key,btn,charges,num:btn.querySelector('b')}
})
function drawHud(){
  const w=game,h=w.hero,t=w.time
  drawCountdown(w)
  const rank=[w.level,w.choicesMade,w.main,w.stage].join(',')
  if(lastRank!==rank){
    lastRank=rank
    ui.rank.textContent=currentRealm(w)
    spellbar.draw(w)
  }
  const teaching=t<recallHintUntil,hideHint=!teaching&&(t>5.5||w.ultTime>0)
  const key=[rank,h.hp,w.armor,w.kills,Math.floor(t+1e-7),w.trial?.index,w.trial?.hits.length,w.trial?.saved,w.threat?.pulse,w.barrier,w.phaseIndex,w.proofs,!!w.demon,w.heart,teaching,hideHint,w.bossWarning,w.retreating].join(',')
  if(key!==lastHud){
    lastHud=key
    setText(ui.hp,h.hp+' / '+h.maxhp)
    setText(ui.kills,w.kills)
    const n=Math.max(0,w.trial?.index??0),verse=w.stage===8&&verses[n]
    const phase=w.form!==undefined?w.region.phases[w.phaseIndex]:chapterName(w.run.index)+' · '+w.region.name
    setText(ui.phase,verse?'第'+'一二三四五六七八九'[n]+'劫 · '+verse.name:phase)
    nextRealm.parentElement.classList.toggle('approaching',!!w.bossWarning)
    const count=verse&&verse.counts[w.tier]
    const beat=verse?(w.trial.hits.length>n?count:(w.threat?.pulse||0)+1)+' / '+count+' 连击':''
    if(!verse)setText(nextRealm,w.bossWarning?w.region.boss+'将至':w.stage<8?`${w.run.leg+1} / ${waves[w.run.index]}　${w.region.phases[w.run.leg]}`:'')
    setText(ui.timer,beat||(w.retreating?'妖潮退散':clock(w.stage===9?t+w.run.seconds:Math.ceil(WAVE-w.elapsed-1e-7))))
    life.style.transform='scaleX('+h.hp/h.maxhp+')'
    ui.boss.hidden=!(w.boss||w.demon)
    setText($('#boss-name'),w.demon?'心魔 · 主修 '+w.proofs+' / 2':w.region.boss)
    ui.hint.hidden=hideHint||w.run.leg>0||w.run.index>0
    ui.controls.hidden=teaching
    ui.recallHint.hidden=!teaching
    hud.classList.toggle('storm',w.stage===8)
    hud.classList.toggle('gate',w.form!==undefined)
    if(w.stage===8){
      $('#runes').innerHTML=Array.from({length:9},(_,i)=>`<i class="${i<w.trial.hits.length?(w.trial.hits[i]?'saved':'lost'):i===w.trial.index?'next':''}"></i>`).join('')
    }
    const bits=[]
    if(w.armor)bits.push('盾 '+w.armor)
    if(w.heart)bits.push('护心')
    if(w.fortune)bits.push(w.fortune)
    if(w.extraFortune)bits.push(w.extraFortune)
    if(w.barrier)bits.push('障 '+w.barrier)
    if(w.trial)bits.push('蓄雷 '+w.trial.saved)
    setText(status,bits.join(' · '))
  }
  const stacks=w.swordScars
  scars.hidden=!stacks
  if(stacks){
    const remaining=w.scarEnd-t
    setText(scars,`剑痕×${stacks} · 技能承伤 +${stacks*swordScar.percent}% · ${Math.ceil(remaining-1e-7)}秒`)
    scars.style.setProperty('--remaining',remaining/w.difficulty.scarDuration)
  }
  const target=w.boss||w.demon
  if(target)bossHP.style.transform='scaleX('+Math.max(0,target.hp/target.maxhp)+')'
  const combo=w.boss?.combo,resting=w.boss?.restUntil>t
  comboLabel.classList.toggle('resting',resting)
  const weak=w.boss?.weakUntil-t
  setText(comboLabel,w.mode!=='play'?'':weak>0?'剑势已破 · '+weak.toFixed(1)+' 秒':
    combo?.final?'第'+'一二三四五六七八九'[combo.step]+'剑 · '+combo.label:
    w.difficulty.hideBossWarnings?'':resting?'收招 · 可反击':
    combo?`${combo.name}　${combo.step+1}/${combo.count} · ${combo.label}`:'')
  xpRow.hidden=w.stage>=8||w.run.replay
  if(!xpRow.hidden){
    const needed=w.xpNeeded
    xpRow.classList.toggle('complete',!needed)
    xp.parentElement.hidden=!needed
    if(needed){
      const ratio=Math.min(1,w.xp/needed)
      xp.style.transform='scaleX('+ratio+')'
      setText(xpValue,(Math.floor(ratio*1000)/10).toFixed(1)+'%')
    }else setText(xpValue,'击败首领后破境')
  }
  insight.hidden=w.realmStage<1
  const cooldown=Math.max(0,(w.linkReady[w.primary.id]||0)-t)
  const label=w.fate==='both'?w.links.map(c=>c.name+' '+(Math.ceil((w.linkReady[c.id]||0)-t)>0?Math.ceil(w.linkReady[c.id]-t):'✓')).join(' · '):
    w.primary.name+(cooldown?(' '+cooldown.toFixed(1)):'')
  setText(insight,label)
  insight.classList.toggle('pulse',t<w.focusUntil)
  let note=''
  if(w.stage===8){
    const m=w.threat
    const danger=m&&!m.counter&&inDanger(m,h)
    const state=!m?'':m.counter?'已破雷':m.refuge?(danger?'追金印':'已入印'):(danger?'雷区内':'已避开')
    setText(nextRealm,w.phase+(state?' · '+state:''))
    nextRealm.classList.toggle('hazard',!!danger)
    note=stormCue(w)
    const hint=m?.pulse||m?.counter?(m.nextName?'下一击 · '+m.nextName:'末击 · 继续走位'):
      m?.refuge&&m.altar?'印内停留半秒引雷':w.ultSkill.trial
    if(memo.dataset.counter!==hint)memo.dataset.counter=hint
    nextRealm.style.setProperty('--charge',m?clamp(1-m.delay/m.duration,0,1):0)
  }
  else if(w.gateTrial)note=combo?.step===8?'踏入金印，避开天地一剑':'剑仙无敌 · 九剑后解除'
  else if(weak>0)note='剑仙虚弱 · 趁机反击'
  else if(w.gates&&!w.seal)note='在任一阵眼停留一秒封门'
  else if(w.barrier)note='合击破障 · '+w.stats.links+' / '+(w.hasFortune('问心')?1:2)
  else if(w.turnTide&&!w.difficulty.hideBossWarnings)note=w.flowCycle%2?'即将涨潮 · 向海眼聚拢':'即将退潮 · 向外推'
  else if(w.run.index===7)note=w.flowCycle%2?'退潮 · 向外推':'涨潮 · 向海眼聚拢'
  else if(w.wingTarget&&!w.difficulty.hideBossWarnings)note='羽阵将至 · 移向金圈处'
  else if(w.windShift)note='风向将变 · 留意金色箭头'
  else if(w.run.index===5)note=w.sheltered?'石柱背风处':'顺金线借风，躲入青圈避风'
  else if(w.omen)note='踏入金印引雷，避开可回血'
  else if(w.threat?.optional)note=w.swordPath&&w.lv[9]?'离开雷区或架镜抵挡':'离开雷区避雷'
  else if(w.form!==undefined&&t<7)note=`中招叠剑痕 · 连续 ${w.difficulty.scarDuration} 秒无伤清除`
  else if(w.stage===9&&t<7)note=bossHint(w.run)
  else if(w.demon)note='击败心魔或触发两次主修 · '+Math.ceil(18-w.elapsed)+' 秒'
  else if(w.realmStage>=1&&w.elapsed<7)note=w.stage===4?w.primary.awake:w.primary.action+(w.swordPath?'可引剑':'触发合击')
  else if(w.swordPath&&w.lv[9])note=w.mirrorEnd>t?'明镜 · 格挡':w.retryEnd>t?'明镜 · 可再次架镜':w.mirrorReady>t?'明镜 '+Math.ceil(w.mirrorReady-t)+' 秒':'停步架镜'
  else if(w.swordPath&&w.lv[10])note='落旗 '+Math.max(0,w.nextFlag-t).toFixed(1)+' 秒'
  else if(w.school==='body'&&ui.hint.hidden&&w.fistPower===2)note='拳势已满 · 下一拳震地'
  else if(w.school==='body'&&ui.hint.hidden&&w.run.index===0&&t<16)note='两拳命中、瞬步穿敌或挡伤可蓄满拳势'
  setText(memo,note)
  for(const {key,btn,charges,num} of moveUI){
    const value=h[key],count=w.charges(key),full=w.capacity(key)
    const lock=key==='dash'?w.dashUntil-t:w.ultTime
    const wait=count?Math.max(0,lock):value
    btn.classList.toggle('ready',wait<=0)
    if(key==='dash')btn.classList.toggle('ignited',!!w.fireDash&&w.time<=w.fireUntil)
    btn.style.setProperty('--cd',(count?0:value/(key==='dash'?w.dashCost:w.ultSkill.cooldown))*360+'deg')
    setText(num,wait?(wait<1?wait.toFixed(1):Math.ceil(wait)):'')
    setText(charges,full>1?String(count):'')
  }
  if(t>=noticeUntil)ui.notice.classList.remove('show')
}
function frame(now){
  if(world.inert||surfaceLost)return
  const elapsed=clamp((now-previous)/1000,0,.1)
  // An input event can open a new leg after this frame's timestamp was sampled.
  previous=Math.max(previous,now)
  if(modal==='fortune'||modal==='over'){
    for(const paint of portraits)paint(now/1000)
  }else if(!game){
    if(modal==='maps'||modal==='bestiary')for(const paint of portraits)paint(now/1000)
    else if(!picker)intro(now/1000)
  }
  else if(!modal&&game.mode==='countdown'){
    // Hold the opening frame until the start cue.
    advanceCountdown(game,elapsed)
    drawCountdown(game)
  }
  else if(!modal){
    if(game.countdown)advanceCountdown(game,elapsed)
    if(game.mode==='play'){
      acc+=elapsed
      while(acc>=1/60&&game.mode==='play'){
        game.tick(1/60,input());acc-=1/60
      }
      if(game.mode==='waypoint'){
        // Reloading during the sweep or entrance resumes at the next leg.
        game.nextRun=nextLeg(game)
        // Decode the full poses under the wave sweep, before the boss lands.
        if(bossLeg(game.nextRun))art.bosses.select(game.region,{battle:true})
        saveCheckpoint(game.nextRun)
        resetInput()
        hud.inert=true
      }
    }else if(game.mode==='lost'||game.mode==='won'){
      game.outro+=elapsed
      game.advanceEffects(elapsed*.76)
    }
    const sweep=game.sweep
    if(sweep){
      if(game.mode==='waypoint')game.advanceEffects(elapsed)
      sweep.age+=elapsed
      if(sweep.age>=sweep.duration){
        game.sweep=null
        if(game.mode==='waypoint'){
          if(!game.bossWarning){
            beginLeg(game.nextRun)
            return
          }
          game.arrival=bossArrival(game.nextRun,sweep.reduced)
        }
      }
    }
    // Change arenas only while the entrance art covers the field. A blessing
    // dialog holds this same frame until the player makes their choice.
    const arrival=game.arrival
    if(arrival){
      arrival.age+=elapsed
      if(game.mode==='waypoint'){
        game.advanceEffects(elapsed)
        if(arrival.age>=arrival.reveal)beginLeg(arrival.run,arrival)
      }else if(arrival.age>=arrival.duration){
        game.arrival=null
        beginCountdown(game)
        hud.inert=false
        acc=0
      }
    }
    // The combat clock and rolled cards stay frozen until the reveal finishes.
    const fx=game.sweep?null:game.promotion
    if(fx&&advancePromotion(fx,elapsed))sound.event('ascend',fx.stage)
    renderer.paint(game,settings,game.mode==='play'?clamp(acc*60,0,1):1,elapsed)
    drawHud()
    if(fx?fx.age>=fx.duration:game.outro>1.15){
      if(game.mode==='choose'){
        game.promotion=null
        choices()
      }else finish()
    }
  }
}

const loading=$('#loading'),track=$('.loading-track'),retry=$('#retry-load')
const manifest=JSON.parse($('#asset-list').textContent)
let preloadAssets=createPreloader(baseAssets(manifest))
// Practice uses throwaway replays with no checkpoints or results.
let practiceRun
function offerPractice(selected){
  const params=new URLSearchParams(location.search)
  const gate=params.has('gate'),boss=params.has('boss')
  const map=Number(params.get('map'))-1
  if(!boss&&!gate&&regions[map]){
    const school=schoolById(params.get('school'))||schools[0]
    practiceRun=practiceReplay(map,difficulty(params.get('difficulty')).id,school.id,false)
    resume(practiceRun)
    return
  }
  if(!gate&&!boss&&!params.has('trial'))return
  const index=boss?(selected??Number(params.get('boss'))-1):gate?9:8
  if(!regions[index])return
  const mode=difficulty(boss?params.get('difficulty')||'extreme':params.get(gate?'gate':'trial')),s=schoolById(params.get('school'))||schools[0]
  practiceRun=practiceReplay(index,mode.id,s.id,boss||gate)
  if(gate&&!boss&&params.has('fight')){
    practiceRun.fortune=0
    practiceRun.gateDrill=params.get('fight')==='final'
    resume(practiceRun)
    return
  }
  const intro='<div class="jade-body paper practice-body"><p>'+mode.name+' · '+s.school+'试玩，进度和战绩不保存。</p>'
  if(boss||gate){
    const picker=boss?'<nav class="master" aria-label="选择首领">'+regions.map((r,i)=>
      `<button data-act="practice-boss" data-value="${i}" aria-pressed="${i===index}">${r.boss}</button>`).join('')+'</nav>':''
    panel('practice',regions[index].boss,intro+picker+
      '<p>'+regions[index].hint+'。'+tacticFor(index,mode.id)+'</p>'+
      '<p>'+comboGuide(regions[index])+'</p>'+
      '</div><footer class="buttons">'+button('返回山门','home','alt')+button(boss?'挑战首领':'挑战剑仙','practice')+'</footer>',false)
    overlay.querySelector('[data-act="practice-boss"][aria-pressed="true"]')?.focus({preventScroll:true})
    return
  }
  panel('practice','九重天劫',intro+
    '<p>红色雷区可以穿过，落雷前离开即可。紫色虚线预告下一击。最后三劫沿星线追金印。</p>'+
    '<p>'+s.trial+'，只能挡住每劫首击。</p>'+
    '</div><footer class="buttons">'+button('返回山门','home','alt')+button('开始渡劫','practice')+'</footer>',false)
}
function progress(label,percent){
  setText($('.loading-status span'),label)
  setText($('.loading-status b'),percent+'%')
  track.setAttribute('aria-valuenow',percent)
  track.firstElementChild.style.width=percent+'%'
}
async function boot(){
  retry.hidden=true
  try{
    const images=await preloadAssets(value=>progress('正在加载素材',Math.round(value*80)))
    art=await prepareArt(images,value=>progress('正在准备角色',80+Math.round(value*18)))
    art.mapArt=mapArt(manifest,art.maps)
    art.bosses=bossArt(manifest,art.rigs)
    renderer=new Painter(battle,art)
    intro=scenery($('#atmosphere'),images)
    progress('加载完成',100)
  }catch(error){
    console.error('游戏素材加载失败',error)
    setText($('.loading-status span'),'加载失败，请重试')
    retry.hidden=false
    return
  }
  // The retry cache is only needed until the scene has loaded successfully.
  preloadAssets=null
  retry.removeEventListener('click',boot)
  $('#world').hidden=false
  startFrameLoop(frame,frameError)
  loading.classList.add('complete')
  await Promise.allSettled(loading.getAnimations().map(animation=>animation.finished))
  loading.remove()
  if(import.meta.env.DEV)offerPractice()
}
retry.addEventListener('click',boot)
boot()
