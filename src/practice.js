import {regions,waves} from './regions.js'
import {newBook,startRun,rankAt,nextReward,claim} from './campaign.js'

// Construct a throwaway replay using the same legal choices as a campaign run.
export function practiceReplay(index,mode,school,boss){
  const sample=newBook({cleared:regions.slice(0,index).map(r=>r.id)},mode)
  sample.school=sample.build.school=school
  for(let reward;reward=nextReward(sample.build,index);)claim(sample.build,index,reward.options[0][0])
  const run={...startRun(sample,index),practice:true,replay:true}
  if(!boss)return run
  run.leg=waves[index]
  if(index<8){
    run.level=rankAt(index+1)-1
    // Take this map's wave cards, leaving the post-boss breakthrough unclaimed.
    for(let r;(r=nextReward(run.build,index+1))?.key==='cards';)claim(run.build,index+1,r.options[0][0])
  }
  return run
}
