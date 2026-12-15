import {schools,schoolById,realmName,rankTitle,stageAt,boonLevels,ultimateDuration,bodyStats,phoenixStats} from './schools.js'
import {tradition,effectText} from './traditions.js'
import {chapterName} from './regions.js'
import {difficulties,bossFollowWarning,swallowWarning,gateFloorWarning,scarTip} from './difficulty.js'
import {spell,boonSpell} from './emblems.js'

export {spell}

export function ultimateDescription(s){
  return `${s.description}<span class="ultimate-guard"><span aria-hidden="true">✦</span> 释放绝技时，进入 ${ultimateDuration} 秒无敌状态。</span>`
}

const tabs=['境界','功法','合击','心法','破境']

function realmBook(s){
  const ranks=[...s.ranks,s.title]
  const milestones=ranks.map((name,i)=>{
    const gift=i===s.ranks.length?'十境圆满 · '+s.verse:s.gifts[i]+(i===6?'，随绝技显现六秒':'')
    return `<li><b>${name}</b><span>${gift}</span></li>`
  }).join('')
  return `<div class="realm-book">
    <header class="ultimate-banner">${spell(s.icon)}
      <div><h3>${s.name}<small>绝技</small></h3><p>${ultimateDescription(s)}</p></div>
      <span>冷却 ${s.cooldown} 秒</span>
    </header>
    <ol class="realm-steps">${milestones}</ol>
  </div>`
}

const inspect=(i,content)=>`<button data-act="inspect-entry" data-value="${i}" aria-pressed="${i===0}">${content}</button>`
const page=i=>`data-entry="${i}" ${i?'hidden':''}`

function skillBook(s,{skills,partners,combos},combo){
  const items=combo?combos:skills.slice(0,11)
  const list=items.map((card,i)=>{
    const icon=combo?'combo-'+card.id:card.icon
    const badge=!combo&&!i?'<small>常驻</small>':''
    return inspect(i,spell(icon)+`<span>${card.name}</span>`+badge)
  }).join('')
  const leaves=items.map((card,i)=>{
    if(combo){
      const a=skills[card.a],b=skills[card.b]
      return `<article class="skill-leaf" ${page(i)}>
        <header>
          <h3>${card.name}</h3>
          <p>${spell(a.icon)}<span>${a.name}</span> ＋ <span>${b.name}</span>${spell(b.icon)}</p>
        </header>
        <dl>
          <dt>合击</dt><dd>${card.desc}</dd>
          <dt>主修</dt><dd>${card.action}</dd>
          <dt>觉醒</dt><dd>${card.awake}</dd>
        </dl>
      </article>`
    }
    const pair=i?partners(i).map(j=>skills[j].name).join('、'):''
    return `<article class="skill-leaf" ${page(i)}>
      <header>${spell(card.icon)}<h3>${card.name}</h3><small>${card.kind}</small></header>
      <dl>
        <dt>一重</dt><dd>${card.text[0]}</dd>
        <dt>二重</dt><dd>${card.text[1]}</dd>
        <dt>三重</dt><dd><b>${card.title}</b> · ${card.text[2]}</dd>
      </dl>
      ${pair?`<div class="skill-links"><p><strong>搭档</strong>${pair}</p>
        ${s.affinity[i]?`<p><strong>${s.name}</strong>${s.affinity[i]}</p>`:''}</div>`:''}
    </article>`
  }).join('')
  return `<div class="skill-book${combo?' combo-book':''}"><nav class="skill-list" aria-label="${combo?'合击':'功法'}目录">${list}</nav>
    <div class="skill-details" aria-live="polite">${leaves}</div></div>`
}

function heartBook({skills}){
  return '<div class="heart-book">'+skills.slice(11).map(card=>
    `<article>${spell(card.icon)}<div><h3>${card.name}</h3><p>${card.text[0]}</p></div></article>`
  ).join('')+'</div>'
}

function boonBook(s,{boons,pure}){
  const stages=Object.entries(boons)
  const nav=stages.map(([level],i)=>{
    const stage=stageAt(+level)
    return inspect(i,`<span>${chapterName(stage-1)}</span>${s.ranks[stage]}`)
  }).join('')
  const lists=stages.map(([level,options],i)=>{
    const list=+level===boonLevels.fate&&pure?[...options,pure]:options
    const rows=list.map(option=>{
      const [,name,,text,hint]=option
      return `<article>${boonSpell(option)}<div><h3>${name}</h3><small>${hint}</small></div><p>${text}</p></article>`
    }).join('')
    return `<div class="boon-options" ${page(i)}>${rows}</div>`
  }).join('')
  return `<div class="boon-book"><nav aria-label="破境奖励">${nav}</nav>${lists}</div>`
}

export function libraryBody(index,id='swords'){
  const s=schoolById(id),kit=tradition(id)
  const menu=schools.map(o=>`<button data-act="view-school" data-value="${o.id}" aria-pressed="${id===o.id}" style="--wash:${o.sky}">
    <canvas width="150" height="150" aria-hidden="true"></canvas><span>${o.school}</span></button>`).join('')
  const tabsBar=tabs.map((t,i)=>`<button data-act="shelf" data-value="${i}" aria-pressed="${index===i}">${t}</button>`).join('')
  let content
  if(!index)content=realmBook(s)
  else if(index===1||index===2)content=skillBook(s,kit,index===2)
  else if(index===3)content=heartBook(kit)
  else content=boonBook(s,kit)
  const note=[
    '前八关从初期修至中期、后期、圆满，击败首领突破大境界。',
    kit.skills[0].name+'常驻，另习三门。通常只可精修一门至三重。',
    '两门各一重即可合击。'+s.ranks[1]+'开启主修，'+s.ranks[4]+'觉醒主修。',
    '心法只需修习一次，最多携带两门。',
    '第二、三、七关通过后各择一项。'+(kit.pure?'最后一项随合击数量变化。':'')
  ][index]
  return `<nav class="school-guide" aria-label="流派">${menu}</nav><nav class="tabs" aria-label="图鉴分类">${tabsBar}</nav>${content}<p class="shelfNote">${note}</p>`
}
export function mainPicker(w){
  if(w.realmStage<1)return ''
  const list=w.links.length?w.links:[w.primary]
  return `<div class="master">${list.map(c=>`<button data-act="primary" data-value="${c.id}" aria-pressed="${w.isMain(c.id)}" ${w.isMain(c.id)?'disabled':''}>${w.isMain(c.id)?'主修':'改修'} · ${c.name}</button>`).join('')}</div>`
}
export function loadoutGrid(w,ultimate,layout='loadout'){
  const item=({icon,name},label,kind='')=>
    `<div class="${kind}">${spell(icon)}<span>${name}</span><small>${label}</small></div>`
  const first=ultimate?item(ultimate,'绝技','ultimate'):''
  const skills=[0,...w.order].map(i=>i<=10?item(w.kit.skills[i],w.lv[i]+'重'):item(w.kit.skills[i],'心法','passive'))
  return `<div class="${layout}">${first}${skills.join('')}</div>`
}
export function loadout(w){
  const {rewards}=w.kit,s=w.ultSkill
  return `${loadoutGrid(w,s)}<div class="lesson-details">${mainPicker(w)}
  <p class="lesson">${s.ranks[w.realmStage]} · ${s.gifts[w.realmStage]}</p>
  ${w.realmStage>=1?`<p class="lesson">${(w.fate==='both'?w.links:[w.primary]).map(c=>c.action+(w.swordPath?'可引剑':'触发主修')+'。<br>'+s.ranks[4]+'觉醒 · '+c.awake).join('<br>')}</p>`:''}
  <p class="line">${[w.dan,w.soul,w.fate].filter(Boolean).map(k=>rewards[k]?.[1]).join('　')}</p></div>`
}

function card(w,i){
  const {skills,combos,partners}=w.kit,named=j=>skills[j].name
  const s=skills[i],lv=w.lv[i],newArt=i<=10&&!lv
  const links=newArt?combos.filter(c=>c.a===i&&w.lv[c.b]||c.b===i&&w.lv[c.a]):[]
  const sub=links.length?links.map(c=>c.name).join(' · '):
    i>10?'心法 · '+(w.order.length-w.studying.length+1)+' / 2':lv===2?s.title:s.kind+' · 第'+'一二三'[lv]+'重'
  let hint=''
  if(newArt){
    if(links.length)hint=links.map(c=>c.desc).join('')
    else if(w.studying.length===1){
      const bridge=partners(i).find(k=>partners(w.studying[0]).includes(k))
      if(bridge)hint='再学'+named(bridge)+'，同时领悟两组合击'
    }else hint=w.ultSkill.affinity[i]?w.ultSkill.name+' · '+w.ultSkill.affinity[i]:'可配 '+partners(i).map(named).join('、')
  }else if(lv===1)hint='三重 · '+s.title+'　'+s.text[2]
  else if(lv===2)hint=w.dual?'双修 · 另一门仍可精进':'仅可选一门，其他功法止于二重'
  else if(i===18&&w.swordPath)hint='还需 '+w.dualCost+' 次精进可双三重'
  else if(i>10)hint=w.order.length>w.studying.length?'占用最后一格心法':'心法不占功法位'
  else hint='三重 · '+s.title
  if(w.dual&&!w.studying.includes(i)&&w.dualCost>=w.spare)hint='选后次数不足以双三重'
  const badge=newArt&&w.studying.length===2?'最后一格':lv===2?'本命':lv?'精进':links.length?'合击':'新习'
  return {value:i,art:spell(s.icon),name:s.name,desc:s.text[lv],badge,sub,hint}
}

export function equipped(w,full=false){
  const {skills,rewards}=w.kit
  const list=[0,...(full?w.order:w.studying)].map(i=>{
    const {icon,name}=skills[i]
    const rank=i<=10?`<small>${w.lv[i]}重</small>`:'<small class="passive">心法</small>'
    return `<span>${spell(icon)}${name}${rank}</span>`
  })
  if(full){
    for(const id of [w.dan,w.soul,w.fate]){
      const r=rewards[id]
      if(r)list.push(`<span class="acquired">${boonSpell(r)}${r[1]}</span>`)
    }
  }
  return `<div class="equipped" aria-label="当前搭配">${list.join('')}</div>`
}

// Let short clauses wrap together when the entire effect won't fit on one line.
const clauses=text=>text.replace(/^([^，]+，)([^，]+。)$/,'<span>$1</span><span>$2</span>')

function offerCards(items,act,kind){
  const cards=items.map(({value,art,name,desc,badge,sub,hint},j)=>
    `<button class="card" data-act="${act}" data-value="${value}">
      <span class="card-art">${art}</span>
      ${act==='choose'?`<kbd>${j+1}</kbd>`:''}
      <span class="badge">${badge}</span>
      <span class="card-name"><strong>${name}</strong>${sub?`<small>${sub}</small>`:''}</span>
      <span class="effect">${kind==='boons'?clauses(desc):desc}</span>
      ${kind==='techniques'?`<em>${hint}</em>`:''}
    </button>`).join('')
  return `<div class="cards ${kind}">${cards}</div>`
}

export function boonCards(options,indices){
  const cards=options.map((option,j)=>{
    const [id,name,,text,hint,effect,condition]=option
    return {value:indices?indices[j]:id,art:boonSpell(option),name,
      badge:'壹贰叁'[j],sub:condition||hint,desc:effect?effectText[effect]+'。':text}
  })
  return offerCards(cards,indices?'choose':'claim','boons')
}

export function selection(w){
  const s=w.ultSkill
  const heading=w.special?rankTitle(w.school,stageAt(w.special))+' · 择一强化':s.school+' · 境界突破'
  const subtitle=w.special?s.verse:realmName(w.level,w.school)+'　·　修习 '+(w.choicesMade+1)+' / 8'
  const cards=w.special?boonCards(w.options.map(i=>w.boons[i]),w.options)
    :offerCards(w.options.map(i=>card(w,i)),'choose','techniques')
  return `<div class="offer choice lessons ${w.special?'ascend':''}" role="dialog" aria-modal="true" aria-label="${heading}">
    <h2>${heading}</h2><p class="offer-meta">${subtitle}</p>
    ${cards}
    ${w.studying.length&&!w.special?equipped(w):''}
    <div class="choiceFoot">${mainPicker(w)}</div>
  </div>`
}

const topics=[
  ['修行难度',`<p><b>先选流派，再选难度。</b>难度越高，敌人追得越快，精英与首领的飞弹也越快，技能冷却越短。</p>
  <p><b>中等</b>增加侧袭，<b>困难</b>有精英领队和首领连招。<b>极难</b>主要看首领起手，部分追击提前 ${bossFollowWarning} 秒亮出范围。玄鲲吞噬提前 ${swallowWarning} 秒显示缺口。剑仙的落火、冰阵、火环和冰线保留 ${gateFloorWarning} 秒预警。精英和场地仍有预警。</p>
  <p><b>四档进度独立</b>，可从「修行战绩」继续其他难度的存档。每派每档通关十境可集一枚印，共十六枚。通关印只作纪念。</p>`],
  ['择道与战斗',`<p>选定流派后，角色和绝技随你一路闯过十关。重试、重游和重配功法都会保留流派。想换流派可在山门另启修行，确认后替换进度。</p>
  <p>方向键、WASD 或拖动移动。功法自动施放，空格瞬步，E 放绝技，也可点右下角。斩妖能加快绝技恢复。</p>`],
  ['四派绝技',`${schools.map(s=>`<p class="guide-skill">${spell(s.icon)}<b>${s.school} · ${s.name}</b><span>${ultimateDescription(s)}</span></p>`).join('')}
  <p>剑修瞬步后移动调整剑路，0.9 秒后回剑贯穿沿途敌人。法修把敌人留在冰阵中。</p>
  <p>体修靠功法和锻骨最多补到 ${bodyStats.shieldLimit} 点护盾，不灭金身可以额外叠盾。魔修斩妖回血每 ${phoenixStats.killInterval} 秒最多触发一次，危急时可用血焰回血。</p>`],
  ['修习与主修',`<p>前八关斩妖掉落经验珠，飞到身上才增加修为。青条每满一次，从初期依次升至中期、后期、圆满。多出的修为会带到下一阶，换波也会保留。击败首领后突破大境界。</p>
  <p>按 1、2、3 或点击选牌。主线共八次修习。常驻招式之外，另选三门功法、两门心法。两门搭档各一重即可合击。第二境起可在选牌或暂停时换主修，主修效果每四秒可触发一次。</p>`],
  ['十境闯关',`<p>每波妖潮持续 36 秒。最后一波倒计时剩 4 秒时，首领名会亮起。时间一到，余妖退散，无需追击。</p>
  <p>每关开始时气血全满，绝技就绪。换波和进入首领战时，保留剩余气血和绝技冷却，瞬步重新就绪。重试时回到本场开战时的状态。</p>
  <p>前八关每过一关，自动获得本派下一境的强化。通过第二、三、七关另有三选一奖励。长卷中可免费重配本派功法。</p>
  <p>第二关起，首领战前可从两项机缘中任选一项。再战保留机缘，重打本关会重新选择。</p>
  <p>白玉天门 · ${scarTip}连续无伤即可清空，碰撞受伤也会重新计时。各档所需时间为${difficulties.map(d=>d.name+' '+d.scarDuration+' 秒').join('、')}。</p>`],
  ['借雷破劫',`<p>第九关每组三劫，完整避过两劫可蓄一道雷。对决雷麟和剑仙时，主修合击可唤雷反击。</p>
  <p>红线圈出的雷区可以穿过，落雷前离开即可。紫色虚线预告下一击。横穿长条，斜走避开十字。八卦阵会转半格，阴阳阵要在双圈间和阵心来回跑。最后三劫沿星线追金印，入印变青。第九劫连落九雷。</p>
  <p>每劫首击可以主动破雷，余雷要另行躲避。全程未扣气血才算避过这一劫。</p>
  ${schools.map(s=>'<p>'+s.school+' · '+s.trial+'。</p>').join('')}`],
  ['保存进度',`<p>每波开始、首领战前和通关时在当前浏览器自动保存。重游旧图不改变主线进度。清除网站数据会丢失进度。</p>`],
]
export const guideText=`<nav class="guide-topics" aria-label="指南目录">${topics.map(([title],i)=>
  `<button data-act="topic" data-value="${i}" aria-pressed="${i===0}">${title}</button>`).join('')}</nav>
  <div class="instructions" tabindex="0" aria-label="指南正文">${topics.map(([title,body],i)=>
    `<section data-topic="${i}" class="${i===0?'current':''}"><h3>${title}</h3>${body}</section>`).join('')}</div>`
