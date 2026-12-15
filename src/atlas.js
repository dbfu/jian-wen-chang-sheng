import {rankTitle,schoolById} from './schools.js'
import {regions,chapterName,waves} from './regions.js'
import {completed,buildState,place,unlocked} from './campaign.js'
import {clock} from './catalog.js'
import {difficulty} from './difficulty.js'

const stops=[.56,.35,.54,.32,.5,.31,.54,.39,.58,.32]
const coord=(i,vertical)=>vertical?[100*stops[i],100*(9.5-i)]:[100*i+50,100*stops[i]]
function route(vertical){
  const line=[],nodes=[]
  for(let i=0;i<10;i++){
    const [x,y]=coord(i,vertical)
    if(i){
      const [a,b]=coord(i-1,vertical)
      line.push(vertical?'M'+a+' '+b+' C'+a+' '+(b-50)+' '+x+' '+(y+50)+' '+x+' '+y:
        'M'+a+' '+b+' C'+(a+50)+' '+b+' '+(x-50)+' '+y+' '+x+' '+y)
    }
    nodes.push([x/(vertical?1:10),y/(vertical?10:1)])
  }
  return {line,nodes}
}
const num=i=>String(i+1).padStart(2,'0')

export function panAtlas(view,layer,vertical){
  const travel=layer.offsetWidth-view.clientWidth
  if(travel<=0)return
  const translate=x=>'translate3d('+x+'px,0,0)'
  // Portrait routes start at the bottom, with the same left edge of the painting.
  if(typeof ScrollTimeline==='function'){
    const timeline=new ScrollTimeline({source:view,axis:vertical?'y':'x'})
    const ends=[translate(0),translate(-travel)]
    const animation=layer.animate({transform:vertical?ends.reverse():ends},{timeline,fill:'both'})
    return ()=>animation.cancel()
  }
  // Older WebViews can still move the composited layer without repainting the map.
  let frame
  function pan(){
    frame=null
    const span=vertical?view.scrollHeight-view.clientHeight:view.scrollWidth-view.clientWidth
    const offset=vertical?view.scrollTop:view.scrollLeft
    const progress=span>0?Math.max(0,Math.min(1,offset/span)):.5
    layer.style.transform=translate(-travel*(vertical?1-progress:progress))
  }
  function schedule(){frame??=requestAnimationFrame(pan)}
  pan()
  view.addEventListener('scroll',schedule,{passive:true})
  return ()=>{
    view.removeEventListener('scroll',schedule)
    if(frame!=null)cancelAnimationFrame(frame)
    layer.style.transform=''
  }
}

export function atlasHTML(b,selected,vertical,fly){
  const n=completed(b),{line,nodes}=route(vertical)
  const routeArt='<svg class="road" viewBox="0 0 '+(vertical?'100 1000':'1000 100')+'" preserveAspectRatio="none" aria-hidden="true">'+
    line.map((d,i)=>'<path d="'+d+'" pathLength="1" class="'+(n>i?'lit ':'')+(fly&&i===n-1?'travel':'')+'"/>').join('')+'</svg>'
  const buttons=regions.map((r,i)=>{
    const [x,y]=nodes[i],done=b.cleared.includes(r.id),active=i===n
    const state=done?'已破':active?'当前':'未解锁'
    return '<button class="station '+(active?'current':done?'cleared':'fog')+'" data-act="point" data-value="'+i+
      '" aria-pressed="'+(i===selected)+'" aria-label="'+chapterName(i)+' '+r.name+' '+state+'" style="left:'+x+'%;top:'+y+'%;--accent:'+r.accent+'">'+
      '<span class="medallion"><canvas width="280" height="280" data-region="'+r.id+'"></canvas>'+
      (done?'<i>已破</i>':active?'<b class="pointer"></b>':'<i class="lock"></i>')+'</span>'+
      '<span class="station-title"><small>'+num(i)+'</small>'+r.name+'</span></button>'
  }).join('')
  const end=b.ending?' · '+clock(b.ending.time)+' · '+buildState(b.ending.build).primary.name:''
  return '<section class="scroll-map" role="dialog" aria-label="登仙长卷">'+
    '<div class="panorama" aria-hidden="true"></div>'+
    '<header><button data-act="home">‹ 返回山门</button><div><h2>登仙长卷</h2><small>'+difficulty(b.difficulty).name+' · 已破 '+n+' / 10　·　'+(b.school?schoolById(b.school).school+' · '+rankTitle(b.school,n):'尚未择道')+end+'</small></div>'+
    '<button data-act="build">整理功法 ›</button></header>'+
    '<div class="viewport"><div class="journey">'+routeArt+buttons+'</div></div>'+
    '<button class="turn prev" data-act="turn" data-value="-1" aria-label="上一关">‹</button>'+
    '<button class="turn next" data-act="turn" data-value="1" aria-label="下一关">›</button>'+
    '<footer></footer></section>'
}
export function detailHTML(b,i){
  const r=regions[i],n=completed(b),open=unlocked(b,i),at=i===n&&b.checkpoint
  const label=at?'继续修行':i===n?'挑战此境':'重游此境'
  const best=b.bests[r.id]
  const from=rankTitle(b.school,i)
  const growth=b.school?from+' → '+rankTitle(b.school,i+1):'择道后开启修行'
  const step=at?place(at):best?'最佳 '+clock(best):i===8?'九重天劫':i===9?'三式决斗':waves[i]+' 波妖潮'
  return '<div class="place"><small>'+chapterName(i)+'　·　镇守 '+r.boss+'</small><h3>'+r.name+'</h3></div>'+
    '<div class="clue">'+r.hint+'<small>'+growth+'　·　'+step+'</small></div>'+
    '<div class="map-actions"><button data-act="bestiary" data-value="'+r.id+'">妖兽图鉴</button>'+
    (open?'<button class="btn" data-act="enter" data-value="'+r.id+'">'+label+'</button>':
      '<span>通关「'+regions[i-1].name+'」解锁</span>')+'</div>'
}
