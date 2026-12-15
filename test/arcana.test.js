import test from 'node:test'
import assert from 'node:assert/strict'
import {Realm} from '../src/realm.js'
import {schoolById,rankAt} from '../src/schools.js'
import {castCard} from '../src/rituals.js'
import {onElement} from '../src/school-combat.js'

function arena(...skills){
  const events=[]
  const w=new Realm(id=>events.push(id),'altar',schoolById('frost'))
  w.foes=[];w.fx=[];w.spawnTimer=w.packTimer=99
  w.level=rankAt(2)
  for(const i of skills)w.learn(i)
  w.cooldown.fill(60)
  function foe(x,y=0){
    const e=w.spawn(3,0,x)
    Object.assign(e,{x,y,r:12,hp:100000,maxhp:100000,speed:0,timer:60})
    return e
  }
  function step(n){for(let i=0;i<n;i++)w.tick(1/60)}
  return {w,foe,step,events}
}

test('star sweeps the path once per enemy, even when the original target dies in flight',()=>{
  const {w,foe,step}=arena(0)
  const near=foe(144),target=foe(370),far=foe(440),aside=foe(230,80)
  castCard(w,0,target)
  target.hp=0
  step(5)
  assert.ok(near.hp<near.maxhp&&near.cold>0)
  const hp=near.hp
  assert.equal(far.hp,far.maxhp)
  step(20)
  assert.equal(near.hp,hp)
  assert.ok(far.hp<far.maxhp&&far.cold>0)
  assert.equal(aside.hp,aside.maxhp)
})

test('the opening star deals 62 base damage and its upgrade still chills',()=>{
  const {w,foe,step}=arena()
  const e=foe(180)
  const hits=[]
  w.hit=(target,power)=>{if(target===e)hits.push(power)}
  castCard(w,0,e)
  step(18)
  assert.deepEqual(hits,[62])
  assert.ok(e.cold<=0)
  w.learn(0) // Learning the upgrade readies the next automatic cast.
  step(18)
  assert.deepEqual(hits,[62,62*1.12])
  assert.ok(e.cold>0)
})

test('the ice field adds damage only to bosses inside it, independently of chill',t=>{
  const {w,foe,step}=arena()
  const boss=foe(200),mob=foe(160)
  boss.type=5
  t.mock.method(Math,'random',()=>.46)
  const damage=e=>{
    const before=e.hp
    w.hit(e,100)
    return before-e.hp
  }
  w.cast('ult')
  step(1)
  assert.equal(damage(boss),120)
  assert.equal(damage(mob),100)
  w.learn(13)
  assert.equal(damage(boss),142)
  assert.equal(damage(mob),122)
  boss.x=w.ultSkill.radius+1
  assert.equal(damage(boss),122)
  boss.x=200
  step(301)
  assert.equal(damage(boss),100)
})

test('ascended resonance returns once on an isolated target without repeating healing or cooldown reduction',()=>{
  const {w,foe,events}=arena(15)
  const e=foe(160)
  const hits=[]
  w.hit=(target,power)=>hits.push([target.x,power])
  w.level=rankAt(3)
  onElement(w,e)
  assert.deepEqual(hits,[[160,23]])
  hits.length=0
  w.level=rankAt(5)
  w.hero.hp=60
  w.hero.ult=10
  w.time=2
  onElement(w,e)
  onElement(w,e)
  assert.deepEqual(hits,[[160,23],[160,26]])
  assert.equal(w.hero.hp,62)
  assert.equal(w.hero.ult,9.5)
  assert.equal(events.filter(id=>id==='resonance').length,2)
  hits.length=0
  foe(340)
  w.time=4
  onElement(w,e)
  assert.deepEqual(hits,[[160,23],[340,26]])
})

test('three successive bolts prioritize frost and start one linked spell on impact',()=>{
  const {w,foe,step,events}=arena(1,3,1)
  const near=foe(155),cold=foe(-321),other=foe(0,250)
  cold.cold=1
  castCard(w,1,near)
  assert.equal(w.marks[0].target,cold)
  step(9)
  assert.equal(w.stats.links,0)
  assert.equal(cold.hp,cold.maxhp)
  step(1)
  assert.equal(w.lastTarget,cold)
  assert.equal(w.stats.links,1)
  assert.equal(near.hp,near.maxhp)
  step(25)
  assert.ok(other.hp<other.maxhp&&near.hp<near.maxhp)
  assert.equal(events.filter(e=>e==='bolt').length,3)
  assert.equal(events.filter(e=>e==='resonance').length,1)
  assert.equal(w.stats.links,1)
})

test('a meteor is aimed at the ground, a missed impact leaves ice without rewarding a hit',()=>{
  const {w,foe,step}=arena(6,2,6)
  const target=foe(300)
  castCard(w,6,target)
  target.y=300
  step(16)
  assert.equal(w.zones.length,0)
  step(2)
  assert.ok(w.zones.some(z=>z.kind==='snowField'&&z.x===300&&z.y===0))
  assert.equal(target.hp,target.maxhp)
  assert.equal(w.stats.links,0)
  assert.equal(w.timers.element,undefined)
})

test('ice rain follows moving enemies and skips a dead first target without losing the link',()=>{
  const {w,foe,step}=arena(7,6)
  const first=foe(140),second=foe(320),third=foe(-420)
  castCard(w,7,first)
  first.hp=0
  second.y=198
  step(14)
  assert.equal(w.stats.links,0)
  assert.equal(second.hp,second.maxhp)
  step(1)
  assert.equal(w.lastTarget,second)
  assert.ok(second.hp<second.maxhp&&second.cold>0)
  assert.equal(third.hp,third.maxhp)
  step(5)
  assert.ok(third.hp<third.maxhp)
  assert.equal(w.stats.links,1)
})

test('prism charge precedes both damage and the linked refraction',()=>{
  const {w,foe,step}=arena(9,6,9)
  const target=foe(340)
  castCard(w,9,target)
  assert.equal(w.fx.find(f=>f.kind==='prism').lines.length,3)
  step(7)
  assert.equal(target.hp,target.maxhp)
  assert.equal(w.timers.element,undefined)
  step(1)
  assert.ok(target.hp<target.maxhp&&w.timers.element>0)
  assert.equal(w.stats.links,1)
  step(10)
  assert.ok(w.fx.some(f=>f.kind==='prism'&&f.reflect))
})

test('northern ice freezes at takeoff and dash damage follows the travelled path',()=>{
  const {w,foe,step}=arena(16)
  const behind=foe(-102),ahead=foe(171)
  w.cast('dash',{x:1,y:0})
  assert.ok(behind.frozen>0)
  const hp=behind.hp
  step(9)
  assert.equal(ahead.hp,ahead.maxhp)
  step(2)
  assert.ok(ahead.hp<ahead.maxhp)
  assert.equal(behind.hp,hp)
  assert.equal(w.stats.links,1)
})
