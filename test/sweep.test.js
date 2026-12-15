import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Realm,WAVE} from '../src/realm.js'
import {startRun,newBook,nextLeg} from '../src/campaign.js'
import {regions} from '../src/regions.js'
import {advanceJourney} from '../src/journey.js'
import {waveSweep} from '../src/sweep.js'

function scene(index,leg,skill='swords',fortune=null){
  const run={...startRun(newBook(),0,skill),index,leg,fortune}
  const w=new Realm((id,mobs)=>{
    if(id==='sweep')w.sweep=waveSweep(w.hero,mobs)
  },regions[index].id,undefined,run)
  return w
}

test('the White Tiger kick blessing lands both sweeps without triggering wave cleanup',()=>{
  const w=scene(3,2,'body',0)
  w.cooldown[0]=60
  w.boss.x=120;w.boss.y=0
  for(let i=0;i<20;i++)w.tick(1/60)
  const kicks=w.fx.filter(f=>f.type==='martial'&&f.kind==='sweep')
  assert.deepEqual(kicks.map(f=>f.index),[0,1])
  assert.ok(w.boss.hp<w.boss.maxhp)
  assert.equal(w.sweep,undefined)
  assert.equal(w.mode,'play')
})

test('a wave retires every survivor in distance order with no extra kills, shield or damage',()=>{
  const w=scene(5,0)
  w.gained=299
  w.foes=[]
  const near=w.spawn(1,0,75),far=w.spawn(4,0,760)
  w.markDanger(far,'blast',w.hero,.1,100)
  w.orb(far,0,'shadow',100,5)
  w.time=WAVE
  advanceJourney(w,1/60)
  assert.equal(w.mode,'waypoint')
  assert.equal(w.foes.length+w.shots.length+w.marks.length,0)
  const [a,b]=w.sweep.targets
  assert.equal(a.actor,near)
  assert.equal(b.actor,far)
  assert.ok(a.at<b.at && b.at+.42<=w.sweep.duration)
  w.tick(w.sweep.duration)
  assert.equal(w.hero.hp,w.hero.maxhp)
  const r=nextLeg(w)
  assert.equal(r.kills,0)
  assert.equal(r.seconds,WAVE)
  assert.equal(r.shield,0)
})

test('a trial sweep cannot capture the next three spirits',()=>{
  const w=scene(8,0)
  advanceJourney(w,1/60)
  const previous=[...w.foes]
  w.time=12
  advanceJourney(w,1/60)
  assert.deepEqual(w.sweep.targets.map(t=>t.actor),previous)
  assert.equal(w.foes.length,3)
  assert.ok(w.foes.every(e=>e.spirit&&e.hp>0&&!previous.includes(e)))
})

test('a guardian defeat sweeps its living escorts and keeps the boss death separate',()=>{
  const w=scene(0,1)
  const escort=w.spawn(2,0,210)
  w.spawn(1,0,420).hp=0
  w.hit(w.boss,1e6,'#ffffff',{exact:true})
  assert.equal(w.mode,'won')
  assert.equal(w.kills,1)
  assert.deepEqual(w.sweep.targets.map(t=>t.actor),[escort])
  assert.equal(w.foes.length,0)
  assert.ok(waveSweep(w.hero,[escort],true).duration<w.sweep.duration)
})
