import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Realm,combos,partners,spells,picks,ultimates,point,dist} from '../src/realm.js'
import {enterStage} from '../src/journey.js'
import {inDanger} from '../src/regions.js'

const dt=1/60
function step(w,n,input){
  for(let i=0;i<n;i++)w.tick(dt,input)
}
const empty=()=>{
  const w=new Realm()
  w.spawnTimer=w.packTimer=Infinity
  w.foes=[]
  return w
}

test('each of the 45 spell pairs either links immediately or has exactly one bridge',()=>{
  assert.equal(combos.length,15)
  for(const a of spells){
    assert.equal(new Set(partners(a)).size,3)
    for(const b of spells.filter(n=>n>a)){
      const w=empty()
      w.learn(a);w.choicesMade++
      w.rollChoices()
      assert.deepEqual(new Set(w.options),new Set(partners(a)))
      w.rollChoices(true)
      assert.ok(w.options.every(n=>!partners(a).includes(n)&&n!==a))
      w.learn(b);w.choicesMade++
      const shared=partners(a).filter(n=>partners(b).includes(n))
      assert.equal(shared.length+w.links.length,1)
      if(shared.length){
        w.rollChoices()
        assert.ok(w.options.includes(shared[0]))
        w.choose(shared[0])
        assert.equal(w.links.length,2)
        assert.equal(w.studying.length,3)
        assert.ok(w.primary.a===a||w.primary.b===a)
      }
    }
  }
})

test('ordinary and dual cultivation enforce slots, rank caps and remaining picks',()=>{
  const w=empty()
  for(const i of [6,7,18,6,7,6,14,7]){
    assert.ok(w.legal(i))
    w.options=[i];w.mode='choose';w.choose(i)
  }
  assert.deepEqual([w.lv[6],w.lv[7],w.spare],[3,3,0])
  assert.ok(!w.legal(4)&&!w.legal(16))
  w.learn(0)
  assert.equal(w.legal(0),false)
  const q=empty()
  q.learn(6);q.learn(7)
  q.choicesMade=4
  assert.equal(q.legal(18),false)
  q.learn(6);q.learn(6);q.learn(7)
  assert.ok(!q.legal(7)&&!q.legal(18))
})

test('level floors allow the full sequence without kills and freeze all 11 decisions',()=>{
  const w=empty(),stops=[],stages=[]
  // Isolate progression from combat, including heart and thunder instants.
  w.hero.invincible=500
  w.spawn=function(type,...args){
    const e=Realm.prototype.spawn.call(this,type,...args)
    if(type!==5){this.foes.pop();e.hp=0}
    return e
  }
  for(let k=1;k<=324*60;k++){
    const stage=w.stage
    w.tick(dt)
    if(w.stage!==stage)stages.push([w.stage,k/60,w.level])
    if(w.mode==='choose'){
      stops.push([w.level,k/60])
      const before=w.time
      w.tick(dt)
      assert.equal(w.time,before)
      if(w.special){
        w.rollChoices(true)
        assert.equal(w.rerolls,3)
      }
      assert.ok(w.options.length)
      w.choose(w.options[0])
    }
  }
  assert.equal(w.kills,0)
  assert.deepEqual(stops,[[2,12],[3,24],[6,48],[9,72],[10,84],[13,108],[14,120],[18,156],[23,204],[26,228],[29,252]])
  assert.deepEqual(stops.filter(([l])=>picks.includes(l)).map(([l])=>l),picks)
  assert.deepEqual(stages.map(([,t])=>t),[36,72,108,144,180,216,252,288,324])
  assert.equal(w.level,33)
  assert.equal(w.trial.hits.length,9)
  assert.equal(w.trial.saved,3)
  assert.ok(w.boss)
})

test('overflow grants both choices in order and survival ranks cannot earn the shield',()=>{
  const w=empty()
  w.gain(405)
  assert.equal(w.level,2)
  assert.equal(w.xp,305)
  step(w,1)
  assert.equal(w.mode,'choose')
  w.choose(w.options[0])
  step(w,1)
  assert.equal(w.level,3)
  assert.equal(w.xp,185)
  w.choose(w.options[0])
  step(w,1)
  assert.deepEqual([w.level,w.choicesMade,w.xp,w.xpNeeded],[4,2,0,0])
  enterStage(w,1)
  assert.equal(w.armor,15)
  w.hurt(25)
  assert.equal(w.hero.hp,100)
  w.hero.invincible=0
  w.hurt(25)
  assert.equal(w.hero.hp,90)
  const q=empty()
  q.level=3;q.time=32;q.gained=295
  q.progress()
  assert.equal(q.level,4)
  enterStage(q,1)
  assert.equal(q.armor,0)
})

test('every promotion uses the correct category and a special choice cannot spend a reroll',()=>{
  const w=empty()
  w.learn(6);w.learn(7)
  for(const [level,choice] of [[9,0],[13,1],[29,2]]){
    w.level=w.pending=level;w.offer()
    assert.equal(w.special,level)
    w.rollChoices(true)
    w.choose(choice)
  }
  assert.deepEqual([w.dan,w.soul,w.fate,w.rerolls,w.hero.hp,w.choicesMade],['blood','life','pure',3,80,0])
  w.hero.invincible=0;w.hurt(500)
  assert.equal(w.hero.hp,24)
  w.hero.invincible=0;w.hurt(500)
  assert.equal(w.mode,'lost')
})

test('stored charges recharge sequentially and instant recasts are prevented',()=>{
  for(const [key,fate] of [['dash','step'],['ult','double']]){
    const w=empty()
    w.fate=fate
    w.cast(key)
    const cd=w.hero[key]
    w.cast(key)
    assert.equal(w.charges(key),1)
    step(w,key==='dash'?38:139)
    w.cast(key)
    assert.equal(w.charges(key),0)
    assert.equal(w.hero[key+'Extra'],cd)
    w.reduce(key,w.hero[key])
    assert.equal(w.charges(key),1)
    assert.equal(w.hero[key],cd)
    w.reduce(key,cd)
    assert.equal(w.charges(key),2)
  }
})

test('optional lightning is opt-in, dodging earns the reward on the next boundary',()=>{
  const w=empty()
  w.time=29;w.level=4;w.hero.hp=60
  w.tick(dt)
  Object.assign(w.hero,{x:w.omen.x,y:w.omen.y})
  step(w,27)
  assert.ok(w.threat.optional)
  w.cast('dash',{x:1,y:0})
  step(w,100)
  assert.equal(w.stats.omens,1)
  assert.equal(w.hero.hp,60)
  step(w,300)
  assert.equal(w.hero.hp,68)
  assert.equal(w.stage,1)
})

test('demon can be broken by two distinct master actions and heart stops one damaging strike',()=>{
  const w=empty()
  w.time=180;enterStage(w,5)
  assert.ok(w.demon)
  w.link('return',w.demon)
  w.link('return',w.demon)
  assert.equal(w.proofs,1)
  w.time+=4.1
  w.link('return',w.demon)
  assert.equal(w.demon,null)
  assert.ok(w.heart)
  w.shield(12,12)
  w.hurt(12,null,true)
  assert.ok(w.heart)
  w.hero.invincible=0
  w.hurt(12,null,true)
  assert.ok(!w.heart)
  assert.equal(w.hero.hp,100)
})

test('all nine strikes match their zones in all three maps and earn at most three bolts',()=>{
  for(const region of ['altar','frost','ember']){
    const w=new Realm(undefined,region)
    w.time=288;enterStage(w,8)
    w.hero.invincible=45
    const seen=[]
    for(let k=0;k<2160;k++){
      w.tick(dt)
      const m=w.threat
      if(!m||seen[m.n])continue
      seen.push(m.kind)
      assert.ok(inDanger(m,w.hero))
      const escape=Array.from({length:32},(_,j)=>point(w.hero,j*Math.PI/16,195))
      assert.ok(escape.some(p=>!inDanger(m,p)))
    }
    assert.equal(seen.length,9)
    assert.deepEqual(seen.slice(3,6),region==='ember'?['ring','blast','ring']:Array(3).fill(region==='altar'?'gap':'cross'))
    assert.equal(w.trial.saved,3)
    const hp=w.boss.hp
    w.link('return',w.boss)
    assert.ok(w.boss.hp<=hp-Math.round(hp*.04))
    assert.equal(w.trial.saved,2)
    w.link('return',w.boss)
    assert.equal(w.trial.saved,2)
  }
})

test('risky kills, passive build choices and active movement keep state finite to ascension',()=>{
  const w=new Realm(undefined,'ember',ultimates.find(s=>s.id==='phoenix'))
  let choices=0
  for(let k=0;k<60*400;k++){
    w.hero.invincible=50
    const velocity={x:Math.cos(k/89),y:Math.sin(k/89)}
    if(k%160===0)w.cast('dash',velocity)
    if(k%100===0)w.cast('ult')
    w.tick(dt,velocity)
    if(w.mode==='choose'){
      assert.equal(new Set(w.options).size,w.options.length)
      if(!w.special)for(const i of w.options)assert.ok(w.legal(i))
      w.choose(w.options[0]);choices++
    }
    if(w.boss){w.hit(w.boss,1e6,'#ffffff');break}
    assert.ok(Number.isFinite(dist(w.hero,{x:0,y:0})))
  }
  assert.equal(choices,11)
  assert.equal(w.mode,'won')
})
