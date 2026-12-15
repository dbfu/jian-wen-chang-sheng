import {test} from 'node:test'
import {rankAt} from '../src/schools.js'
import assert from 'node:assert/strict'
import {Realm,WAVE,RADIUS} from '../src/realm.js'
import {castEnemy,moveEnemy,terrain,confineUnit} from '../src/encounters.js'
import {regions,regionById,inDanger} from '../src/regions.js'

function trial(id){
  const world=new Realm(undefined,id)
  world.foes=[]
  world.spawn(5,0,300)
  return world
}

test('the original altar is the default and each area has its own roster and ending',()=>{
  assert.equal(new Realm().region.id,'altar')
  assert.equal(regionById('unknown').id,'altar')
  const skins=new Set()
  for(const region of regions){
    const world=new Realm(undefined,region.id)
    assert.equal(world.level,1)
    assert.equal(world.xp,0)
    assert.equal(world.region,region)
    for(let i=1;i<=4;i++){
      world.spawn(i)
      skins.add(world.foes.at(-1).skin)
    }
    world.level=rankAt(8)
    world.time=WAVE*9-.01
    world.tick(1/60)
    for(let f=0;world.gathering&&f<30;f++)world.tick(1/60)
    assert.ok(world.phase.endsWith(region.phases[3]))
    assert.ok(world.boss.maxhp>region.foes[4][0])
    skins.add(world.boss.skin)
    world.hit(world.boss,100000,'#ffc85d')
    assert.equal(world.mode,'won')
  }
  assert.equal(regions.length,10)
  assert.equal(skins.size,regions.length*5)
})

test('octagonal arena permits its corners and constrains diagonal movement',()=>{
  const corner={x:RADIUS,y:RADIUS*.4}
  const outside={x:RADIUS,y:RADIUS}
  const world=new Realm(undefined,'ember')
  confineUnit(world,corner,RADIUS)
  assert.equal(corner.x,RADIUS)
  confineUnit(world,outside,RADIUS)
  assert.ok(Math.abs(outside.x+outside.y-RADIUS*Math.SQRT2)<1e-6)
  confineUnit(new Realm(),corner,RADIUS)
  assert.ok(corner.x<RADIUS)
})

test('frost lines lock in place, slow on hit and respect dash immunity',()=>{
  const world=new Realm(undefined,'frost')
  world.level=2
  world.time=15.99
  world.tick(1/60)
  const mark=world.marks[0]
  assert.equal(mark.kind,'fissure')
  const {a,r}=mark
  const side=d=>({x:-Math.sin(a)*d,y:Math.cos(a)*d})
  assert.ok(inDanger(mark,side(r-1)))
  assert.ok(!inDanger(mark,side(r+1)))
  assert.ok(!inDanger(mark,{x:Math.cos(a)*(mark.length+1),y:Math.sin(a)*(mark.length+1)}))
  Object.assign(world.hero,side(120))
  world.projectiles(mark.duration)
  assert.equal(world.hero.hp,100)
  terrain(world)
  world.projectiles(1.2)
  assert.equal(world.hero.hp,85)
  assert.ok(world.hero.chill>0)
  const dash=new Realm(undefined,'frost')
  terrain(dash)
  dash.marks[0].delay=.01
  dash.cast('dash',{x:1,y:0})
  dash.tick(1/60)
  assert.equal(dash.hero.chill,0)
  assert.equal(dash.hero.hp,100)
})

test('a flare precedes a ring with safe areas both inside and outside',()=>{
  const world=new Realm(undefined,'ember')
  terrain(world)
  const [flare,ring]=world.marks
  assert.ok(flare.delay<ring.delay)
  assert.ok(!inDanger(ring,world.hero))
  assert.ok(inDanger(ring,{x:ring.r,y:0}))
  assert.ok(!inDanger(ring,{x:ring.r+ring.width+1,y:0}))
  world.hero.x=ring.r
  world.projectiles(1.1)
  assert.equal(world.hero.hp,100)
  world.projectiles(.8)
  assert.equal(world.hero.hp,84)
})

test('fox alternates aimed volleys and intersecting fissures, adding attacks at low health',()=>{
  const world=trial('frost'),fox=world.boss
  for(const [n,lines] of [[9,2],[13,3]]){
    world.shots=[];world.marks=[]
    castEnemy(world,fox,Math.PI,300)
    assert.equal(world.shots.length,n)
    assert.ok(world.shots.every(s=>s.element==='ice'))
    assert.equal(world.shots[(n-1)/2].a,Math.PI)
    castEnemy(world,fox,Math.PI,300)
    assert.equal(world.marks.length,lines)
    assert.ok(Math.abs(world.marks[1].a-world.marks[0].a-Math.PI/2)<1e-6)
    fox.hp=fox.maxhp*.4
  }
})

test('phoenix telegraphs a fixed path, then dives and follows up with rings and feathers',()=>{
  const world=trial('ember'),bird=world.boss
  castEnemy(world,bird,Math.PI,300)
  const mark=world.marks[0]
  assert.equal(mark.kind,'swoop')
  assert.ok(inDanger(mark,world.hero))
  world.hero.y=120
  moveEnemy(world,bird,1/60,0,300,100)
  assert.equal(bird.x,300)
  world.projectiles(mark.duration+.01)
  assert.equal(world.hero.hp,100)
  assert.equal(bird.charge.a,Math.PI)
  bird.cold=1
  while(bird.charge)moveEnemy(world,bird,1/60,0,300,100)
  assert.ok(Math.abs(bird.x-(mark.x-mark.length))<1e-6)
  bird.hp=bird.maxhp*.45
  castEnemy(world,bird,Math.PI,300)
  assert.deepEqual(world.marks.map(m=>m.r),[128,274,420])
  assert.equal(world.shots.filter(s=>s.element==='feather').length,8)
})

test('new ranged and melee foes use their regional abilities',()=>{
  const frost=trial('frost'),ember=trial('ember')
  for(const world of [frost,ember]){
    world.foes=[]
    for(let i=1;i<=4;i++){
      world.spawn(i,0,180)
      castEnemy(world,world.foes.at(-1),Math.PI,180)
    }
  }
  assert.ok(frost.foes[0].charge)
  assert.ok(ember.foes[2].charge)
  assert.deepEqual(frost.shots.map(s=>s.element),['ice','ice','ice'])
  assert.deepEqual(ember.shots.map(s=>s.element),['fire'])
  assert.deepEqual(frost.marks.map(s=>s.kind),['fissure'])
  assert.deepEqual(ember.marks.map(s=>s.kind),['flare','ring'])
})
