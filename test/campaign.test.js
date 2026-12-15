import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Realm,ultimates,WAVE,TAU,RADIUS,dist,direction,point} from '../src/realm.js'
import {regions,waves,inDanger} from '../src/regions.js'
import {newBook,restoreBook,completed,unlocked,startRun,clearMap,nextLeg,buildState,claim,nextReward,rankAt,bossLeg} from '../src/campaign.js'
import {castEnemy} from '../src/encounters.js'

function seedCombat(t,seed){
  t.mock.method(Math,'random',()=>((seed=seed*16807%2147483647)/2147483647))
}
const reload=b=>restoreBook(JSON.parse(JSON.stringify(b)),{})
const scene=r=>new Realm(()=>{},regions[r.index].id,ultimates.find(s=>s.id===r.skill),r)
function rewards(b){
  let reward,n=completed(b)
  for(let j=0;j<12&&(reward=nextReward(b.build,n));j++){
    assert.ok(reward.options.length)
    assert.ok(claim(b.build,n,reward.options[0][0]))
  }
  assert.equal(nextReward(b.build,n),null)
}
function at(n){
  const b=newBook({cleared:regions.slice(0,n).map(r=>r.id)})
  rewards(b)
  return b
}
test('unlocks and legacy gaps cannot skip a missing map or grant duplicate rewards',()=>{
  assert.equal(completed(newBook({wins:1})),1)
  const b=newBook({cleared:['altar','ember','bad-id','altar']})
  assert.equal(completed(b),1)
  assert.ok(unlocked(b,2))
  assert.equal(startRun(b,3,'swords'),null)
  rewards(b)
  assert.equal(b.build.cards.length,2)
  assert.equal(buildState(b.build).links.length,1)
  const r=startRun(b,1,'swords')
  const w=scene({...r,leg:2})
  assert.equal(clearMap(b,w),false)
  w.hit(w.boss,99999,'#fff')
  assert.ok(clearMap(b,w))
  assert.equal(completed(b),3)
  assert.equal(startRun(b,3,'frost'),null)
  rewards(b)
  assert.equal(b.build.cards.length,4)
  assert.ok(b.build.dan&&b.build.soul)
  assert.equal(startRun(b,3,'frost').level,13)
  assert.equal(claim(b.build,3,'life'),false)
})
test('health and ultimate cooldown carry through waves, boss entry and retries until a map restart',()=>{
  const b=at(5)
  let w=scene(startRun(b,5,'swords'))
  assert.equal(w.hero.hp,w.hero.maxhp)
  w.cast('ult')
  w.reduce('ult',7.5)
  for(const hp of [23,9,1]){
    w.hero.hp=hp
    w.hero.dash=1
    const remaining=w.hero.ult
    b.checkpoint=nextLeg(w)
    w=scene(reload(b).checkpoint)
    assert.equal(w.hero.hp,hp)
    assert.equal(w.hero.ult,remaining)
    w.cast('ult')
    assert.equal(w.ultTime,0)
    assert.equal(w.hero.dash,0)
    w.reduce('ult',1)
  }
  assert.ok(w.boss)
  w.hurt(999,w.boss,false,'contact')
  assert.equal(w.mode,'lost')
  const retry=scene(reload(b).checkpoint)
  assert.equal(retry.hero.hp,1)
  assert.equal(retry.hero.ult,10.5)
  assert.equal(retry.boss.hp,retry.boss.maxhp)
  const restart=scene(startRun(b,5))
  assert.equal(restart.hero.hp,restart.hero.maxhp)
  assert.equal(restart.hero.ult,0)
})

test('a second ultimate charge keeps its place in the recharge queue across checkpoints',()=>{
  const b=at(7)
  b.build.fate='double'
  const first=scene(startRun(b,7,'swords'))
  const cost=first.ultSkill.cooldown
  first.cast('ult')
  first.reduce('ult',3.25)
  const second=scene(nextLeg(first))
  assert.equal(second.charges('ult'),1)
  second.cast('ult')
  b.checkpoint=nextLeg(second)
  const third=scene(reload(b).checkpoint)
  assert.equal(third.charges('ult'),0)
  assert.equal(third.hero.ult,cost-3.25)
  assert.equal(third.hero.ultExtra,cost)
  third.reduce('ult',cost-3.25)
  assert.equal(third.charges('ult'),1)
  assert.equal(third.hero.ult,cost)
  third.reduce('ult',cost)
  assert.equal(third.charges('ult'),2)
})

test('full ten-map path. Recreate every wave and boss from JSON, then re-enter after death',t=>{
  // Fixed card offers and spawns keep the saved level at each boss reproducible.
  seedCombat(t,1117)
  let b=newBook()
  for(let i=0;i<10;i++){
    assert.equal(completed(b),i)
    assert.equal(unlocked(b,i+1),false)
    let r=startRun(b,i,'swords')
    assert.equal(r.level,rankAt(i))
    while(!bossLeg(r)){
      b.checkpoint=r
      b=reload(b)
      const w=scene(b.checkpoint)
      assert.ok(!w.boss)
      w.hero.invincible=1000
      const finalTide=i<8&&r.leg+1===waves[i]
      const limit=WAVE+(finalTide?2:0)
      for(let frame=0;frame<(limit+1)*60&&w.mode!=='waypoint';frame++){
        if(w.mode==='choose'){
          assert.ok(w.choose(w.options[0]))
        }
        w.tick(1/60,{x:Math.cos(frame/100),y:Math.sin(frame/100)})
      }
      assert.equal(w.mode,'waypoint',w.region.id+' wave '+r.leg)
      assert.equal(!!w.bossWarning,finalTide)
      assert.ok(w.time>=WAVE-1e-7&&w.time<=limit+1e-7)
      if(i===8)assert.equal(w.trial.hits.length,9)
      r=nextLeg(w)
    }
    assert.equal(r.leg,waves[i])
    assert.equal(r.level,Math.min(33,4+4*i))
    assert.equal(r.build.cards.length,Math.min(i+2,8))
    if(i>0)r.fortune=i%2
    b.checkpoint=r
    const lost=scene(r)
    assert.ok(lost.boss)
    lost.hero.invincible=0
    lost.hurt(5000)
    lost.hero.invincible=0
    lost.hurt(5000)
    assert.equal(lost.mode,'lost')
    b=reload(b)
    const w=scene(b.checkpoint)
    assert.equal(w.hero.hp,r.hp??w.hero.maxhp)
    assert.equal(w.hero.ult,0)
    assert.deepEqual(w.cards,r.build.cards)
    assert.equal(w.fortune,lost.fortune)
    if(i===9)assert.equal(w.trial.saved,b.bolts)
    w.hero.invincible=1000
    for(let frame=0;frame<1200&&w.mode==='play';frame++)w.tick(1/60)
    w.hit(w.boss,100000,'#ffcc00')
    if(i===9){
      for(let frame=0;frame<60*16&&!w.gateSpent;frame++)w.tick(1/60)
      assert.ok(w.gateSpent)
      w.hit(w.boss,100000,'#ffcc00')
    }
    assert.equal(w.mode,'won')
    assert.ok(clearMap(b,w))
    assert.equal(clearMap(b,w),false)
    b=reload(b)
    assert.equal(b.checkpoint,null)
    if([1,2,6].includes(i))assert.ok(nextReward(b.build,completed(b)))
    rewards(b)
  }
  assert.ok(b.ending.time>0)
  assert.equal(b.ending.build.cards.length,8)
  assert.equal(completed(b),10)
})
test('replay preserves boss checkpoint, total time and character',()=>{
  const b=at(5)
  b.checkpoint={...startRun(b,5,'phoenix'),leg:3,fortune:0}
  const json=JSON.stringify(b)
  const replay=scene({...startRun(b,0,'swords'),leg:1})
  replay.hit(replay.boss,50000,'#fff')
  assert.equal(clearMap(b,replay),false)
  assert.equal(JSON.stringify({...b,bests:{}}),json)
  assert.equal(scene(reload(b).checkpoint).fortune,'夜行')
})
test('free reallocation keeps a legal combo, skill limits and pending choices',()=>{
  const b=newBook({cleared:regions.slice(0,7).map(r=>r.id)})
  assert.ok(claim(b.build,7,2))
  assert.equal(claim(b.build,7,9),false)
  for(const id of [3,18,2,2,3,3,11,'blood','life','pure'])assert.ok(claim(b.build,7,id),id)
  const w=scene(startRun(reload(b),7,'swords'))
  assert.equal(w.primary.id,'lotus')
  assert.equal(w.lv[3],3)
  assert.equal(w.hero.maxhp,100)
  assert.equal(w.fate,'pure')
})
test('guardians have separate risks and counterplay',()=>{
  const boss=i=>scene({...startRun(at(i),i,'swords'),leg:waves[i],fortune:1})
  const golem=boss(3)
  const e=golem.boss,stone=golem.stones[0]
  Object.assign(e,{x:stone.x,y:stone.y,charge:{a:0,time:1,speed:100}})
  golem.tick(1/60)
  assert.ok(e.stun>0&&stone.hp===0&&e.hp<e.maxhp)
  const demon=boss(4)
  demon.stats.links=1
  demon.hit(demon.boss,100,'#fff')
  assert.equal(demon.barrier,0)
  const king=boss(6)
  king.seal=1
  castEnemy(king,king.boss,0,100)
  assert.ok(king.foes.length>1&&king.foes.slice(1).every(e=>e.type===2))
  const gate=boss(9)
  // Keep the full campaign build from bursting straight into the nine cuts.
  gate.cooldown.fill(Infinity)
  for(const form of [1,2]){
    gate.boss.hp=gate.boss.maxhp*(form===1?.6:.32)
    gate.tick(1/60)
    assert.equal(gate.form,form)
    castEnemy(gate,gate.boss,0,250)
  }
  assert.equal(gate.marks.find(m=>m.fromBoss).kind,'swoop')
  gate.hero.invincible=10
  for(let f=0;f<500&&!gate.marks.some(m=>m.returning);f++)gate.tick(1/60)
  assert.ok(gate.marks.some(m=>m.returning))
})

// Read the current contour like the player. Move into the nearest open
// sector, return to the centre of a ring or follow the illuminated seal.
function dodgeThunder(m,h){
  const origin={x:0,y:0}
  let target=m.refuge
  if(m.kind==='ring')target=m
  if(!target){
    const a=m.kind==='fissure'?m.a+TAU/4:m.kind==='cross'?m.a+(m.extra?TAU/16:TAU/8):
      m.kind==='gap'?m.a:direction(m,origin)
    const reach=Math.min(185,m.duration*222*.97)
    const r=m.shape==='outer'?(m.r+8)*1.32:m.extra?Math.max(115,m.r*3.9):m.kind==='gap'?110:reach
    const score=p=>dist(h,p)+dist(p,origin)*.08
    const directions=Array.from({length:8},(_,i)=>point(m,a+i*TAU/8,r))
    target=directions.filter(p=>dist(p,origin)<=RADIUS&&!inDanger(m,p)).sort((p,q)=>score(p)-score(q))[0]
  }
  assert.ok(target&&!inDanger(m,target))
  return dist(h,target)>4?point(origin,direction(h,target),1):origin
}

test('the nine combos can be crossed on foot, with no pauses or skipped hits, on all difficulties',t=>{
  seedCombat(t,346)
  for(const [tier,id] of ['easy','medium','hard','extreme'].entries()){
    const b=at(8)
    b.difficulty=id
    const w=scene(startRun(b,8,'swords'))
    const impacts=Array(9).fill(0)
    const seconds=WAVE
    // Even after waiting for 18 frames after each lock, an extreme run
    // must be possible at base speed without a dash, counter or ultimate.
    const reaction=id==='extreme'?.30:.05
    let previews=0,lastHit=0
    for(let frame=0;frame<seconds*60;frame++){
      assert.equal(w.mode,'play')
      const m=w.threat
      if(m?.next)previews++
      const move=m&&m.duration-m.delay>=reaction?dodgeThunder(m,w.hero):undefined
      w.tick(1/60,move)
      if(m&&m!==w.threat){
        if(id==='extreme'){
          const gap=frame+1-lastHit
          const beatFrames=[48,48,48,45,45,45,42,42,39][m.n]
          assert.equal(gap,m.pulse?beatFrames:m.n?90:84)
        }
        lastHit=frame+1
        impacts[m.n]++
        if(!m.last)assert.equal(w.threat,m.next)
      }
    }
    assert.equal(w.mode,'waypoint')
    assert.equal(w.threat,null)
    assert.equal(impacts.reduce((a,b)=>a+b),[51,54,59,40][tier])
    if(id==='extreme')assert.deepEqual(impacts,[4,4,3,4,3,4,4,5,9])
    assert.equal(impacts[8],9)
    assert.ok(previews>300)
    assert.deepEqual(w.trial.hits,Array(9).fill(true))
    assert.equal(w.trial.saved,3)
    assert.equal(nextLeg(w).seconds,seconds)
    if(id==='extreme')assert.equal(w.heart,true)
  }
})

test('standing guard or running a fixed circle no longer clears the nine combos',t=>{
  seedCombat(t,713)
  for(const s of ultimates)for(const idle of [true,false]){
    const b=newBook({cleared:regions.slice(0,8).map(r=>r.id)})
    b.school=b.build.school=s.id
    rewards(b)
    const w=scene(startRun(b,8))
    for(let j=0;j<2160&&w.mode==='play';j++){
      const h=w.hero,a=Math.atan2(h.y,h.x)+Math.PI/2+(Math.hypot(h.x,h.y)-190)/290
      w.tick(1/60,idle?undefined:{x:Math.cos(a),y:Math.sin(a)})
    }
    assert.equal(w.mode,'lost',s.id)
    assert.match(w.defeatTip,/劫/)
  }
})

test('one unprotected hit spoils only that combo and a replay starts with the heart restored',()=>{
  const r=startRun(at(8),8,'swords')
  const w=scene(r)
  w.foes=[]
  for(let frame=0;frame<12*60;frame++){
    w.tick(1/60)
    if(w.time>2.6)w.hero.invincible=20
  }
  assert.equal(w.heart,false)
  assert.deepEqual(w.trial.hits,[false,true,true])
  assert.equal(w.trial.saved,1)
  const retry=scene(r)
  assert.equal(retry.heart,true)
  assert.deepEqual(retry.trial.hits,[])
  assert.equal(retry.trial.saved,0)
})

test('one character can reach ascension using normal controls and the cards actually offered',t=>{
  seedCombat(t,1117)
  let b=newBook()
  const preference=[2,3,1,11,15,4,10,6,5,7,8,9,0]
  const forms=new Set()
  for(let i=0;i<regions.length;i++){
    const reward=nextReward(b.build,i)
    if(reward){
      const pick=['phoenix-drain','phoenix-siphon','phoenix-execute'].find(id=>reward.options.some(o=>o[0]===id))
      assert.ok(claim(b.build,i,pick))
    }
    let r=startRun(b,i,'phoenix'),attempts=0
    while(attempts<6){
      if(i&&bossLeg(r))r.fortune=i===9?0:1
      b.checkpoint=r
      b=reload(b)
      const w=scene(b.checkpoint)
      for(let j=0;j<21000&&['play','choose'].includes(w.mode);j++){
        if(w.mode==='choose')w.choose(preference.find(k=>w.options.includes(k))??w.options[0])
        const h=w.hero
        if(j%45===0&&h.hp<h.maxhp-23)w.cast('ult')
        const a=Math.atan2(h.y,h.x)+Math.PI/2+(Math.hypot(h.x,h.y)-(190+attempts*42))/290
        const dir=w.stage===8&&w.threat?dodgeThunder(w.threat,h):{x:Math.cos(a),y:Math.sin(a)}
        if(w.stage!==8&&(j%243===150||w.marks.some(m=>m.kind!=='bolt'&&m.delay<.15)))w.cast('dash',dir)
        w.tick(1/60,dir)
        if(i===9)forms.add(w.form)
        assert.equal(completed(b),i)
      }
      if(w.mode==='waypoint')r=nextLeg(w)
      else if(w.mode==='won'){
        assert.equal(w.level,i<8?rankAt(i)+3:rankAt(8))
        assert.ok(clearMap(b,w))
        break
      }else attempts++
    }
    assert.equal(completed(b),i+1)
  }
  assert.deepEqual([...forms],[0,1,2])
  assert.equal(b.ending.build.school,'phoenix')
  assert.ok(buildState(b.ending.build).linked(b.ending.build.main))
  assert.match(b.ending.build.main,/^phoenix-/)
  assert.equal(b.bolts,3)
})
