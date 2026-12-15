import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Realm} from '../src/realm.js'
import {schoolById,rankAt} from '../src/schools.js'
import {castCard,effect} from '../src/rituals.js'
import {stepBlood} from '../src/blood.js'

function arena(...skills){
  const w=new Realm(undefined,'altar',schoolById('phoenix'))
  w.foes=[];w.fx=[];w.spawnTimer=w.packTimer=99
  w.level=rankAt(2)
  for(const i of skills)w.learn(i)
  w.cooldown.fill(60)
  function foe(x,y=0,type=3){
    const e=w.spawn(type,0,x)
    Object.assign(e,{x,y,r:12,hp:100000,maxhp:100000,speed:0,timer:60})
    return e
  }
  function step(n){for(let i=0;i<n;i++)w.tick(1/60)}
  const effects=kind=>w.fx.filter(f=>f.type==='blood'&&f.kind===kind)
  return {w,foe,step,effects}
}

test('the river advances through targets and erases only orbs that its front reached',()=>{
  const {w,foe,effects}=arena(1,1,8)
  const near=foe(171),far=foe(540),side=foe(300,100)
  const orb={kind:'orb',x:424,y:20},other={kind:'sword',x:424,y:20}
  w.shots=[orb,other]
  castCard(w,1,far)
  const [river]=effects('river')
  river.age=.15;stepBlood(w)
  assert.ok(near.burn>0)
  assert.equal(far.hp,far.maxhp)
  assert.ok(w.shots.includes(orb))
  assert.equal(w.stats.links,1)
  const hp=near.hp
  river.age=.38;stepBlood(w)
  assert.equal(near.hp,hp)
  assert.ok(far.burn>0)
  assert.equal(side.hp,side.maxhp)
  assert.deepEqual(w.shots,[other])
  assert.equal(w.stats.links,1)
})

test('a missed wheel cannot heal or spend the link timer, a sweep drains once',()=>{
  const {w,foe,step}=arena(4,4,7)
  w.hero.hp=35
  const far=foe(450)
  castCard(w,4,far)
  step(39)
  assert.equal(w.stats.links,0)
  assert.equal(w.hero.hp,35)
  assert.equal(w.timers[w.primary.id],undefined)
  const near=foe(115),edge=foe(-232)
  castCard(w,4,near)
  step(7)
  assert.equal(w.stats.links,0)
  step(14)
  assert.equal(w.stats.links,1)
  assert.ok(near.hp<near.maxhp&&edge.hp<edge.maxhp)
  assert.equal(w.hero.hp,42) // five from the wheel, two from the realm
  assert.equal(far.hp,far.maxhp)
})

test('pack kills share one heal every half second, independently of the three second hit heal',()=>{
  const {w,foe}=arena(11)
  w.hero.hp=40
  const kill=()=>w.hit(foe(100),1e6)
  for(let i=0;i<10;i++)kill()
  assert.equal(w.kills,10)
  assert.equal(w.hero.hp,44) // one hit, one kill and the extra point from 换血经
  w.time=.49
  kill()
  assert.equal(w.hero.hp,44)
  w.time=.5
  kill()
  assert.equal(w.hero.hp,46)
  const e=foe(100)
  w.time=2.99
  w.hit(e,1)
  assert.equal(w.hero.hp,46)
  w.time=3
  w.hit(e,1)
  assert.equal(w.hero.hp,48)
})

test('five bone paths share a link, an enhanced prison spares bosses from stun',()=>{
  const {w,foe,step,effects}=arena(10,10,4,5,5)
  const target=foe(352),side=foe(330,215)
  castCard(w,10,target)
  assert.equal(effects('bones').length,5)
  step(8)
  assert.equal(w.stats.links,0)
  step(7)
  assert.equal(w.stats.links,1)
  assert.ok(target.hp<target.maxhp&&side.hp<side.maxhp)
  const boss=foe(400,30,5)
  castCard(w,5,target)
  step(10)
  assert.ok(target.stun>1.2)
  assert.ok(!(boss.stun>0))
  assert.ok(boss.hp<boss.maxhp)
})

test('specters cross a distant victim, while only a primary strike can start a combo',()=>{
  const {w,foe,step,effects}=arena(6,6,2)
  const target=foe(525)
  castCard(w,6,target)
  assert.equal(target.hp,target.maxhp)
  assert.equal(w.zones[0].kind,'emberField')
  step(9)
  assert.ok(target.hp<target.maxhp)
  assert.equal(w.stats.links,1)
  effect(w,'shade',target)
  assert.equal(effects('specter').length,3)
  step(36)
  assert.equal(w.stats.links,1)
})

test('a boss takes priority for the brand and rank two claws add a third strike',()=>{
  const {w,foe,step,effects}=arena(7,7,0)
  const near=foe(120),elite=foe(204,0,4),boss=foe(480,0,5)
  castCard(w,7,near)
  assert.equal(w.quarry,boss)
  assert.equal(boss.branded,9)
  assert.equal(elite.hp,elite.maxhp)
  castCard(w,0,boss)
  step(12)
  assert.equal(effects('talon').length,3)
  assert.equal(near.hp,near.maxhp)
})

test('sacrifice is paid once and cannot kill the caster, poison precedes detonation',()=>{
  const {w,foe,step,effects}=arena(9,9,3,5,18)
  const target=foe(300)
  w.hero.hp=1;w.hero.ult=10
  castCard(w,9,target)
  assert.equal(w.hero.hp,1)
  assert.equal(w.hero.ult,8)
  assert.equal(target.hp,target.maxhp)
  castCard(w,3,target)
  step(2)
  assert.ok(target.poison>w.time)
  step(10)
  assert.ok(effects('toxin').length>0)
  assert.ok(w.hero.hp>0&&w.hero.ult>7)
})

test('blood flame scales the pre-heal damage once for all six pulses and the finale',t=>{
  const {w,foe,step}=arena()
  const target=foe(150)
  t.mock.method(Math,'random',()=>6/13)
  w.hero.hp=40
  w.cast('ult')
  assert.equal(w.hero.hp,60)
  step(133)
  assert.equal(target.maxhp-target.hp,6*34+128)
})

test('near death transformation is available once per wave and lasts six seconds',()=>{
  const {w,effects}=arena()
  w.level=rankAt(7)
  w.hurt(200)
  assert.equal(w.hero.hp,30)
  assert.equal(w.demonEnd,6)
  assert.equal(effects('rebirth').length,1)
  w.hero.invincible=0;w.wave++
  w.hurt(200)
  assert.equal(w.hero.hp,30)
  w.hero.invincible=0
  w.hurt(200)
  assert.equal(w.mode,'lost')
})
