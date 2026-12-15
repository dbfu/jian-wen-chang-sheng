import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Realm,WIND_LIFE,WIND_RADIUS} from '../src/realm.js'
import {windStrokes} from '../src/wind-art.js'

function setup(rank=1){
  const w=new Realm()
  w.foes=[];w.fx=[]
  for(let i=0;i<rank;i++)w.learn(8)
  return w
}

function move(w,x,dt=1/60,dash=false){
  const prev={x:w.hero.x,y:w.hero.y}
  w.time+=dt;w.hero.x=x
  w.advanceEffects(dt)
  w.windStep(prev,dt,dash)
}

test('one short step cuts at the trail boundary, then expires even when stationary',()=>{
  const w=setup(),e=w.spawn(4,0,10)
  e.y=e.r+WIND_RADIUS+1
  move(w,10)
  assert.equal(e.hp,e.maxhp)
  const start=w.time
  assert.equal(w.wind.length,1)
  e.y-=2
  move(w,10)
  const hp=e.hp
  assert.ok(hp<e.maxhp)
  assert.ok(w.fx.some(f=>f.type==='windCut'&&!f.frost))
  move(w,10,.32)
  assert.equal(e.hp,hp)
  move(w,10,.02)
  assert.ok(e.hp<hp)
  const last=e.hp
  move(w,10,start+WIND_LIFE-w.time+.001)
  assert.equal(w.wind.length,0)
  assert.equal(e.hp,last)
})

test('a dash breaks both the trail and the reverse sweep without striking the gap',()=>{
  const w=setup(3),e=w.spawn(4,0,180)
  for(let x=15;x<=75;x+=15)move(w,x)
  move(w,285,.15,true)
  for(let x=300;x<=390;x+=15)move(w,x)
  assert.equal(e.hp,e.maxhp)
  assert.equal(w.windDistance,180)
  const sweep=w.fx.find(f=>f.type==='reverseWind')
  for(const runs of [windStrokes(w.wind),windStrokes(sweep.nodes,false)]){
    assert.equal(runs.length,2)
    assert.equal(runs[0].at(-1).x,75)
    assert.equal(runs[1][0].x,300)
  }
  move(w,390,.41)
  assert.ok(!w.fx.includes(sweep))
})

test('a sharp turn starts a fresh stroke but the return slash follows the full bend',()=>{
  const w=setup(3)
  for(let x=15;x<=105;x+=15)move(w,x,.09)
  for(let x=90;x>=30;x-=15)move(w,x,.09)
  assert.ok(w.speedEnd>w.time)
  const runs=windStrokes(w.wind)
  assert.equal(runs.length,2)
  assert.equal(runs[0].at(-1),runs[1][0])
  const [sweep]=w.fx.filter(f=>f.type==='reverseWind')
  assert.equal(windStrokes(sweep.nodes,false).length,1)
  const samples=sweep.nodes.map(p=>p.x)
  move(w,15)
  assert.deepEqual(sweep.nodes.map(p=>p.x),samples)
})

test('winter changes both hit and return effects without adding extra ticks',()=>{
  const w=setup(3)
  w.learn(3)
  const e=w.spawn(4,0,180)
  for(let x=15;x<=180;x+=15)move(w,x)
  const cuts=w.fx.filter(f=>f.type==='windCut')
  assert.equal(cuts.length,2)
  assert.ok(cuts.every(f=>f.frost))
  assert.ok(w.fx.some(f=>f.type==='reverseWind'&&f.frost))
  assert.ok(e.cold>0)
})
