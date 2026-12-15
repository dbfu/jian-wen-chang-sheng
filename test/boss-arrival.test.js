import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Realm,WAVE} from '../src/realm.js'
import {newBook,startRun,nextLeg,bossLeg} from '../src/campaign.js'
import {bossArrival} from '../src/chapter-art.js'

const dt=1/60
function finalTide(secondsLeft,events=[]){
  const run=startRun(newBook(),0,'swords')
  run.level=4
  const w=new Realm(id=>events.push(id),'altar',undefined,run)
  w.time=WAVE-secondsLeft
  w.foes=[]
  w.attempted=true
  w.spawnTimer=w.packTimer=10
  return w
}

test('the boss warning sounds once, stops reinforcements and lets an empty wave end on time',()=>{
  const events=[],w=finalTide(4+dt,events)
  w.tick(dt)
  assert.ok(w.bossWarning)
  for(let i=0;i<119;i++)w.tick(dt)
  w.spawnTimer=w.packTimer=0
  for(let i=0;i<121;i++)w.tick(dt)
  assert.equal(events.filter(id=>id==='rumble').length,1)
  assert.equal(events.filter(id=>id==='bell').length,1)
  assert.equal(w.foes.length,0)
  assert.equal(w.mode,'waypoint')
  assert.equal(nextLeg(w).seconds,WAVE)
})

test('a surviving enemy retreats without attacking, holding up the boss indefinitely or awarding a kill',()=>{
  const w=finalTide(dt)
  const e=w.spawn(2,0,100)
  e.hp=100000
  e.timer=.1
  w.marks.push({x:0,y:0,r:100,kind:'blast',delay:.05,duration:.05,damage:100})
  w.shots.push({kind:'orb',x:35,y:0,speed:160,a:Math.PI,age:0,life:1,trail:[],damage:50})
  w.tick(dt)
  assert.equal(w.mode,'play')
  assert.ok(w.retreating)
  assert.equal(w.marks.length,0)
  assert.equal(w.shots.length,0)
  for(let i=0;i<119;i++)w.tick(dt)
  assert.ok(e.x>100)
  assert.equal(w.mode,'play')
  w.tick(dt)
  assert.equal(w.mode,'waypoint')
  assert.equal(w.hero.hp,w.hero.maxhp)
  assert.equal(w.kills,0)
  assert.equal(w.foes.length,0)
})

test('the last gem must reach the hero before the boss shield is awarded',()=>{
  const w=finalTide(dt)
  const e=w.spawn(1,0,330)
  w.gained=298
  w.tick(dt)
  w.hit(e,500,'#fff')
  w.tick(dt)
  assert.equal(w.mode,'play')
  assert.equal(w.gained,298)
  assert.equal(w.gems.length,1)
  for(let i=0;i<12&&w.mode==='play';i++)w.tick(dt)
  assert.equal(w.gems.length,0)
  assert.equal(w.mode,'waypoint')
  const run=nextLeg(w)
  assert.ok(bossLeg(run))
  assert.equal(run.kills,1)
  assert.equal(run.shield,15)
})

test('an ultimate cast at the buzzer finishes before the interlude, which does not advance combat',()=>{
  const w=finalTide(dt)
  w.cast('ult')
  for(let i=0;i<121;i++)w.tick(dt)
  assert.ok(w.ultTime>0&&w.finale)
  assert.equal(w.mode,'play')
  for(let i=0;i<15;i++)w.tick(dt)
  assert.equal(w.mode,'waypoint')
  const run=nextLeg(w),boss=new Realm(undefined,'altar',undefined,run)
  const fx=bossArrival(run)
  assert.equal(fx.unit.skin,boss.boss.skin)
  assert.notEqual(fx.unit.motion,boss.boss.motion)
  assert.ok(fx.reveal<fx.duration&&bossArrival(run,true).duration<fx.duration)
  boss.mode='arrival'
  const timer=boss.boss.timer
  boss.cast('ult')
  boss.tick(fx.duration)
  assert.equal(boss.time,0)
  assert.equal(boss.boss.timer,timer)
  assert.equal(boss.ultTime,0)
})
