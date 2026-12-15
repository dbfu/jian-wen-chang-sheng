import {test} from 'node:test'
import assert from 'node:assert/strict'
import {motionFor} from '../src/motion.js'
import {guardianFrame,advanceGuardianPose} from '../src/guardian-frames.js'
import {Realm} from '../src/realm.js'
import {enterStage} from '../src/journey.js'
import {regions,waves} from '../src/regions.js'
import {newBook,claim,nextReward,startRun} from '../src/campaign.js'

function actor(skin=50){
  const unit={x:0,y:0,seed:0,timer:4,skin,salvo:0}
  unit.motion=motionFor(unit,-1)
  return unit
}

test('gate portraits loop all twelve idle drawings, flying reverses through the same eight in-betweens',()=>{
  const e=actor()
  const frames=(n,fn)=>Array.from({length:n},(_,i)=>fn(i))
  assert.deepEqual(frames(25,i=>guardianFrame(e,(i+.1)/10)),frames(25,i=>i%12))
  function transition(speed){
    e.motion.speed=speed
    return frames(18,i=>{
      advanceGuardianPose(e,i/60,1/60)
      return guardianFrame(e,i/60)
    })
  }
  const steps=seq=>[...new Set(seq.filter(n=>n>=12&&n<20))]
  assert.deepEqual(steps(transition(1)),frames(8,i=>i+12))
  assert.deepEqual(frames(12,i=>guardianFrame(e,(i+.1)/15)),frames(12,i=>i+20))
  assert.deepEqual(steps(transition(0)),frames(8,i=>19-i))
})

test('rapid hits do not restart the reaction or interrupt a cast',()=>{
  const e=actor(),m=e.motion
  for(let i=0;i<8;i++){
    m.hitAt=1+i*.04
    advanceGuardianPose(e,m.hitAt,.04)
    assert.equal(guardianFrame(e,m.hitAt),52+i)
  }
  assert.equal(m.recoilAt,1)
  m.hitAt=m.castAt=m.releaseAt=2
  advanceGuardianPose(e,2,1/60)
  assert.equal(m.recoilAt,1)
  assert.equal(guardianFrame(e,2),45)
  assert.equal(guardianFrame(e,2.35),51)
  assert.ok(guardianFrame(e,2.37)<12)
})

test('all three gate forms time the descending stroke to the volley or first warning',()=>{
  const b=newBook({cleared:regions.slice(0,9).map(r=>r.id)})
  let reward
  while((reward=nextReward(b.build,9)))assert.ok(claim(b.build,9,reward.options[0][0]))
  const w=new Realm(()=>{},'gate',undefined,{...startRun(b,9,'swords'),fortune:0})
  const e=w.boss,m=e.motion
  w.hero.invincible=100
  for(const [form,hp,delay] of [[0,1,0],[1,.6,1.27],[2,.26,1]]){
    e.hp=e.maxhp*hp
    w.tick(1/60)
    assert.equal(w.form,form)
    const opening=guardianFrame(e,w.time)
    assert.ok(opening<32||opening>=52)
    e.timer=.86
    const frames=new Set()
    for(let i=0;i<55;i++){
      w.tick(1/60)
      frames.add(guardianFrame(e,w.time))
      if(e.salvo)break
    }
    assert.equal(e.salvo,1)
    assert.ok(Math.abs(m.releaseAt-m.castAt-delay)<1e-6)
    if(delay)assert.ok(w.marks.some(mark=>mark.duration===delay))
    else assert.ok(w.shots.some(s=>s.kind==='orb'))
    assert.equal(guardianFrame(e,m.releaseAt),45)
    for(let i=0;i<Math.ceil((delay+.36)*60);i++){
      w.tick(1/60)
      frames.add(guardianFrame(e,w.time))
    }
    for(let i=32;i<52;i++)assert.ok(frames.has(i),'form '+form+', missing frame '+i)
  }
})

test('beast portraits, idle and moving loops use all eight poses without advancing on redraw',()=>{
  for(const skin of [20,25,35,45]){
    const cycles=[]
    for(const speed of [undefined,0,1]){
      const e=actor(skin),frames=[]
      for(let i=0;i<120;i++){
        if(speed!==undefined){
          e.motion.speed=speed
          advanceGuardianPose(e,i/60,1/60)
        }
        const saved=structuredClone(e)
        const frame=guardianFrame(e,i/60)
        if(frame!==frames.at(-1))frames.push(frame)
        assert.deepEqual(e,saved)
      }
      assert.deepEqual(frames.slice(0,9),[0,1,2,3,4,5,6,7,0])
      cycles.push(frames.length)
    }
    assert.ok(cycles[2]>cycles[1])
  }
})

test('both attacks of each beast play all twelve casting poses, striking on the first live attack',()=>{
  for(const [index,fortune,delays] of [[3,0,[1,1.5]],[4,0,[1.5,0]],[4,1,[1,0]],[6,0,[1.32,1.4]],[8,0,[1.2,0]]]){
    const b=newBook({cleared:regions.slice(0,index).map(r=>r.id)})
    let reward
    while((reward=nextReward(b.build,index)))assert.ok(claim(b.build,index,reward.options[0][0]))
    const r={...startRun(b,index,'swords'),leg:waves[index],fortune}
    const w=new Realm(()=>{},regions[index].id,undefined,r)
    const e=w.boss,m=e.motion
    w.hero.invincible=100
    for(const [turn,delay] of delays.entries()){
      // Let the first opener's follow-ups finish before testing the next pose.
      for(let i=0;i<600&&e.combo;i++)w.tick(1/60)
      assert.ok(!e.combo)
      e.timer=.86
      const frames=new Set()
      for(let i=0;i<55&&e.salvo===turn;i++){
        w.tick(1/60)
        frames.add(guardianFrame(e,w.time))
      }
      assert.equal(e.salvo,turn+1)
      assert.ok(Math.abs(m.releaseAt-m.castAt-delay)<1e-6,regions[index].id+' turn '+turn)
      assert.equal(guardianFrame(e,m.castAt-.01),delay?11:14)
      assert.equal(guardianFrame(e,m.releaseAt),15)
      for(let i=0;i<Math.ceil((delay+.36)*60);i++){
        w.tick(1/60)
        frames.add(guardianFrame(e,w.time))
      }
      for(let i=8;i<20;i++)assert.ok(frames.has(i),regions[index].id+' missing frame '+i)
    }
  }
})

test('a stunned tiger stops mid-pounce and a hit cannot restart the attack',()=>{
  const e=actor(20)
  Object.assign(e.motion,{castAt:1,releaseAt:2,hitAt:2.03})
  assert.equal(guardianFrame(e,2.03),15)
  e.stun=1.6
  assert.equal(guardianFrame(e,2.05),11)
  advanceGuardianPose(e,2.2,1/60)
  assert.equal(guardianFrame(e,2.2),11)
  e.stun=0
  assert.ok(guardianFrame(e,3.66)<8)
})

test('the heart trial keeps its elite stats and uses the butterfly even on the defeat frame',()=>{
  const w=new Realm()
  w.time=180
  enterStage(w,5)
  const e=w.demon
  assert.equal(e.type,4)
  assert.equal(e.skin,regions.find(r=>r.id==='mirror').art+5)
  assert.equal(e.maxhp,3600)
  w.hit(e,4000,'#fff',{exact:true})
  assert.equal(w.demon,null)
  assert.equal(w.fx.find(f=>f.type==='death').actor.skin,e.skin)
})
