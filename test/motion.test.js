import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Realm} from '../src/realm.js'
import {motionFor, followMotion, rememberLocation, sampleMotion, swordPose} from '../src/motion.js'

test('stride follows ground distance, independent of refresh rate',()=>{
  const actor={type:1,x:0,y:0,speed:106}
  actor.motion=motionFor(actor,1)
  actor.x=53
  followMotion(actor,.5,.5,1)
  assert.equal(sampleMotion(actor,.5).x,26.5)
  assert.equal(sampleMotion(actor,.5).gait,Math.PI)
  rememberLocation(actor)
  followMotion(actor,.5,1,1)
  assert.equal(actor.motion.pace,2*Math.PI)
  assert.equal(sampleMotion(actor,.25).x,53)
})

test('the sword keeps its pre-release pose across a fixed-step boundary',()=>{
  const m=motionFor({x:0,y:0},1)
  m.readyAt=1
  const from=swordPose(m,.993).angle
  m.readyAt=Infinity
  m.castAt=1
  assert.equal(swordPose(m,.993).angle,from)
  assert.ok(swordPose(m,1).angle>1)
  assert.ok(swordPose(m,1.16).angle<0)
  assert.equal(swordPose(m,1.46).angle,0)
  m.ultAt=2
  assert.ok(swordPose(m,2.6).salute>.99)
  assert.ok(swordPose(m,3.76).slam>.99)
})

test('dash trails retain independent poses and do not move during a choice',()=>{
  const r=new Realm()
  r.cast('dash',{x:1,y:0})
  for(let i=0;i<10;i++)r.tick(1/60)
  const traces=r.fx.filter(f=>f.type==='trace')
  assert.ok(traces.length>1)
  assert.notEqual(traces[0].actor.motion,r.hero.motion)
  assert.ok(traces.at(-1).actor.x>traces[0].actor.x)
  r.rollChoices()
  const frozen=structuredClone(r.hero.motion)
  r.tick(1/60,{x:-1,y:0})
  assert.deepEqual(r.hero.motion,frozen)
})

test('recall tracks movement until release and keeps the actual strike and hit positions',()=>{
  const w=new Realm()
  w.foes=[]
  const north=w.spawn(1,Math.PI/2,110),east=w.spawn(1,0,110)
  w.cast('dash',{x:1,y:0})
  const p=w.recalls[0]
  w.hero.x=220
  assert.deepEqual(w.recallPath(p),{to:{x:220,y:0},r:32})
  Object.assign(w.hero,{x:0,y:220})
  w.time=.89;w.stepArts(w.hero,1/60,false)
  assert.equal(north.hp,north.maxhp)
  const before={x:north.x,y:north.y}
  w.time=.91;w.stepArts(w.hero,1/60,false)
  assert.equal(w.recalls.length,0)
  assert.ok(north.hp<north.maxhp)
  assert.equal(east.hp,east.maxhp)
  const strike=w.fx.find(f=>f.type==='recall')
  w.hero.y=430;north.y=510
  assert.deepEqual(strike.to,{x:0,y:220})
  assert.deepEqual(strike.hits,[before])
  w.advanceEffects(.81)
  assert.ok(!w.fx.includes(strike))
})

test('the rank three lane includes enemies past the player',()=>{
  const w=new Realm()
  w.foes=[];w.lv[0]=3
  const e=w.spawn(1,0,420)
  const p={x:0,y:0}
  w.hero.x=200
  const preview=w.recallPath(p)
  assert.deepEqual(preview,{to:{x:470,y:0},r:47})
  w.recall(p)
  const strike=w.fx.find(f=>f.type==='recall')
  assert.deepEqual(strike.to,preview.to)
  assert.equal(strike.r,preview.r)
  assert.ok(e.hp<e.maxhp)
})

test('shadow faces its own target, casts twice and fades independently of the hero',()=>{
  const w=new Realm()
  w.foes=[];w.learn(6)
  const e=w.spawn(4,Math.PI,230)
  w.shadow(w.hero)
  const s=w.shadows[0]
  w.hero.motion.ultAt=0
  w.time=.23;w.shadowStep()
  assert.equal(s.motion.face,-1)
  assert.equal(w.hero.motion.face,1)
  assert.equal(s.motion.castAt,.23)
  assert.equal(swordPose(s.motion,w.time).ultimate,0)
  e.x=235
  w.time=1.14;w.shadowStep()
  assert.equal(s.motion.face,1)
  assert.equal(s.motion.castAt,1.14)
  w.time=2.2;w.shadowStep()
  assert.equal(w.fx.filter(f=>f.style==='shadow').length,2)
  w.time=2.41;w.shadowStep()
  assert.equal(w.shadows.length,0)
})

test('melee leap, ranged spell and stone smash start on combat events',()=>{
  const r=new Realm()
  r.foes=[]
  for(let i=1;i<=5;i++)r.spawn(i,i,([1,3].includes(i)?44:320))
  for(const e of r.foes)e.timer=.01
  r.tick(1/60)
  for(const e of r.foes){
    if(e.type===1||e.type===3)assert.equal(e.motion.leapAt,r.time)
    else assert.equal(e.motion.castAt,r.time)
  }
  assert.equal(r.shots.filter(s=>s.kind==='orb').length,13)
  assert.equal(r.marks.filter(m=>m.kind==='blast').length,6)
})
