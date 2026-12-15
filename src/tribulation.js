import {TAU,point,pos,dist,direction,roll,RADIUS} from './geometry.js'

// Counts run from easy to extreme. There is no pause between combos.
export const verses=[
  {name:'逐影',counts:[5,5,6,4],cue:'连雷追身，横移避开截路雷',hits:['blast','blast','blast','lane','blast','cross']},
  {name:'剪翼',counts:[5,5,6,4],cue:'横穿雷道，见十字斜走',hits:['lane','cross','lane','blast','cross','lane']},
  {name:'天罗',counts:[5,5,6,3],cue:'穿过缺口，马上变向避追雷',hits:['cross','gap','blast','lane','gap','blast']},
  {name:'生门',counts:[5,6,6,4],cue:'跟着青色箭头左右折返',hits:['gap']},
  {name:'八荒',counts:[5,6,6,3],cue:'雷阵转半格，移向相邻空隙',hits:['wheel']},
  {name:'阴阳',counts:[5,6,6,4],cue:'冲进两圈之间，再折返阵心',hits:['outer','inner']},
  {name:'踏星',counts:[6,6,7,4],cue:'循星连踏，沿金印弧线移动',hits:['seal']},
  {name:'斗转',counts:[6,6,7,5],cue:'金印左右交错，跟着星线变向',hits:['seal']},
  {name:'九霄',counts:[9,9,9,9],cue:'九雷连落，紧跟金印穿过雷海',hits:['seal']}
]
const origin={x:0,y:0}

// On extreme, shortening a combo must not change its cadence, attack
// widths or distance between seals. The finale has its own faster pace.
const extremePace=[
  {beat:.80,spacing:2.68/5},
  {beat:.75,spacing:2.68/6},
  {beat:.70,spacing:2.68/7},
  {beat:.65,spacing:2.68/8}
]
const sequences=[0,1,2,3].map(tier=>{
  let duration=0
  const combos=verses.map((v,n)=>{
    const count=v.counts[tier],start=duration
    const pace=tier===3?extremePace[n===8?3:Math.floor(n/3)]:null
    const spacing=pace?.spacing??2.68/(count-1)
    const beat=pace?.beat??spacing
    const windup=pace?1.4:1.25
    duration+=pace?windup+(count-1)*beat+.1:4
    return {start,count,beat,windup,stride:222*spacing}
  })
  return {combos,duration}
})
export const stormSequence=tier=>sequences[tier]
const shapeAt=(v,pulse)=>v.hits[pulse%v.hits.length]
const shapeNames={blast:'追身',lane:'截路',cross:'十字',gap:'生门',wheel:'转阵',inner:'回心',outer:'出圈',seal:'移星'}

// Each step is shorter than a basic walk between impacts. Bend back in
// before reaching the rim, keeping both the seal and the next star visible.
function sealRoute(h,n,tier,{count,stride}){
  const step=stride*(.84+tier*.04)
  const r=Math.round(step*(.51-.045*tier))
  const sign=Math.random()<.5?1:-1
  let from=h,a=direction(h,origin)+roll(-.68,.68)
  const route=[]
  for(let i=0;i<count;i++){
    if(i){
      if(n===6)a+=sign*.59
      if(n===7)a+=(i%2?1:-1)*sign*1.78
      if(n===8)a+=sign*(i<5?.77:-.93)
    }
    const d=i?step:173+tier*8
    if(dist(point(from,a,d),origin)>RADIUS-76)a=direction(from,origin)+sign*.65
    from={...point(from,a,d),r:i?r:Math.min(Math.round(step*.8),69-6*tier)}
    route.push(from)
  }
  return route
}

export function stormMark(w,n,prev){
  const {hero:h,tier}=w,v=verses[n]
  const combo=stormSequence(tier).combos[n]
  const {start,count,beat,windup,stride}=combo
  const pulse=prev?prev.pulse+1:0,phase=Math.floor(n/3)
  const at=start+windup+beat*pulse,duration=pulse?beat:windup
  const reach=pulse?stride:222*1.25,shape=shapeAt(v,pulse)
  const inward=direction(h,origin),sign=prev?.sign??(Math.random()<.5?1:-1)
  const m={...pos(h),n,pulse,count,at,duration,delay:duration,shape,sign,
    damage:pulse?10+phase*2:17+phase*3,cue:v.cue,last:pulse===count-1,
    kind:'blast',tracking:true,hold:0}
  let aim=inward
  if(shape==='blast'){
    m.r=Math.round(reach*(pulse?.62+.045*tier:.49))-8
  }else if(shape==='cross'||shape==='lane'){
    const {fromX,fromY}=h.motion
    const moving=dist(h,{x:fromX,y:fromY})>.1
    const heading=moving?Math.atan2(h.y-fromY,h.x-fromX):inward
    const a=shape==='cross'&&prev?.shape==='lane'?prev.a:heading
    const width=shape==='cross'?.34:.51
    Object.assign(m,{kind:shape==='cross'?'cross':'fissure',a,length:580,r:Math.min(75,reach*(width+.029*tier))})
    aim=Math.cos(a-inward)<0?a+Math.PI:a
  }else if(shape==='gap'){
    const a=inward+sign*(pulse%2?-1:1)*(n===3?1.02:.76)
    Object.assign(m,{kind:'gap',a,r:390})
  }else if(shape==='wheel'){
    // Shift by half a lane twice before locking a fresh centre.
    const reset=pulse%3===0
    const a=reset?inward:prev.a+sign*TAU/16
    if(!reset)Object.assign(m,pos(prev))
    const r=reset&&pulse?(22+tier*1.8):35+tier*3
    Object.assign(m,{kind:'cross',a,r,length:590,tracking:reset})
    m.extra={...m,a:a+TAU/8}
  }else if(shape==='outer'||shape==='inner'){
    if(shape==='outer'){
      m.r=stride*.69-8
      m.extra={...m,kind:'ring',r:298,width:298-stride*(1.22-.05*tier)}
    }else{
      Object.assign(m,pos(prev),{kind:'ring',r:299,width:299-stride*(.44-.037*tier),tracking:false})
    }
  }else{
    m.route=prev?.route??sealRoute(h,n,tier,combo)
    m.refuge=m.route[pulse]
    m.kind='sanctuary';m.tracking=false
    if(pulse)Object.assign(m,pos(m.route[pulse-1]))
    aim=direction(m,m.refuge)+sign*.86
  }
  if(!m.last)m.nextName=shapeNames[shapeAt(v,pulse+1)]
  if(n&&!pulse&&(w.school==='body'||w.school==='swords')){
    const core=point(m,aim,shape==='outer'?m.r:99)
    m.core=dist(core,origin)>RADIUS-18?point(origin,direction(origin,core),RADIUS-18):core
  }
  return m
}

// Show the follow-up while the current attack is still charging. The
// direction is committed now. Pursuit attacks follow the feet until impact.
export function advanceStorm(w,m){
  m.delay=m.at-w.elapsed
  if(m.extra)m.extra.delay=m.delay
  const lead=w.tier===3?.46:Math.min(.34,m.duration*.6)
  if(m.last||m.delay>lead)return
  m.next??=stormMark(w,m.n,m)
  const next=m.next
  if(next.tracking){
    const p=pos(w.hero)
    Object.assign(next,p)
    if(next.extra)Object.assign(next.extra,p)
  }
}

export function stormCue(w){
  const m=w.threat
  if(m?.counter)return w.ultSkill.success+' · 连雷未停'
  if(m?.shape==='lane')return '横穿红色雷道，落雷前离开'
  if(m?.shape==='cross')return '斜向走出红色十字'
  if(m?.shape==='blast')return '落雷前走出红圈，虚线是下一击'
  return verses[Math.max(0,w.trial.index)].cue
}
