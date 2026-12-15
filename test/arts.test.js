import {test} from 'node:test'
import {rankAt} from '../src/schools.js'
import assert from 'node:assert/strict'
import {Realm,byId,combos} from '../src/realm.js'

const dt=1/60
function scene(id){
  const r=new Realm()
  r.foes=[];r.time=144;r.stage=4;r.wave=1;r.level=rankAt(4)
  const e=r.spawn(4,0,100)
  e.hp=e.maxhp=5000;e.timer=10;e.speed=0
  r.learn(byId[id].a)
  r.learn(byId[id].b)
  r.markTarget()
  assert.equal(r.primary.id,id)
  return {r,e}
}
function runTasks(r,seconds){
  r.time+=seconds
  r.stepArts({...r.hero},dt,false)
}
const triggers={
  lotus(r,e){
    e.cold=1
    r.zone('lotus',e);r.projectiles(dt)
    assert.equal(r.shots.filter(s=>s.back).length,8)
  },
  furnace(r,e){
    r.zone('vortex',e)
    r.zone('lotus',r.hero)
    assert.equal(r.zones[1].x,e.x)
    for(let i=0;i<112;i++)r.projectiles(dt)
    assert.ok(r.fx.some(f=>f.type==='wall'))
  },
  path(r,e){
    r.cast('dash',{x:1,y:0})
    r.hero.x=193
    runTasks(r,.91)
    assert.equal(r.paths.length,1)
    assert.equal(r.fx.filter(f=>f.style==='wave').length,2)
    assert.equal(r.fx.filter(f=>f.style==='qi').length,1)
  },
  shatter(r,e){
    e.cold=2
    r.spells(dt);r.projectiles(.2)
    assert.ok(r.crystal)
    r.swordHit({},e)
    assert.equal(r.crystal,null)
  },
  winter(r,e){
    r.wind=[{x:e.x,y:e.y,end:r.time+1.5}]
    for(let i=0;i<63;i++)r.windStep(r.hero,dt,false)
    assert.equal(e.frozen,.6)
    assert.equal(r.shots.length,2)
  },
  prison(r,e){
    r.zone('vortex',e)
    r.orbit(dt)
    assert.equal(r.zones[0].stock,1)
    assert.ok(r.fx.some(f=>f.style==='wave'))
  },
  chain(r,e){
    r.hero.x=210;r.plant()
    r.zone('vortex',{x:80,y:0})
    assert.ok(r.tasks.length)
    runTasks(r,.3)
    assert.ok(r.fx.filter(f=>f.type==='line').length>=4)
  },
  pincer(r,e){
    r.shadow(r.hero);r.hero.x=220
    r.shadowStep()
    assert.equal(r.shadows[0].pierced,true)
    assert.ok(r.tasks.length)
  },
  reflection(r,e){
    r.mirrorEnd=r.time+.2
    r.hurt(90,e)
    assert.ok(r.shadows[0].block)
    assert.equal(r.hero.hp,100)
  },
  guard(r,e){
    r.spells(dt)
    assert.equal(r.charged,true)
    r.orbit(dt)
    assert.ok(r.zones.some(z=>z.kind==='electric'))
  },
  hunt(r,e){
    r.wardAngle=6.28
    r.orbit(dt)
    runTasks(r,.63)
    assert.ok(r.fx.filter(f=>f.type==='line').length>=4)
  },
  chase(r,e){
    r.windDistance=359;r.windStep({x:-3,y:0},dt,false)
    assert.ok(e.x>100)
  },
  cross(r,e){
    r.hero.x=200;r.plant()
    Object.assign(r.hero,{x:100,y:2})
    r.flagStep({x:100,y:-2},false)
    assert.equal(r.fx.filter(f=>f.style==='wave').length,3)
  },
  barrier(r,e){
    r.hero.x=200;r.plant()
    r.mirrorEnd=r.time+.2
    assert.ok(r.intercept({x:80,y:5,source:e},{x:80,y:-5}))
    assert.equal(r.stats.blocks,1)
    assert.ok(r.fx.filter(f=>f.type==='line').length>=4)
  },
  punish(r,e){
    r.mirrorStep(true,dt);r.mirrorStep(false,.21)
    r.hurt(5,e)
    assert.equal(r.tasks.length,6) // three bolts plus three falling swords at 剑心
    runTasks(r,.32)
    assert.equal(r.fx.filter(f=>f.type==='rain').length,2)
    assert.ok(e.seal>r.time)
    r.recall({x:170,y:0})
    assert.equal(e.seal,0)
  }
}
for(const {id,name} of combos)test(name+' triggers through combat, with one mastery and no recursive bonus',()=>{
  const {r,e}=scene(id)
  triggers[id](r,e)
  assert.equal(r.stats.links,1)
  assert.ok(r.linkReady[id]>r.time)
  assert.ok(e.hp<5000)
})

test('a late lotus still has time to charge all three furnace stacks',()=>{
  const {r,e}=scene('furnace')
  r.zone('vortex',e)
  for(let i=0;i<150;i++)r.projectiles(dt)
  r.zone('lotus',e)
  for(let i=0;i<110;i++)r.projectiles(dt)
  assert.equal(r.stats.links,1)
  assert.ok(r.fx.some(f=>f.type==='wall'))
})

test('two masteries can trigger independently only with the dual gift',()=>{
  const {r,e}=scene('path')
  r.learn(7)
  assert.equal(r.link('path',e),true)
  r.setMain('pincer')
  assert.equal(r.link('pincer',e),false)
  r.time+=4.1;r.fate='both'
  assert.equal(r.link('path',e),true)
  assert.equal(r.link('pincer',e),true)
})
test('mirror requires fresh movement, interrupts on movement and cannot steal invincible hits',()=>{
  const {r,e}=scene('punish')
  r.mirrorStep(false,1)
  assert.equal(r.mirrorEnd,0)
  r.mirrorStep(true,dt);r.mirrorStep(false,.21)
  r.hero.invincible=.1;r.hurt(15,e)
  assert.equal(r.stats.blocks,0)
  assert.ok(r.mirrorEnd>r.time)
  r.mirrorStep(true,dt)
  assert.equal(r.mirrorEnd,0)
  r.hero.invincible=0;r.hurt(9,e)
  assert.equal(r.hero.hp,91)
})
