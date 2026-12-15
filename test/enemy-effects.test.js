import test from 'node:test'
import assert from 'node:assert/strict'
import {Realm,dist,point} from '../src/realm.js'
import {castEnemy,terrain,resolveDanger} from '../src/encounters.js'
import {advanceJourney} from '../src/journey.js'
import {inDanger,gateWaveColor} from '../src/regions.js'

function battle(region){
  const w=new Realm(undefined,region)
  w.foes=[];w.fx=[];w.motes=[]
  return w
}

test('enemy cast light releases with a volley or when the first marked strike lands',()=>{
  for(const [region,type,turn,delay] of [
    ['altar',2,0,0],['altar',4,0,1.34],['altar',5,0,0],
    ['frost',5,0,0],['frost',5,1,1.25],['ember',5,0,1.13],['ember',5,1,0],
    ['prison',5,0,1.32],['storm',5,0,1.2]
  ]){
    const w=battle(region),e=w.spawn(type,0,260)
    e.salvo=turn;w.time=5
    castEnemy(w,e,Math.PI,260)
    assert.equal(e.motion.releaseAt,w.time+delay,region)
    if(delay)assert.equal(w.marks[0].delay,delay)
    else assert.ok(w.shots.some(s=>s.kind==='orb'))
  }
})

test('crosses and whirlpools retain their locked geometry through impact and then expire',()=>{
  for(const region of ['prison','tide']){
    const w=battle(region)
    w.hero.x=-151;terrain(w)
    const m=w.marks[0],left=m.delay
    Object.assign(w.hero,point(m,m.a,100))
    w.projectiles(left-.02)
    assert.equal(w.fx.length,0)
    w.projectiles(.03)
    assert.equal(w.marks.length,0)
    const [impact]=w.fx.filter(f=>f.type==='enemyImpact')
    assert.equal(impact.region,region)
    assert.equal(impact.floor,true)
    assert.equal(impact.x,-151)
    const locked=impact.mark
    if(region==='tide'){
      assert.equal(w.hero.hp,100)
      assert.ok(!inDanger(locked,w.hero))
      assert.ok(inDanger(locked,point(m,m.a,39)))
      assert.ok(inDanger(locked,point(m,m.a+.5,100)))
    }else{
      assert.ok(w.hero.hp<100)
      assert.ok(inDanger(locked,point(m,m.a+Math.PI/2,140)))
      assert.ok(!inDanger(locked,point(m,m.a+Math.PI/4,140)))
    }
    assert.ok(w.motes.every(p=>Number.isFinite(p.x+p.y)))
    w.advanceEffects(.7)
    assert.ok(!w.fx.some(f=>f.type==='enemyImpact'))
  }
})

test('a cancelled dive does not leave a live strike or impact',()=>{
  const w=battle('ember'),bird=w.spawn(5,0,300)
  castEnemy(w,bird,Math.PI,300)
  bird.hp=0
  w.projectiles(1.14)
  assert.equal(w.hero.hp,100)
  assert.equal(w.marks.length,0)
  assert.ok(!bird.charge)
  assert.ok(!w.fx.some(f=>f.type==='enemyImpact'))
})

test('an enemy projectile flashes on damage only, including a partially shielded hit',()=>{
  for(const mode of ['open','invincible','blocked','partial','intercepted']){
    const w=battle('altar'),e=w.spawn(2,0,24)
    if(mode==='invincible')w.hero.invincible=.7
    if(mode==='blocked')w.shield(18,1)
    if(mode==='partial')w.shield(3,1)
    if(mode==='intercepted')w.shadows.push({x:22,y:0,block:true})
    castEnemy(w,e,Math.PI,24)
    w.projectiles(1/60)
    assert.equal(w.shots.length,0)
    const hits=w.fx.filter(f=>f.type==='enemyHit')
    assert.equal(hits.length,mode==='open'||mode==='partial'?1:0,mode)
    if(hits.length)assert.equal(hits[0].element,'shadow')
  }
})

test('gate projectiles retain their caster skin and the return wave never draws a player blade',()=>{
  const w=battle('gate'),boss=w.spawn(5,0,24)
  w.form=0
  castEnemy(w,boss,Math.PI,24)
  w.projectiles(1/60)
  const hit=w.fx.find(f=>f.type==='enemyHit')
  assert.equal(hit.skin,boss.skin)
  assert.equal(hit.element,'fire')
  w.form=2;boss.salvo=0
  castEnemy(w,boss,Math.PI,24)
  w.hero.invincible=10
  for(let f=0;f<500&&!w.marks.some(m=>m.returning);f++)w.tick(1/60)
  const returning=w.marks.find(m=>m.returning)
  assert.equal(returning.replay,0)
  resolveDanger(w,returning)
  w.cutLine(w.hero,boss,14,1,'#28f7d5')
  const [wave,blade]=w.fx.filter(f=>f.type==='line')
  assert.equal(wave.style,'gateWave')
  assert.equal(wave.color,gateWaveColor)
  assert.equal(blade.style,'blade')
  assert.notEqual(wave.color,blade.color)
})

test('a trial ring discharges on the dangerous band and leaves the safe centre clear',()=>{
  const w=battle('storm')
  w.stage=8;w.time=8*36+23.5;w.trial={index:5,hits:Array(5).fill(false),saved:0}
  const m=w.threat={x:0,y:0,kind:'ring',delay:.01,duration:1.5,r:141,width:49,damage:15,n:5}
  advanceJourney(w,1/60)
  const bolt=w.fx.find(f=>f.type==='bolt')
  assert.equal(dist(bolt,m),m.r)
  assert.ok(inDanger(m,bolt))
  assert.equal(w.hero.hp,100)
  assert.ok(w.fx.some(f=>f.type==='enemyImpact'&&f.trial))
})
