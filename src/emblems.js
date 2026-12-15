import {traditions} from './traditions.js'

// Register the original sheets first. Replacements also apply in combo details.
const runes=new Map()
function register(icon,atlas,index,columns=5,rows=6){
  const x=index%columns*100/(columns-1),y=Math.floor(index/columns)*100/(rows-1)
  runes.set(icon,`<i class="spell ${atlas}" style="background-position:${x}% ${y}%" aria-hidden="true"></i>`)
}
const atlases={frost:'arcana-icon',body:'martial-icon',phoenix:'asura-icon'}
for(const [id,kit] of traditions){
  kit.combos.forEach((combo,i)=>register('combo-'+combo.id,'combo-icon combo-'+id,i,5,3))
  if(id==='swords'){
    // The reward sheet has its own tiles, even for rewards that share a skill's icon number.
    for(let i=0;i<9;i++)register(14+i,'sword-art',i,3,3)
    const rewards=[...Object.values(kit.boons).flat(),kit.pure]
    rewards.forEach(([key],i)=>register('boon-'+key,'sword-boon',i,5,2))
    continue
  }
  const cards=[...kit.skills,...Object.values(kit.rewards).map(([,name,icon])=>({name,icon}))]
  for(const {icon} of cards)register(icon,atlases[id],icon-kit.skills[0].icon)
  if(id==='frost'){
    const icons=new Map(cards.map(card=>[card.name,card.icon]))
    const ink=['紫霄雷咒','离火灵莲','太虚漩','星落术','流光符','八卦阵','天雷丹','星火丹']
    const bonus=['玄镜元婴','万雷归一','斗转星移','无相法']
    ink.forEach((name,i)=>register(icons.get(name),'arcana-icon ink-icon',i,3,3))
    bonus.forEach((name,i)=>register(icons.get(name),'arcana-icon bonus-icon',i,2,2))
  }
}
export const spell=i=>runes.get(i)||`<i class="spell s${i}" aria-hidden="true"></i>`
export const boonSpell=([id,,icon])=>runes.get('boon-'+id)||spell(icon)
