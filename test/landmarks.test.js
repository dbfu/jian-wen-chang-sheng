import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Realm} from '../src/realm.js'
import {newBook,startRun} from '../src/campaign.js'
import {chapterField} from '../src/chapters.js'
import {resolveDanger} from '../src/encounters.js'
import {regions,waves,windCover} from '../src/regions.js'

function battle(index){
  const run=startRun(newBook(),0,'swords')
  return new Realm(undefined,regions[index].id,undefined,{...run,index,leg:waves[index],fortune:0})
}

test('a reinforced sword stele can still grant cover after the first impact, never after the second',()=>{
  const w=battle(3),p=w.stones[0]
  const strike=()=>{
    Object.assign(w.boss,{x:p.x,y:p.y,charge:{}})
    chapterField(w,1/60)
    return w.fx.at(-1)
  }
  const wave=offset=>{
    w.hero.x=p.x+offset;w.hero.y=p.y;w.hero.invincible=0
    const hp=w.hero.hp
    resolveDanger(w,{kind:'fissure',x:p.x,y:p.y,a:0,length:1750,r:103,cover:true,damage:12})
    return hp-w.hero.hp
  }
  assert.equal(strike().broken,false)
  assert.equal(wave(104),0)
  assert.ok(wave(106)>0)
  assert.equal(strike().broken,true)
  assert.ok(wave(0)>0)
  w.advanceEffects(.7)
  assert.ok(!w.fx.some(f=>f.type==='stoneImpact'))
})

test('cliff cover starts east of the pillar and follows the wind across a direction change',()=>{
  const w=battle(5),p=w.stones[0],start=windCover(p,w.flowAngle)
  assert.deepEqual(start,{x:p.x+78,y:p.y})
  Object.assign(w.hero,start)
  chapterField(w,0)
  assert.ok(w.sheltered)
  w.time=6.1
  chapterField(w,0)
  assert.ok(!w.sheltered)
  const center=windCover(p,w.flowAngle)
  Object.assign(w.hero,{x:center.x+99,y:center.y})
  chapterField(w,0)
  assert.ok(w.sheltered)
  w.hero.x+=2
  chapterField(w,0)
  assert.ok(!w.sheltered)
})

test('leaving the gate resets the meter, holding for one second plays one seal at the chosen gate',()=>{
  const w=battle(6),p=w.gates[1]
  w.fx=[]
  w.hero.x=p.x+71
  chapterField(w,.6)
  assert.equal(p.hold,.6)
  w.hero.x=p.x+72
  chapterField(w,.3)
  assert.equal(p.hold,0)
  w.hero.x=p.x
  chapterField(w,.75)
  assert.equal(w.seal,0)
  chapterField(w,.25)
  chapterField(w,.25)
  assert.equal(w.seal,2)
  assert.deepEqual(w.fx.map(f=>[f.type,f.x,f.y]),[['seal',p.x,p.y]])
})
