import {WAVE,clamp} from './geometry.js'
import {waves} from './regions.js'

// The first technique comes early. Leave enough progression for the last tide.
export const xpMarks=[0,100,220,400]
const XP_REALM=xpMarks.at(-1)
const intervals=[.92,.88,.8,.71,.71,.68,.62,.53]

// Estimate a wave with open lanes. The same group sizes and timers drive
// actual spawns, so changing the population also changes the value of a kill.
export function wavePlan(w){
  const {stage,wave,tier,run}=w
  const legs=run?waves[stage]:1
  const opening=5+tier
  const cap=36+8*wave+2*tier
  const group=run?3+Number(stage>=3)+Math.floor((wave+tier)/2):1
  const interval=!run&&stage===5?1.45:intervals[stage]
  const pack=!run&&stage===5?4:5+2*wave
  const period=run?5.5-.45*tier:stage===5?10:stage===7?5:8
  const stop=run?WAVE-2*Number(run.leg===legs-1):stage===7?24:WAVE
  const initial=run?4*opening:w.foes.length
  const budget=initial+group*Math.ceil((stop-w.spawnTimer)/interval)+pack*Math.ceil((stop-w.packTimer)/period)
  // Allow for mobs that retreat or never spawn when the arena is full.
  const target=budget*.8
  return {legs,opening,cap,group,interval,pack,period,target,xp:XP_REALM/(legs*target)}
}

// A congested wave hits its spawn cap and yields fewer kills. Only adjust
// future awards, never the mob count or XP already on the bar.
export function killXp(w,type){
  const {opening,cap,target,xp}=w.tide
  const weight=type===4?6:type===2?2:1
  const crowd=clamp(2*w.foes.length/cap-1,0,1)
  const kills=w.kills-(w.run?.kills??0)
  // Award a catch-up bonus when kills fall behind the projected pace.
  const behind=w.run?clamp(2*(w.time/WAVE-kills/target),0,.8):0
  // The first four groups are enough to learn a skill with only the starter attack.
  const starter=w.run&&w.stage===0&&kills<=4*opening
  const base=starter?xpMarks[1]/(4*opening):xp
  return base*weight*(1+.4*crowd+behind)
}
