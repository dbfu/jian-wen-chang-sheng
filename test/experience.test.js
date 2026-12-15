import test from 'node:test'
import assert from 'node:assert/strict'
import {Realm,WAVE} from '../src/realm.js'
import {newBook,startRun,nextLeg,restoreBook,claim,nextReward} from '../src/campaign.js'
import {loadSlots,saveSlot,slotKey} from '../src/profiles.js'
import {regions,waves} from '../src/regions.js'
import {schools,currentRealm,realmName,rankAt,stageAt} from '../src/schools.js'
import {difficulties} from '../src/difficulty.js'
import {killXp} from '../src/tides.js'

const dt=1/60
function runAt(index,mode='easy'){
  const book=newBook({cleared:regions.slice(0,index).map(r=>r.id)},mode)
  for(let reward;(reward=nextReward(book.build,index));)claim(book.build,index,reward.options[0][0])
  const run=startRun(book,index,'swords')
  return {book,run}
}
function scene(run){
  const w=new Realm(undefined,regions[run.index].id,undefined,run)
  w.cooldown.fill(100)
  w.spawnTimer=w.packTimer=Infinity
  return w
}

test('a kill only prices a gem. Contact grants the exact amount once, even before the old time gate',()=>{
  const w=scene(runAt(0).run)
  w.foes=[]
  const mob=w.spawn(1,0,400)
  w.xp=w.xpNeeded-1
  w.hit(mob,1000,'#fff')
  w.hit(mob,1000,'#fff')
  const [gem]=w.gems
  assert.equal(w.kills,1)
  assert.equal(w.gems.length,1)
  assert.ok(gem.amount>1)
  for(let i=0;i<24;i++)w.tick(dt)
  assert.ok(gem.x>26&&gem.x<400)
  assert.deepEqual([w.level,w.xp,w.gained],[1,99,0])
  for(let i=0;i<60&&w.gems.length;i++)w.tick(dt)
  assert.equal(w.gems.length,0)
  assert.ok(Math.hypot(gem.x,gem.y)<=26)
  assert.deepEqual([w.mode,w.level,w.gained],['choose',2,gem.amount])
  assert.ok(Math.abs(w.xp-(gem.amount-1))<1e-8)
  w.choose(w.options[0])
  w.time=25
  w.tick(dt)
  assert.equal(w.level,2)
  assert.equal(w.gained,gem.amount)
  assert.ok(Math.abs(w.xp-(gem.amount-1))<1e-8)
})

test('a last-frame pickup and its choice survive the checkpoint, without extra wave time',()=>{
  const {book,run}=runAt(1)
  const w=scene(run)
  w.foes=[]
  w.time=WAVE-dt
  w.xp=w.xpNeeded-.5
  w.hit(w.spawn(1,0,480),1e4,'#fff')
  const amount=w.gems[0].amount
  w.tick(dt)
  assert.equal(w.gathering,true)
  assert.equal(w.gained,0)
  for(let i=0;i<20&&w.mode==='play';i++)w.tick(dt)
  assert.equal(w.mode,'choose')
  assert.equal(w.level,6)
  assert.equal(w.time,WAVE)
  w.choose(w.options[0])
  w.tick(dt)
  assert.equal(w.mode,'waypoint')
  book.checkpoint=nextLeg(w)
  const saved=restoreBook(JSON.parse(JSON.stringify(book)),{}).checkpoint
  const next=scene(saved)
  assert.equal(saved.seconds,WAVE)
  assert.equal(next.level,6)
  assert.equal(next.gained,0)
  assert.deepEqual(next.cards,w.cards)
  assert.ok(Math.abs(next.xp-(amount-.5))<1e-8)
  next.tick(dt)
  assert.equal(next.mode,'play')
  assert.equal(next.xp,w.xp)
})

test('the last phase is distinct from the next major unlock for every school and chapter',()=>{
  for(const school of schools)for(let stage=0;stage<8;stage++){
    const level=rankAt(stage)
    for(const [step,phase] of ['初期','中期','后期','圆满'].entries()){
      assert.equal(stageAt(level+step),stage)
      assert.equal(realmName(level+step,school.id),school.ranks[stage]+' · '+phase)
    }
    assert.equal(stageAt(level+4),stage+1)
  }
  const w=scene(runAt(0).run)
  w.foes=[]
  w.gems=[{x:0,y:0,amount:440,age:1}]
  for(const level of [2,3]){
    w.tick(dt)
    assert.equal(w.level,level)
    assert.equal(w.mode,'choose')
    w.choose(w.options[0])
  }
  w.tick(dt)
  assert.equal(currentRealm(w),'养剑 · 圆满')
  assert.equal(w.link(w.main,w.hero),false)
  w.gain(500)
  assert.deepEqual([w.level,w.xp,w.xpNeeded,w.cards.length],[4,0,0,2])
})

test('wave size sets the gem budget and crowding increases the value of a kill without changing spawns',()=>{
  for(const {id,tier} of difficulties)for(let i=0;i<8;i++){
    const {run}=runAt(i,id)
    for(let leg=0;leg<waves[i];leg++){
      const w=scene({...run,leg})
      const plan=w.tide
      assert.equal(w.foes.length,4*(5+tier))
      assert.equal(plan.cap,36+8*leg+2*tier)
      assert.equal(plan.group,3+Number(i>=3)+Math.floor((leg+tier)/2))
      assert.equal(plan.pack,5+2*leg)
      assert.equal(plan.period,5.5-.45*tier)
      assert.equal(plan.interval,[.92,.88,.8,.71,.71,.68,.62,.53][i])
      w.foes=[]
      const base=killXp(w,1)
      assert.ok(Number.isFinite(base)&&base>0)
      assert.equal(killXp(w,2),2*base)
      assert.equal(killXp(w,4),6*base)
      while(w.foes.length<plan.cap)w.spawn(3)
      const crowded=killXp(w,1)
      assert.ok(crowded>base)
      w.time=WAVE/2
      assert.ok(killXp(w,1)>crowded)
      assert.equal(w.xp,0)
      assert.equal(w.foes.length,plan.cap)
    }
  }
})

test('three-phase saves migrate checkpoints and history once without changing learned skills',()=>{
  const {book,run}=runAt(5)
  book.version=1
  book.checkpoint={...run,leg:1,level:17}
  delete book.checkpoint.xp
  const value={book,records:{recent:[{level:16},{level:24},{level:25}]}}
  const map=new Map([[slotKey('easy'),JSON.stringify(value)]])
  const storage={getItem:k=>map.get(k),setItem:(k,v)=>map.set(k,v)}
  const slot=loadSlots(storage).easy
  const {checkpoint}=slot.book
  assert.equal(checkpoint.level,22)
  assert.equal(checkpoint.xp,0)
  assert.deepEqual(checkpoint.build,run.build)
  assert.deepEqual(slot.records.recent.map(r=>r.level),[21,31,33])
  assert.ok(saveSlot(storage,slot))
  assert.deepEqual(loadSlots(storage).easy,slot)
  book.checkpoint.leg=waves[5]
  book.checkpoint.level=18
  assert.equal(restoreBook(book,{}).checkpoint.level,24)
})
