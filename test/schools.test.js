import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Realm} from '../src/realm.js'
import {schools,boonLevels,realmName,rankTitle,schoolById} from '../src/schools.js'
import {tradition,traditions} from '../src/traditions.js'
import {castCard} from '../src/rituals.js'
import {healthBonus} from '../src/school-combat.js'
import {fortunesFor} from '../src/fortunes.js'
import {promotionFor} from '../src/breakthrough-art.js'
import {newBook,restoreBook,startRun,buildState,claim,nextReward,clearMap,rankAt,freshBuild,nextLeg} from '../src/campaign.js'
import {regions,waves} from '../src/regions.js'

function play(w,frames,input){
  for(let i=0;i<frames;i++)w.tick(1/60,input)
}
const unique=arr=>assert.equal(new Set(arr).size,arr.length,arr.join(' '))
test('school rosters and refinements are distinct and every pair has one direct or bridging link',()=>{
  unique(schools.flatMap(s=>[...s.ranks,s.title]))
  unique(traditions.flatMap(([,k])=>k.skills.map(s=>s.name)))
  unique(traditions.flatMap(([,k])=>k.skills.slice(0,11).map(s=>s.text[1])))
  unique(traditions.flatMap(([,k])=>k.combos.map(s=>s.name)))
  unique(traditions.flatMap(([,k])=>Object.values(k.rewards).map(s=>s[0])))
  unique(schools.flatMap(s=>s.gifts))
  unique(schools.flatMap(s=>regions.flatMap((r,index)=>fortunesFor({index,skill:s.id}).map(([name])=>name))))
  for(const [,k] of traditions){
    assert.equal(k.skills.length,19)
    assert.equal(k.skills.filter(s=>s.kind==='功法').length,10)
    assert.equal(k.skills.filter(s=>s.kind==='心法').length,8)
    assert.equal(k.combos.length,15)
    for(const s of k.skills)for(const text of s.text.slice(0,s.kind==='心法'?1:3))assert.ok(text&&!text.includes('undefined'))
    for(let a=1;a<=10;a++){
      assert.equal(k.partners(a).length,3)
      for(let b=a+1;b<=10;b++){
        const bridge=k.partners(a).filter(i=>k.partners(b).includes(i))
        assert.equal(bridge.length+Number(k.partners(a).includes(b)),1)
      }
    }
  }
})
for(const s of schools){
  const kit=tradition(s.id)
  test(s.school+' binds its model, skill, rewards and title through restarts, chapter transitions, rebuilds and replay',()=>{
    let b=newBook()
    const other=schools.find(o=>o!==s)
    const first=startRun(b,0,s.id)
    assert.equal(startRun(b,0,other.id).skill,s.id)
    const w=new Realm(undefined,'altar',other,first)
    assert.equal(w.hero.motion.school,s.id)
    assert.equal(w.ultSkill,s)
    w.pending=w.level=2;w.offer()
    assert.ok(w.options.some(i=>s.affinity[i]))
    assert.ok(w.choose(w.options[0]))
    w.pending=w.level=3;w.offer()
    assert.deepEqual([...w.options].sort(),[...kit.partners(w.cards[0])].sort())
    assert.ok(w.choose(w.options[0]))
    b.checkpoint=nextLeg(w)
    b=restoreBook(JSON.parse(JSON.stringify(b)),{})
    const boss=new Realm(undefined,'altar',other,b.checkpoint)
    assert.equal(boss.links.length,1)
    assert.equal(boss.ultSkill,s)
    boss.hit(boss.boss,1e6,s.color)
    assert.ok(clearMap(b,boss))
    assert.equal(startRun(b,1).skill,s.id)
    assert.equal(startRun(b,0,other.id).skill,s.id)
    const draft=freshBuild(b.school)
    for(let n=1;n<=10;n++){
      for(let r;(r=nextReward(draft,n));){
        if(r.key!=='cards'){
          assert.ok(!claim(draft,n,tradition(other.id).boons[boonLevels[r.key]][0][0]))
          assert.ok(r.options.every(o=>kit.rewards[o[0]]))
        }
        assert.ok(claim(draft,n,r.options[0][0]))
      }
      assert.equal(buildState(draft).kit,kit)
      const fx=promotionFor({mode:'won',run:{index:n-1,skill:s.id}},true)
      if(n!==9)assert.equal(fx.title,rankTitle(s.id,n))
      if(n<9)assert.equal(fx.reward,s.gifts[n])
    }
    assert.equal(draft.cards.length,8)
    assert.equal(realmName(rankAt(8),s.id),s.ranks[8])
  })
  test(s.school+' counters an actual telegraphed strike with the correct action and timing',()=>{
    const r={...startRun(newBook(),0,s.id),index:8,level:rankAt(8)}
    const w=new Realm(undefined,'storm',s,r)
    play(w,1)
    assert.equal(w.threat.n,0)
    assert.equal(w.threat.pulse,0)
    w.hero.hp=65
    if(s.id==='swords')w.cast('dash',{x:1,y:0})
    if(s.id==='frost')play(w,32,{x:1,y:0})
    if(s.id==='phoenix'){
      while(w.threat.delay>.49)play(w,1)
      w.cast('dash',{x:1,y:0})
    }
    while(w.threat.delay>.08)play(w,1)
    assert.equal(w.threat.counter,true)
    play(w,6)
    // A counter cancels this single strike. The rest of the combo is still live.
    assert.equal(w.threat.pulse,1)
    assert.equal(w.threat.failed,false)
    assert.deepEqual(w.trial.hits,[])
    assert.equal(w.benefit.text,s.success)
    if(s.id==='body')assert.ok(w.armor>=10)
    if(s.id==='phoenix')assert.ok(w.hero.hp>=73)
  })
  test(s.school+' has two working local fortunes for each of the nine guardian choices',()=>{
    for(let index=1;index<10;index++){
      const r={...startRun(newBook(),0,s.id),index,level:rankAt(index),leg:waves[index]}
      const choices=fortunesFor(r)
      assert.equal(choices.length,2)
      for(const fortune of [0,1]){
        const w=new Realm(undefined,regions[index].id,s,{...r,fortune})
        assert.equal(w.fortune,choices[fortune][0])
        play(w,22)
        if(!w.swordPath)assert.ok(w.timers.guardianArt>w.time)
        assert.ok(Number.isFinite(w.boss.hp))
      }
    }
  })
  if(s.id==='swords')continue // Its positioning and reaction triggers have individual tests in arts.test.js.
  test(s.school+' actually casts all 15 pairs, their awakenings, all refinements and the nine breakthrough bonuses',()=>{
    for(const [i,c] of kit.combos.entries()){
      const w=new Realm(undefined,'altar',s)
      w.foes=[]
      w.level=rankAt(7)
      const target=w.spawn(4,0,120)
      target.hp=target.maxhp=100000
      w.learn(c.a);w.learn(c.b)
      for(const j of [c.a,c.b,0]){w.learn(j);w.learn(j)}
      w.dan=kit.boons[boonLevels.dan][i%3][0]
      w.soul=kit.boons[boonLevels.soul][i%3][0]
      w.fate=kit.boons[boonLevels.fate][i%3][0]
      assert.equal(w.primary,c)
      w.cast('ult')
      castCard(w,c.a,target)
      let elapsed=0
      if(s.id==='body'&&![2,4,6,10].includes(c.a)||s.id==='frost'&&[1,6,7,9].includes(c.a)||s.id==='phoenix'&&[1,2,4,5,6,10].includes(c.a)){
        assert.equal(w.stats.links,0)
        while(!w.stats.links&&elapsed<18){play(w,1);elapsed++}
      }
      assert.equal(w.stats.links,1)
      assert.ok(w.tasks.some(job=>job.at===w.time+.36))
      play(w,117-elapsed)
      assert.equal(w.stats.links,1)
      assert.ok(w.timers.soul>0)
      assert.ok(target.hp<target.maxhp)
      assert.ok(Number.isFinite(w.hero.hp+w.armor))
      assert.equal(w.shots.some(shot=>shot.kind==='sword'),false)
      assert.equal(w.wards.length,0)
    }
  })
}
test('three different heart effects use the same local slot without granting sword dual cultivation',()=>{
  const hero=id=>new Realm(undefined,'altar',schools.find(s=>s.id===id))
  const mage=hero('frost'),body=hero('body'),demon=hero('phoenix')
  for(const w of [mage,body,demon]){
    w.learn(11);w.learn(18)
    assert.ok(!w.dual)
    assert.ok(w.legal(1))
  }
  play(mage,1)
  assert.equal(mage.armor,7)
  assert.equal(body.hero.maxhp,160)
  demon.hero.hp=50
  demon.hit(demon.foes[0],9999,'#ff1100')
  assert.equal(demon.hero.hp,51)
})

test('old body checkpoints keep learned health bonuses and clamp only excess HP',()=>{
  const r=startRun(newBook(),0,'body')
  r.build.cards=[1,9,11]
  for(const hp of [175,106]){
    const w=new Realm(undefined,'altar',undefined,{...r,hp})
    assert.equal(w.hero.maxhp,160)
    assert.equal(w.hero.hp,Math.min(hp,160))
  }
})

test('body deals 85.5% damage, keeps the shield bonus and leaves fixed damage intact',t=>{
  const body=new Realm(undefined,'altar',schoolById('body'))
  const target=body.spawn(5,0,200)
  // Neutral damage roll without a critical hit.
  t.mock.method(Math,'random',()=>6/13)
  const damage=options=>{
    const before=target.hp
    body.hit(target,1000,'#fff',options)
    return before-target.hp
  }
  assert.equal(damage(),855)
  body.learn(13)
  assert.equal(damage(),855)
  body.shield(3,4)
  assert.equal(damage(),958)
  assert.equal(damage({exact:true}),1000)
  body.hurt(10)
  assert.equal(damage(),855)
})

test('phoenix deals 85% damage with low health, soul and brand bonuses preserved',()=>{
  const demon=new Realm(undefined,'altar',schoolById('phoenix'))
  const base=healthBonus(demon)
  assert.equal(base,.85)
  demon.hero.hp=70
  assert.equal(healthBonus(demon),base*1.125)
  demon.hero.hp=1
  assert.equal(healthBonus(demon),base*1.25)
  demon.learn(13)
  assert.equal(healthBonus(demon),base*1.45)
  assert.ok(Math.abs(healthBonus(demon,{branded:1})-base*1.57)<1e-9)
})

test('mage and demon icons use separate sheets with a distinct slot for every card',async()=>{
  const {spell,libraryBody,selection}=await import('../src/manual.js')
  for(const school of ['phoenix','frost']){
    const w=new Realm(undefined,'altar',schoolById(school))
    const entries=[...w.kit.skills,...Object.values(w.kit.rewards).map(([,name,icon])=>({name,icon}))]
    const tiles=entries.map(card=>spell(card.icon))
    assert.equal(new Set(tiles).size,28)
    assert.ok(tiles.every(tile=>tile.includes(school==='frost'?'arcana-icon':'asura-icon')))
    const revised=entries.filter((_,i)=>/ink-icon|bonus-icon/.test(tiles[i])).map(card=>card.name)
    assert.deepEqual(revised,school==='frost'?
      ['紫霄雷咒','离火灵莲','太虚漩','星落术','流光符','八卦阵','无相法','天雷丹','星火丹','玄镜元婴','万雷归一','斗转星移']:[])
    w.options=[1,2,5]
    for(const i of w.options){
      assert.ok(selection(w).includes(tiles[i]))
      assert.ok(libraryBody(1,school).includes(tiles[i]))
    }
    for(const tile of tiles.slice(19))assert.ok(libraryBody(4,school).includes(tile))
  }
})
