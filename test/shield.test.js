import test from 'node:test'
import assert from 'node:assert/strict'
import {Realm,ultimates} from '../src/realm.js'

const impacts=w=>w.fx.filter(f=>f.type==='shieldHit'||f.type==='martial'&&['block','shards'].includes(f.kind))

test('all schools show a single impact, and only shatter when the last layer breaks',()=>{
  for(const skill of ultimates){
    const w=new Realm(undefined,'altar',skill)
    w.shield(1,4)
    w.time=.4
    w.shield(20,2)
    assert.equal(w.hero.motion.shieldAt,0)
    const hp=w.hero.hp
    assert.equal(w.hurt(5,{x:0,y:100}),0)
    assert.equal(w.hero.hp,hp)
    assert.equal(w.hero.shields[0].value,0)
    assert.ok(w.armor>0)
    const [hit]=impacts(w)
    assert.equal(hit.kind,'block')
    assert.equal(hit.a,Math.PI/2)
    w.hurt(80)
    assert.deepEqual(impacts(w),[hit])
    w.advanceEffects(.4)
    assert.equal(impacts(w).length,0)
    w.time=1.3
    w.move(.9,{x:0,y:0})
    assert.ok(w.hurt(30)>0)
    assert.equal(w.armor,0)
    assert.deepEqual(impacts(w).map(f=>f.kind),['shards'])
    w.shield(4,1)
    assert.equal(w.hero.motion.shieldAt,w.time)
  }
})

test('a mirror parry and natural expiry produce no armor hit or fragments',()=>{
  const w=new Realm()
  w.shield(15,1)
  w.mirrorEnd=.4
  w.hurt(20)
  assert.equal(w.armor,15)
  w.time=1
  w.move(1/60,{x:0,y:0})
  assert.equal(w.armor,0)
  assert.deepEqual(impacts(w),[])
})

test('a projectile flashes on the side it came from even if the caster has moved',()=>{
  const w=new Realm()
  w.shield(15,4)
  const caster={x:-180,y:0,type:2}
  w.orb(caster,0,'fire',120,5,{origin:{x:-24,y:0}})
  caster.x=180
  w.projectiles(1/60)
  assert.equal(impacts(w)[0].a,Math.PI)
})
