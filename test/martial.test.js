import test from 'node:test'
import assert from 'node:assert/strict'
import {Realm} from '../src/realm.js'
import {schoolById,rankAt} from '../src/schools.js'
import {castCard,effect} from '../src/rituals.js'

function arena(){
  const events=[]
  const w=new Realm(id=>events.push(id),'altar',schoolById('body'))
  w.foes=[];w.fx=[];w.spawnTimer=w.packTimer=99
  w.cooldown.fill(60)
  function foe(x,y=0){
    const e=w.spawn(3,0,x)
    Object.assign(e,{x,y,r:12,hp:100000,maxhp:100000,speed:0,timer:60})
    return e
  }
  function step(n){for(let j=0;j<n;j++)w.tick(1/60)}
  return {w,foe,step,events}
}
const effects=(w,k)=>w.fx.filter(f=>f.type==='martial'&&f.kind===k)

test('one punch sweeps several enemies but earns one bead, and a missed heavy punch retains both',()=>{
  const {w,foe,step,events}=arena()
  const near=foe(156),far=foe(277)
  castCard(w,0,near)
  assert.equal(near.hp,near.maxhp)
  step(4)
  assert.ok(near.hp<near.maxhp)
  assert.equal(far.hp,far.maxhp)
  const hp=near.hp
  step(14)
  assert.equal(near.hp,hp)
  assert.ok(far.hp<far.maxhp)
  assert.equal(w.fistPower,1)
  castCard(w,0,near);step(18)
  assert.equal(w.fistPower,2)
  castCard(w,0,near)
  near.y=far.y=180
  step(19)
  assert.equal(w.fistPower,2)
  assert.equal(events.includes('heavyFist'),false)
  castCard(w,0,near);step(10)
  assert.equal(events.filter(id=>id==='heavyFist').length,1)
  assert.equal(w.fistPower,0)
  assert.equal(effects(w,'quake').length,1)
})

test('tiger palm requires contact to start a link and its follow-up cannot trigger another',()=>{
  const {w,foe,step}=arena()
  const enemy=foe(361)
  w.level=rankAt(4)
  w.learn(1);w.learn(9);w.learn(7)
  w.cooldown.fill(60)
  castCard(w,1,enemy)
  enemy.y=230;step(31)
  assert.equal(w.stats.links,0)
  assert.equal(w.timers['body-0'],undefined)
  enemy.y=0
  castCard(w,1,enemy);step(11)
  assert.equal(w.stats.links,0)
  step(3)
  assert.equal(w.stats.links,1)
  assert.equal(effects(w,'palm').length,0)
  step(9)
  assert.equal(effects(w,'palm').length,1)
  step(40)
  assert.equal(w.stats.links,1)
  assert.equal(w.timers['body-2'],undefined)
})

test('charging the next punch requires crossing a foe or actually absorbing damage',()=>{
  const {w,foe,step}=arena()
  w.cast('dash',{x:1,y:0});step(12)
  assert.equal(w.fistPower,0)
  step(150)
  const e=foe(w.hero.x+125)
  w.cast('dash',{x:1,y:0});step(6)
  assert.ok(e.hp<e.maxhp)
  assert.equal(w.fistPower,2)
  w.fistPower=0
  w.shield(2,4);w.hurt(20)
  assert.equal(w.fistPower,0)
  step(30)
  w.level=rankAt(3);w.hurt(20)
  assert.equal(w.fistPower,2)
  assert.equal(effects(w,'shards').length,1)
  step(17)
  assert.equal(effects(w,'counter').length,1)
  assert.equal(effects(w,'quake').length,1)
})

test('falling vajra locks the ground point and strikes when its tip lands',()=>{
  const {w,foe,step}=arena()
  const target=foe(317),other=foe(350,90)
  castCard(w,7,target)
  target.y=190
  step(13)
  assert.equal(other.hp,other.maxhp)
  step(2)
  assert.ok(other.hp<other.maxhp&&other.stun>0)
  assert.equal(target.hp,target.maxhp)
})

test('the moving golden body deals exactly three pulses and a single final hit',()=>{
  const {w,foe,events}=arena()
  const e=foe(290)
  const hits=[]
  w.hit=(target,amount)=>{if(target===e)hits.push(amount)}
  w.cast('ult')
  assert.equal(w.armor,24)
  for(let i=0;i<133;i++)w.tick(1/60,i<60?{x:1,y:0}:undefined)
  assert.deepEqual(hits,[38,38,38,195])
  assert.equal(events.filter(id=>id==='heavyFist').length,3)
  assert.equal(effects(w,'finale').length,1)
  assert.equal(effects(w,'finale')[0].x,w.hero.x)
  assert.equal(w.fx.some(f=>f.type==='line'||f.type==='goldBody'),false)
})

test('ordinary shielding tops up to 18 without replacing or extending golden body',()=>{
  const {w,foe}=arena()
  const e=foe(100)
  assert.equal(w.hero.maxhp,125)
  w.level=rankAt(3)
  effect(w,'shell',e)
  effect(w,'bell',e)
  assert.equal(w.armor,18)
  assert.equal(w.timers.guard,undefined)
  w.cast('ult')
  assert.equal(w.armor,18+34)
  const shields=structuredClone(w.hero.shields)
  effect(w,'iron',e)
  assert.deepEqual(w.hero.shields,shields)
})

test('close hits respect the shield limit and the three second guard cooldown',()=>{
  const {w,foe}=arena()
  const e=foe(100)
  w.level=rankAt(1)
  w.shield(17,4)
  w.hit(e,1)
  assert.equal(w.armor,18)
  w.hurt(20)
  assert.equal(w.armor,0)
  w.time=2.99
  w.hit(e,1)
  assert.equal(w.armor,0)
  w.time=3
  w.hit(e,1)
  assert.equal(w.armor,3)
})

test('dragon pull reels enemies in over time and does not displace a boss',()=>{
  const {w,foe,step}=arena()
  const e=foe(345),boss=foe(-297)
  boss.type=5
  castCard(w,5,e)
  step(8)
  assert.equal(e.x,345)
  step(6)
  assert.ok(e.x>108&&e.x<345)
  step(7)
  assert.equal(e.x,108)
  assert.equal(boss.x,-297)
  assert.ok(boss.hp<boss.maxhp)
})
