import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Realm} from '../src/realm.js'
import {startRun,newBook} from '../src/campaign.js'
import {regions} from '../src/regions.js'
import {advanceCountdown,beginCountdown} from '../src/countdown.js'

function scene(index,leg,events=[]){
  const run={...startRun(newBook(),0,'swords'),index,leg}
  return new Realm(id=>events.push(id),regions[index].id,undefined,run)
}

test('one second of countdown freezes combat, then controls unlock on the start cue',()=>{
  const events=[],w=scene(0,0,events),dt=1/60
  const enemy=w.foes[0],x=enemy.x
  beginCountdown(w)
  assert.equal(w.countdown.label,'第一波')
  assert.equal(w.countdown.title,'云海初劫')
  for(let i=0;i<60;i++){
    assert.equal(w.mode,'countdown')
    w.cast('dash')
    w.cast('ult')
    w.tick(dt,{x:1,y:0})
    advanceCountdown(w,dt)
  }
  assert.deepEqual(events,['countdown','start'])
  assert.equal(w.mode,'play')
  assert.equal(w.countdown.title,'云海初劫')
  assert.equal(w.time,0)
  assert.equal(w.hero.x,0)
  assert.equal(w.hero.dash,0)
  assert.equal(w.ultTime,0)
  assert.equal(enemy.x,x)
  assert.equal(w.shots.length,0)
  w.cast('ult')
  w.tick(dt)
  assert.ok(w.ultTime>0)
  assert.equal(w.time,dt)
  advanceCountdown(w,.1)
  assert.equal(w.countdown.title,'云海初劫')
  advanceCountdown(w,.12)
  assert.equal(w.countdown,null)
  assert.deepEqual(events.filter(id=>id==='start'),['start'])
})

test('each new wave and the boss get their own countdown without advancing the boss attack',()=>{
  for(const [leg,label] of ['第一波','第二波','第三波','首领战'].entries()){
    const w=scene(5,leg)
    beginCountdown(w)
    assert.equal(w.countdown.label,label)
    assert.equal(w.countdown.title,leg===3?w.region.boss:w.region.phases[leg])
    const timer=w.boss?.timer
    for(let i=0;i<10;i++){
      w.tick(.1)
      advanceCountdown(w,.1)
    }
    assert.equal(w.boss?.timer,timer)
    assert.equal(w.time,0)
    assert.equal(w.mode,'play')
  }
})

test('replaying a wave keeps the replay marker separate from the brush title',()=>{
  const w=scene(0,0)
  w.run.replay=true
  beginCountdown(w)
  assert.equal(w.countdown.label,'重游 · 第一波')
  assert.equal(w.countdown.title,'云海初劫')
})

test('the trial has three groups within one encounter',()=>{
  const trial=scene(8,0)
  assert.equal(trial.phaseIndex,0)
  for(let i=0;i<9;i++){
    trial.trial.index=i
    assert.equal(trial.phaseIndex,Math.floor(i/3))
  }
})

test('the sword immortal counts down once and both form changes keep movement and combat running',()=>{
  const events=[],gate=scene(9,0,events),dt=1/60
  beginCountdown(gate)
  assert.equal(gate.countdown.label,'第一式')
  assert.equal(gate.countdown.title,'游龙式')
  advanceCountdown(gate,1)
  assert.equal(gate.mode,'play')
  advanceCountdown(gate,.6)
  for(const [i,hp] of [1,.6,.25].entries()){
    gate.boss.hp=hp*gate.boss.maxhp
    gate.tick(dt,{x:1,y:0})
    assert.equal(gate.phaseIndex,i)
    if(i)beginCountdown(gate)
    assert.equal(gate.mode,'play')
    assert.equal(gate.countdown,null)
    const timer=gate.boss.timer,time=gate.time,x=gate.hero.x
    gate.tick(dt,{x:1,y:0})
    assert.ok(gate.hero.x>x)
    assert.ok(gate.boss.timer<timer)
    assert.equal(gate.time,time+dt)
  }
  assert.equal(events.filter(id=>id==='phase').length,2)
  assert.equal(events.filter(id=>id==='countdown').length,1)
  assert.equal(events.filter(id=>id==='start').length,1)
})

test('the storm counts down at entry and before the guardian, never between combos',()=>{
  const events=[],w=scene(8,0,events)
  w.hero.invincible=40
  beginCountdown(w)
  assert.equal(w.countdown.label,'渡劫')
  assert.equal(w.countdown.title,'九重天劫')
  assert.equal(w.mode,'countdown')
  w.tick(1,{x:1,y:0})
  assert.equal(w.time,0)
  assert.equal(w.trial.index,-1)
  assert.ok(!w.threat)
  advanceCountdown(w,1)
  assert.deepEqual(events,['countdown','start'])
  for(let i=0;i<2160;i++){
    const phase=w.phaseIndex
    assert.equal(w.mode,'play')
    if(w.countdown)advanceCountdown(w,1/60)
    w.tick(1/60,{x:Math.cos(i/60),y:Math.sin(i/60)})
    if(phase!==w.phaseIndex)beginCountdown(w)
    assert.notEqual(w.mode,'countdown')
  }
  assert.equal(w.mode,'waypoint')
  assert.equal(w.trial.hits.length,9)
  assert.equal(events.filter(id=>id==='countdown').length,1)
  const boss=scene(8,1,events)
  beginCountdown(boss)
  assert.equal(boss.mode,'countdown')
  assert.equal(boss.countdown.label,'首领战')
  assert.equal(boss.countdown.title,'九霄雷麟')
  assert.equal(events.filter(id=>id==='countdown').length,2)
  advanceCountdown(boss,1)
  assert.equal(boss.mode,'play')
})
