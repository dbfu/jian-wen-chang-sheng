import {fortunes as swordFortunes} from './regions.js'
import {effectText} from './traditions.js'

// Each pair is tied to one guardian and lasts for that encounter only.
// Techniques summoned by a fortune neither consume study slots nor cast combos.
const guardianArts={
  frost:[
    [['寒星','star',2],['燃霜','burn',4]],
    [['雪魄','ward',5],['落霞','meteor',4]],
    [['寒泉','rain',4],['雷罚','thunder',5]],
    [['幻光','mirror',5],['灵犀阵','circle',6]],
    [['云涌','vortex',6],['追风月','moon',4]],
    [['万里冰','freeze',5],['引电','chain',3]],
    [['赤莲','lotus',5],['冰凌','shards',4]],
    [['霜幕','snow',4],['飞虹','prism',3]],
    [['天河倒卷','stars',4],['极寒天','frost',3]]
  ],
  body:[
    [['伏魔拳','tiger',4],['真气护体','shell',7]],
    [['震火','quake',4],['铜钟','bell',6]],
    [['金刚腿','kick',4],['断碑掌','palm',3]],
    [['破妄','hammer',4],['禅衣','iron',6]],
    [['铁马','post',6],['伏龙','pull',5]],
    [['镇狱吼','roar',4],['金刚旋','spin',5]],
    [['截流','guard',5],['破浪','barrage',4]],
    [['雷鼓','bell',5],['落山','hammer',3]],
    [['铜身','shell',5],['千手开天','barrage',3]]
  ],
  phoenix:[
    [['狐火','flame',4],['破魂','claw',2]],
    [['噬火','siphon',5],['幽焰','embers',5]],
    [['枯骨','bones',4],['鬼牢','prison',4]],
    [['破镜','curse',5],['双煞','shade',5]],
    [['夜行','specter',3],['冥风','wheel',5]],
    [['噬妖','drain',6],['百蛊','venom',4]],
    [['血海','river',3],['赤潮','burn',4]],
    [['劫焰','detonate',4],['冥河','siphon',4]],
    [['残月','execute',3],['万魂引','drain',4]]
  ]
}
export function fortunesFor(run){
  const arts=guardianArts[run.skill]
  if(!arts)return swordFortunes[run.index]
  return (arts[run.index-1]||[]).map(([name,effect,period])=>
    [name,'每隔 '+period+' 秒，'+effectText[effect]+'。',effect,period])
}
