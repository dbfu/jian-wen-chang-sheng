import {regions,chapterName,bossHint} from './regions.js'
import {bossLeg} from './campaign.js'
import {enemyPortrait} from './paint.js'

// The two optional asset groups can finish in either order. The third
// milestone is the first playable frame, rendered underneath the cover.
export async function prepareMap(art,index,progress,timeout=8000,battle=true){
  const pending=new Set([art.mapArt,art.bosses])
  function done(group){
    if(!pending.delete(group))return
    progress(pending.has(art.mapArt)?'正在加载地图':pending.size?'正在加载首领':'正在准备战场',pending.size?33:67)
  }
  progress('正在加载地图',0)
  let timer
  const deadline=new Promise(resolve=>{
    timer=setTimeout(()=>{
      // A weak connection must not block entry or swap the floor mid-fight.
      for(const group of pending)group.clear()
      pending.clear()
      resolve()
    },timeout)
  })
  const ready=Promise.all([
    art.mapArt.select(index).then(()=>done(art.mapArt)),
    art.bosses.select(regions[index],{battle}).then(()=>done(art.bosses))
  ])
  try{
    await Promise.race([ready,deadline])
  }finally{
    clearTimeout(timer)
  }
}

export async function enterMap(art,run,open){
  const page=document.querySelector('#map-entry')
  const find=selector=>page.querySelector(selector)
  const region=regions[run.index],canvas=find('canvas')
  const track=find('.loading-track'),status=find('[role=status]'),value=find('b')
  page.style.setProperty('--scenery','var(--art-'+region.id+')')
  page.style.setProperty('--accent',region.accent)
  page.style.setProperty('--pan',run.index*100/(regions.length-1)+'%')
  find('.entry-chapter').textContent=chapterName(run.index)
  find('#entry-title').textContent=region.name
  find('.entry-boss').textContent='守关首领 · '+region.boss
  find('.entry-hint').textContent=bossHint(run)
  canvas.getContext('2d').resetTransform()
  const paint=enemyPortrait(canvas,art,region)
  function progress(label,n){
    if(n<100)paint(0)
    status.textContent=label
    value.textContent=n+'%'
    track.setAttribute('aria-valuenow',n)
    track.firstElementChild.style.width=n+'%'
  }
  page.hidden=false
  try{
    const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
    await Promise.all([
      // A normal wave uses only the illustration. A boss checkpoint needs
      // the full animation immediately, including a direct entry to the gate.
      prepareMap(art,run.index,progress,undefined,bossLeg(run)),
      new Promise(resolve=>setTimeout(resolve,reduced?0:1200))
    ])
    open()
    progress('地图就绪',100)
    page.classList.add('complete')
    await Promise.allSettled(page.getAnimations().map(a=>a.finished))
  }finally{
    page.hidden=true
    page.classList.remove('complete')
  }
}
