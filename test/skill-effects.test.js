import test from 'node:test'
import assert from 'node:assert/strict'
import {Realm,dist} from '../src/realm.js'

function setup(...skills){
  const w=new Realm()
  w.foes=[];w.fx=[]
  for(const i of skills)w.learn(i)
  return w
}

test('pursuit seals explode on hits 3, 6 and 9, with one large detonation',()=>{
  const w=setup(7,7,7)
  const e=w.spawn(4,0,300)
  e.hp=e.maxhp=4000
  w.markTarget()
  assert.equal(w.quarry,e)
  for(let i=1;i<=9;i++){
    w.swordHit({damage:1},e)
    const bursts=w.fx.filter(f=>f.type==='sealBurst')
    assert.equal(bursts.length,Math.floor(i/3))
    assert.equal(bursts.filter(f=>f.big).length,Math.floor(i/9))
  }
  w.advanceEffects(.5)
  assert.ok(!w.fx.some(f=>f.type==='sealBurst'))
})

test('orbit trails follow the combat radius, rotation and charge of each ring',()=>{
  const w=setup(4,4)
  w.orbit(.01)
  assert.ok(w.wards.every(p=>p.r===104))
  w.running=.5;w.orbit(.01)
  assert.ok(w.wards.every(p=>p.r===150))
  w.learn(4);w.learn(1);w.orbit(.01)
  assert.deepEqual([...new Set(w.wards.map(p=>p.r))],[82,-151])
  for(const p of w.wards)assert.ok(Math.abs(dist(w.hero,p)-Math.abs(p.r))<1e-6)
  w.charged=true
  assert.ok(w.intercept(w.wards[0],w.wards[0]))
  assert.equal(w.charged,false)
})

test('a barrier interception shows the contact and the reflection exactly once',()=>{
  const w=setup(9,10)
  w.hero.x=200;w.plant()
  const s={x:83,y:2}
  w.mirrorEnd=.7
  assert.ok(w.intercept(s,{x:83,y:-2}))
  const effects=w.fx.filter(f=>f.type==='parry')
  assert.equal(effects.length,2)
  assert.equal(effects[0].x,s.x)
  assert.equal(effects[1].x,w.hero.x)
  assert.equal(effects.filter(f=>f.label).length,1)
  assert.equal(w.mirrorEnd,0)
  assert.ok(!w.intercept(s,{x:83,y:-2}))
})

test('a returning moon blade signals its turn once, an ordinary one never does',()=>{
  const w=setup(3)
  w.ice(w.hero,0,10)
  w.ice(w.hero,0,10,{back:w.hero})
  for(let i=0;i<43;i++)w.projectiles(1/60)
  assert.ok(!w.fx.some(f=>f.type==='iceTurn'))
  for(let i=0;i<8;i++)w.projectiles(1/60)
  assert.equal(w.fx.filter(f=>f.type==='iceTurn').length,1)
  assert.equal(w.shots.filter(s=>s.returning).length,1)
})

test('quicken reports only the cooldown actually restored, including an extra charge',()=>{
  const w=setup(16)
  w.quicken('dash',.6)
  assert.equal(w.benefit,undefined)
  w.hero.dash=.2
  w.quicken('dash',.6)
  assert.match(w.benefit.text,/0\.2/)
  w.hero.dash=.1;w.hero.dashExtra=2
  w.quicken('dash',.6)
  assert.match(w.benefit.text,/0\.6/)
  assert.equal(w.hero.dash,1.5)
})
