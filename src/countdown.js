export const COUNTDOWN_SECONDS=1
export const CUE_FADE=.22

function phaseHeading(w){
  const n='一二三'[w.phaseIndex]
  if(w.stage===8)return ['渡劫','九重天劫']
  if(w.form!==undefined)return ['第'+n+'式',w.region.phases[w.form]]
  if(w.stage===9)return ['首领战',w.region.boss]
  return ['第'+n+'波',w.region.phases[w.wave]]
}

// Use the presentation clock so pausing freezes the countdown and no combat
// time, cooldowns or enemy wind-ups elapse before the start cue.
export function beginCountdown(w){
  if(w.stage===8&&w.trial.index>=0)return
  if(w.form>0)return
  const [label,title]=phaseHeading(w)
  w.mode='countdown'
  w.countdown={age:0,label:(w.run.replay?'重游 · ':'')+label,title}
  w.emit('countdown')
}

export function advanceCountdown(w,dt){
  const cue=w.countdown
  cue.age+=dt
  if(w.mode==='countdown'&&cue.age+1e-7>=COUNTDOWN_SECONDS){
    w.mode='play'
    w.emit('start')
  }
  if(cue.age+1e-7>=COUNTDOWN_SECONDS+CUE_FADE)w.countdown=null
}
