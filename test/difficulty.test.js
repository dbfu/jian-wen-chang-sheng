import {test} from 'node:test'
import assert from 'node:assert/strict'
import {newBook,restoreBook,startRun,nextLeg,clearMap,saveKey} from '../src/campaign.js'
import {loadSlots,saveSlot,refreshSlot,recordOutcome,highestStamp,restartSlot} from '../src/profiles.js'
import {difficulties,tacticFor} from '../src/difficulty.js'
import {regions,waves,bossHealth,inDanger,windCover,bossHint} from '../src/regions.js'
import {practiceReplay} from '../src/practice.js'
import {Realm} from '../src/realm.js'
import {schools,rankAt} from '../src/schools.js'
import {castEnemy,resolveDanger,terrain} from '../src/encounters.js'
import {advanceJourney,castDemon} from '../src/journey.js'
import {chapterField} from '../src/chapters.js'
import {smashAge} from '../src/motion.js'
import {guardianFrame} from '../src/guardian-frames.js'
import {dangerGround,dangerEdge,warningProgress} from '../src/danger-art.js'
import {enemyCast} from '../src/enemy-art.js'

const warningScale=[1,.8,.65,.5],cooldownScale=[1,.92,.84,.76]
const bossWindup=[1,.7,.55,.5]
const extremeWindup=bossWindup[3]

function storage(){
  const values=new Map()
  return {getItem:k=>values.get(k)??null,setItem:(k,v)=>values.set(k,v)}
}
function world(i,mode='extreme',school='swords',leg=waves[i]){
  const r=startRun(newBook({},mode),0,school)
  return new Realm(undefined,regions[i].id,undefined,{...r,index:i,leg,level:rankAt(i)})
}
function cast(w,turn=0,health=.4){
  const e=w.boss
  e.salvo=turn;e.hp=e.maxhp*health
  castEnemy(w,e,0,260)
}
// Advance only scheduled callbacks, without rerolling combat movement or card choices.
function until(w,time){
  while(w.tasks.some(q=>q.at<=time+1e-7)){
    w.tasks.sort((a,b)=>a.at-b.at)
    const {at,run}=w.tasks.shift()
    w.time=at;run()
  }
  w.time=time
}

test('legacy data becomes the easy slot, preserving the original and all checkpoint fields',()=>{
  const store=storage(),legacy=newBook()
  legacy.checkpoint={...startRun(legacy,0,'body'),leg:1,level:3,rerolls:1,hp:71,seconds:36}
  delete legacy.difficulty
  delete legacy.checkpoint.difficulty
  store.setItem(saveKey,JSON.stringify(legacy))
  store.setItem('wdqm-records',JSON.stringify({runs:16,wins:11,best:40,recent:[{school:'swords',region:'gate',won:true}]}))
  const slots=loadSlots(store)
  assert.deepEqual(slots.easy.book.checkpoint,{...legacy.checkpoint,difficulty:'easy'})
  assert.equal(slots.easy.records.best,40)
  assert.equal(highestStamp(slots,'swords'),'简单')
  assert.ok(saveSlot(store,slots.easy))
  assert.deepEqual(JSON.parse(store.getItem(saveKey)),legacy)
  for(const id of ['medium','hard','extreme']){
    const s=slots[id]
    assert.equal(s.book.checkpoint,null)
    assert.equal(s.records.runs,0)
    s.book.checkpoint=startRun(s.book,0,'frost')
    assert.ok(saveSlot(store,s))
    const copy=loadSlots(store)[id]
    assert.equal(copy.book.checkpoint.difficulty,id)
    assert.equal(nextLeg(new Realm(undefined,'altar',undefined,copy.book.checkpoint)).difficulty,id)
  }
  assert.equal(loadSlots(store).easy.book.school,'body')
})

test('stamps survive a fresh journey and stale tabs cannot overwrite a newer slot',()=>{
  const store=storage(),a=loadSlots(store),b=loadSlots(store)
  for(const {id} of difficulties){
    for(const {id:school} of schools){
      recordOutcome(a[id],{region:'gate',school,won:true,kills:20},true)
      recordOutcome(a[id],{region:'gate',school,won:true,kills:21},false)
      restartSlot(a[id])
    }
    assert.equal(a[id].records.stamps.length,4)
    assert.ok(saveSlot(store,a[id]))
    assert.equal(saveSlot(store,b[id]),false)
    assert.ok(refreshSlot(store,b,id))
    assert.equal(b[id].records.stamps.length,4)
    assert.equal(b[id].records.recent.length,5)
  }
  assert.equal(highestStamp(loadSlots(store),'frost'),'极难')
  assert.equal(restoreBook({version:0}).difficulty,'easy')
  const b1=newBook(),w=world(0)
  w.mode='won'
  assert.equal(clearMap(b1,w),false)
  assert.deepEqual(b1.bests,{})
})

test('boss health and incoming damage keep their own scaling before shields and mitigation',()=>{
  for(const {id,tier} of difficulties){
    for(let i=0;i<10;i++){
      const w=world(i,id)
      assert.equal(w.boss.maxhp,Math.round(bossHealth[i]*(100+10*tier)/100))
    }
    const w=world(0,id)
    assert.equal(w.hurt(20),[20,22,25,28][tier])
    const body=world(0,id,'body')
    body.shield(5,4)
    assert.equal(body.hurt(20),[13,15,18,20][tier])
    body.hero.invincible=0
    body.shield(5,4)
    const hp=body.hero.hp
    body.orb(body.boss,0,'fire',0,20,{origin:body.hero})
    body.projectiles(1/60)
    assert.equal(hp-body.hero.hp,[17,19,22,31][tier])
    assert.equal(body.rerolls,3)
    w.hero.invincible=0
    w.hurt(999,w.boss,false,'orb')
    assert.match(w.defeatTip,/龙息/)
  }
})

test('all ten bosses gain an extra 20% on extreme only, before rounding contact, ground and projectile damage',()=>{
  for(const {id,damage} of difficulties)for(const [i,region] of regions.entries()){
    const w=world(i,id),boss=w.boss
    const percent=id==='extreme'?144:120
    const gate=region.id==='gate'?105:100
    const expected=base=>Math.round(base*damage*percent*gate/1000000)
    const label=id+' / '+region.boss
    assert.equal(w.hurt(boss.damage,boss,false,'contact'),expected(region.foes[4][4]),label)
    w.hero.invincible=0
    const hp=w.hero.hp
    // A detached blast still belongs to the boss. On hard, 23 × 1.5 rounds to 35.
    resolveDanger(w,w.markDanger(boss,'blast',w.hero,1,80,{damage:23}))
    assert.equal(hp-w.hero.hp,expected(23),label)
    const volley=world(i,id)
    volley.orb(volley.boss,0,'fire',0,12,{origin:volley.hero})
    volley.projectiles(1/60)
    assert.equal(volley.hero.maxhp-volley.hero.hp,expected(12),label)
  }
})

test('ordinary enemies and boss reinforcements scale by difficulty, excluding elites and trial spirits',()=>{
  for(const {id,tier,damage} of difficulties){
    const healthPercent=[110,220,330,550][tier]
    for(let i=0;i<10;i++)for(const leg of new Set([0,waves[i]])){
      const w=world(i,id,'swords',leg),base=world(i,'easy','swords',leg)
      // Compare against the stage's base HP before rounding for each difficulty.
      base.difficulty={...base.difficulty,mobHealth:100}
      for(const type of [1,2,3,4]){
        const e=w.spawn(type),normal=base.spawn(type)
        const mob=type<4&&w.stage!==8
        assert.equal(e.hp,mob?Math.round(normal.hp*healthPercent/100):normal.hp)
        assert.equal(e.maxhp,e.hp)
        assert.equal(e.damage,normal.damage)
        w.hero.invincible=0
        const expected=Math.round(w.region.foes[type-1][4]*(mob?1452:1000)*damage/100000)
        assert.equal(w.hurt(e.damage,e,false,'contact'),expected)
      }
    }
  }
})

test('only the fastest third-wave mobs on extreme can overtake a walking hero',t=>{
  t.mock.method(Math,'random',()=>.999999)
  for(const {id,tier} of difficulties){
    const factor=[1,1.08,1.16,1.24][tier]
    const eliteFactor=[1,1.06,1.12,1.18][tier]
    for(let i=0;i<10;i++)for(let leg=0;leg<=waves[i];leg++){
      const w=world(i,id,'swords',leg),base=world(i,'easy','swords',leg)
      if(w.boss){
        assert.equal(w.boss.speed,base.boss.speed*eliteFactor)
        assert.ok(w.boss.speed<222)
      }
      for(const type of [1,2,3,4]){
        const mob=w.spawn(type),normal=base.spawn(type)
        const scale=type===4?eliteFactor:w.stage===8?1:factor
        const original=w.region.foes[type-1][1]*(.9+.999999*.19)*[1,1.08,1.15,1][w.wave]
        assert.ok(Math.abs(normal.speed-original*(type<4&&w.stage!==8?1.10:1))<1e-7)
        assert.equal(mob.speed,normal.speed*scale)
        const canOvertake=tier===3&&w.wave===2&&type===3
        assert.equal(mob.speed>222,canOvertake)
      }
    }
  }
})

test('mob pounces gain 10% speed and ranged attacks scale before rounding, even after the caster dies',()=>{
  for(const [i,type,speed] of [[1,1,352],[2,3,318]]){
    const w=world(i),e=w.spawn(type,0,160)
    castEnemy(w,e,Math.PI,160)
    assert.equal(e.charge.speed,speed*1.10)
  }
  for(const {id,tier} of difficulties){
    const altar=world(0,id)
    castEnemy(altar,altar.spawn(2,0,24),Math.PI,24)
    altar.projectiles(1/60)
    assert.equal(altar.hero.hp,altar.hero.maxhp-[15,16,18,20][tier],id)

    const ember=world(2,id),caster=ember.spawn(1,0,160)
    castEnemy(ember,caster,Math.PI,160)
    caster.hp=0
    ember.projectiles(1.17)
    assert.equal(ember.hero.hp,ember.hero.maxhp-[12,13,15,16][tier],id)
  }
})

test('movement bonuses preserve chill and leave ordinary enemy projectiles at base speed',t=>{
  t.mock.method(Math,'random',()=>.5)
  for(const {id} of difficulties){
    const w=world(0,id,'swords',0)
    for(const type of [1,4,5]){
      w.foes=[]
      const e=w.spawn(type,0,300)
      e.cold=1
      w.enemies(.1)
      assert.ok(Math.abs(300-e.x-e.speed*.42*.1)<1e-7)
    }
    const caster=w.spawn(2,0,410)
    castEnemy(w,caster,Math.PI,410)
    assert.equal(w.shots[0].speed,178)
  }
})

test('elite and boss volleys scale at launch, including delayed and off-center shots',()=>{
  for(const {id,tier} of difficulties){
    const factor=[1,1.04,1.08,1.12][tier]
    const demon=world(5,id,'swords',0),elite=demon.spawn(4)
    demon.links=[{id:'guard'}]
    demon.main='guard'
    castDemon(demon,elite,0)
    assert.equal(demon.shots.length,3)
    assert.ok(demon.shots.every(s=>s.source===elite&&s.speed===175*factor))
    for(const [i,turn,speed] of [[0,1,166],[1,0,213],[2,1,178],[4,1,178],[5,1,178],[7,1,178],[8,1,178],[9,0,178]]){
      const w=world(i,id)
      cast(w,turn)
      until(w,3)
      assert.ok(w.shots.length>0)
      assert.ok(w.shots.every(s=>s.source===w.boss&&s.speed===speed*factor))
    }
  }
})

test('vortex halves actual travel of faster boss shots without compounding the bonus',()=>{
  for(const {id,tier} of difficulties){
    const w=world(0,id)
    cast(w)
    const s=w.shots[0],x=s.x,y=s.y
    w.lv[5]=2
    w.zones.push({kind:'vortex',x,y,r:150})
    w.projectiles(.1)
    assert.equal(s.slowed,true)
    w.zones=[]
    w.projectiles(.1)
    assert.equal(s.slowed,false)
    const expected=166*[1,1.04,1.08,1.12][tier]*.15
    assert.ok(Math.abs(Math.hypot(s.x-x,s.y-y)-expected)<1e-7)
  }
})

test('the weakest extreme opening mob survives a full non-critical basic cast from each school',t=>{
  t.mock.method(Math,'random',()=>.999)
  for(const school of schools){
    const w=world(0,'extreme',school.id,0)
    w.foes=[]
    w.spawnTimer=w.packTimer=Infinity
    const target=w.spawn(3,0,140)
    target.speed=0
    assert.equal(target.hp,116)
    for(let f=0;f<45;f++)w.tick(1/60)
    assert.ok(target.hp>0&&target.hp<target.maxhp,school.school)
    for(let f=0;f<60;f++)w.tick(1/60)
    if(school.id==='body'||school.id==='phoenix'){
      // Both schools need a third cast after two punches or four claw hits.
      assert.equal(target.hp,school.id==='body'?2:24)
      for(let f=0;f<30;f++)w.tick(1/60)
    }
    assert.equal(w.kills,1,school.school)
  }
})

test('ordinary waves open in four melee groups with room to dodge and multiple targets per area hit',()=>{
  for(const {id,tier} of difficulties){
    for(let i=0;i<8;i++){
      const w=world(i,id,'swords',waves[i]-1)
      assert.equal(w.foes.length,4*(5+tier))
      assert.ok(w.foes.every(e=>[1,3].includes(e.type)&&Math.hypot(e.x,e.y)>=280))
      for(const x of [-1,1])for(const y of [-1,1]){
        const group=w.foes.filter(e=>e.x*x>0&&e.y*y>0)
        assert.equal(group.length,5+tier)
        const hits=w.area({x:x*210,y:y*260},121,500,'#fff')
        assert.equal(hits.length,group.length)
      }
      assert.equal(w.kills,w.foes.length)
    }
    assert.equal(world(8,id,'swords',0).foes.length,0)
    assert.deepEqual(world(0,id).foes.map(e=>e.type),[5])
  }
})

test('reinforcements respect the crowd cap, refill after a clear and stay grouped along the arena rim',()=>{
  for(const {id,tier} of difficulties){
    const w=world(0,id,'swords',0)
    w.hero.x=800
    const cap=36+2*tier
    for(let i=0;i<50;i++){
      w.spawnTimer=0
      advanceJourney(w,1/60)
      assert.ok(w.foes.length<=cap)
    }
    assert.ok(w.foes.length>cap-5)
    w.foes=[]
    advanceJourney(w,1/60)
    assert.ok(w.foes.length>=3)
    assert.ok(w.foes.every(e=>e.x<800&&Math.hypot(e.x-800,e.y)>300))
    assert.ok(w.foes.every(e=>Math.hypot(e.x-w.foes[0].x,e.y-w.foes[0].y)<165))
  }
})

test('late tides keep feeding melee groups after 24 seconds but stop for the boss entrance',()=>{
  for(const i of [5,7]){
    const w=world(i,'extreme','swords',waves[i]-1)
    w.time=28
    w.foes=[];w.spawnTimer=0;w.packTimer=5
    w.eliteIndex=2
    advanceJourney(w,1/60)
    assert.equal(w.foes.length,6)
    assert.ok(w.foes.filter(e=>e.type===2).length<=1)
    assert.ok(w.spawnTimer<.75)
    w.time=34
    w.foes=[];w.spawnTimer=w.packTimer=0
    advanceJourney(w,1/60)
    assert.equal(w.foes.length,0)
    assert.ok(w.bossWarning)
  }
})

test('flanking replaces one pack only in the last normal wave with support on extreme',()=>{
  for(const {id,tier} of difficulties){
    for(const leg of [0,1]){
      const w=world(3,id,'swords',leg)
      w.foes=[];w.packTimer=0;w.time=6
      advanceJourney(w,1/60)
      assert.equal(w.foes.length,leg?7:5)
      assert.equal(!!w.flanked,!!(leg&&tier))
      const elite=w.foes.find(e=>e.type===4)
      assert.equal(!!elite,!!(leg&&tier>=2))
      if(leg&&tier===3){
        assert.equal(elite.support.type,2)
        castEnemy(w,elite,0,250)
        until(w,6.7)
        const mark=w.marks.find(m=>m.source?.type===2)
        assert.ok(mark)
        Object.assign(w.hero,{x:mark.x,y:mark.y})
        resolveDanger(w,mark)
        assert.equal(w.hero.hp,w.hero.maxhp-24)
      }
    }
  }
})

test('boss cooldown scales once after casting, with entry and phase breaks preserved',()=>{
  for(const {id,tier} of difficulties){
    const periods=[3.15,2.59,2.23,3.25,3.75,3.1,2.85,3.6,2.7,2.8]
    for(const [i,period] of periods.entries()){
      const w=world(i,id),boss=w.boss
      w.fortune=null
      assert.equal(boss.timer,1.9)
      boss.timer=0
      w.enemies(1/60)
      assert.equal(boss.timer,period*cooldownScale[tier],w.region.boss)
      if(i===9){
        boss.hp=boss.maxhp/2
        chapterField(w,1/60)
        assert.equal(boss.timer,1.5)
      }
    }
  }
})

test('half-health chains finish between progressively faster casts, including the mirror blessing and final cut',()=>{
  const priorIntervals=new Map()
  for(const {id} of difficulties)for(let i=0;i<10;i++){
    const w=world(i,id),b=w.boss
    w.hero.invincible=60
    w.cooldown.fill(Infinity)
    w.packTimer=Infinity
    if(i===3||i===7)w.stones=[]
    if(i===4)w.fortune='澄心'
    b.hp=b.maxhp*.3
    // Allow two complete rotations, including 澄心 on every delayed mirror strike.
    for(let frame=0;frame<60*23&&b.salvo<3;frame++){
      const previous=b.salvo,pending=w.marks.length+w.tasks.length,lastCast=b.motion.castAt
      w.tick(1/60)
      w.foes=[b]
      for(const m of w.marks)assert.equal(m.hideWarning,id==='extreme',w.region.boss+' '+m.kind)
      if(previous&&b.salvo!==previous){
        const key=w.region.boss+' turn '+previous,interval=b.motion.castAt-lastCast
        assert.equal(pending,0,id+' '+key)
        assert.ok(!(b.stun>0),id+' '+key)
        assert.ok(interval<(priorIntervals.get(key)??Infinity),id+' '+key)
        priorIntervals.set(key,interval)
      }
    }
    assert.equal(b.salvo,3,w.region.boss)
  }
})

test('all ten bosses keep real wind-ups with synchronized impact, hiding only extreme tells',()=>{
  // region, turn, first marked hit (seconds), sword form
  const moves=[[0,1,1.48],[1,1,1.25],[2,0,1.13],[2,1,1.16],
    [3,0,1],[3,1,1.5],[4,0,1],[5,0,1],[6,0,1.32],[6,1,1.4],
    [7,0,1],[8,0,1.2],[8,1,1.1],[9,0,0,0],[9,0,1.27,1],[9,0,1,2]]
  for(const {id,tier} of difficulties){
    const scale=bossWindup[tier]
    for(const [i,turn,base,form] of moves){
      const w=world(i,id)
      if(i===4)w.footprints=[{x:0,y:0}]
      if(i===9)w.form=form
      cast(w,turn)
      if(i===9&&form===0){
        assert.equal(w.boss.motion.releaseAt,0)
        assert.equal(w.shots.length,14)
        assert.equal(w.marks.length,0)
        continue
      }
      const m=w.marks[0],duration=base*scale
      for(const mark of w.marks){
        assert.equal(mark.hideWarning,id==='extreme')
        if(mark.hideWarning&&warningProgress(mark,w.region.id)===null){
          // Neither canvas pass may draw a target, edge or countdown.
          dangerGround(null,null,mark,w.region.id,0)
          dangerEdge(null,null,mark,w.region.id,0)
        }
      }
      assert.equal(m.duration,duration)
      assert.equal(m.delay,duration)
      assert.equal(w.boss.motion.releaseAt,w.shots.length?0:duration)
      if(m.kind==='swoop')assert.equal(w.boss.brace,duration)
      w.projectiles(duration-.001)
      assert.ok(w.marks.includes(m))
      assert.equal(w.fx.some(f=>f.mark===m),false)
      w.projectiles(.002)
      assert.ok(!w.marks.includes(m))
      assert.ok(w.fx.some(f=>f.type==='enemyImpact'&&f.mark===m))
      if(m.kind==='swoop')assert.equal(w.boss.charge.time,.44)
    }
  }
})

test('elite attacks speed up independently of terrain, ordinary enemies and the mirror blessing',t=>{
  t.mock.method(Math,'random',()=>.5)
  const windups=[1.34,1.32,1.34,1.5,1,1.45,1.45,1.45]
  for(const {id,tier} of difficulties){
    for(const [i,windup] of windups.entries()){
      const area=world(i,id,'swords',0)
      area.foes=[]
      area.flowAngle=0
      area.fortune=null
      if(i===4)area.footprints=[{x:0,y:0}]
      const elite=area.spawn(4,0,250)
      elite.timer=0
      area.enemies(1/60)
      const duration=windup*warningScale[tier]
      assert.equal(area.marks.length,1)
      assert.equal(area.marks[0].duration,duration)
      assert.equal(area.marks[0].hideWarning,false)
      assert.equal(elite.motion.releaseAt,duration)
      assert.equal(smashAge(elite.motion,duration),1.34)
      assert.equal(elite.timer,(i<3?3.125:3.2)*cooldownScale[tier])
      assert.equal(area.tasks.length,0)
      if(i>=3){
        if(i===4)area.footprints=[{x:0,y:0}]
        terrain(area)
        assert.equal(area.marks.at(-1).duration,windup)
        assert.equal(area.marks.at(-1).hideWarning,false)
      }
    }
    const w=world(2,id)
    const mob=w.spawn(1,0,170)
    mob.timer=0
    w.enemies(1/60)
    assert.equal(mob.timer,3.125)
    assert.equal(w.marks[0].delay,1.16)
    const demon=w.spawn(4,0,320)
    demon.demon=true
    demon.timer=0
    w.enemies(1/60)
    assert.equal(demon.timer,3.4*cooldownScale[tier])
    assert.equal(w.marks.at(-1).delay,1.2*warningScale[tier])
    const mirror=world(4,id)
    mirror.fortune='澄心'
    mirror.footprints=[{x:0,y:0}]
    cast(mirror)
    assert.equal(mirror.marks[0].duration,mirror.boss.warningScale+.5)
  }
})

test('an unmarked boss strike still lands on its locked target while other threats stay visible',()=>{
  for(const dodge of [false,true]){
    const w=world(0),boss=w.boss
    boss.timer=.1
    enemyCast(null,null,w,boss,0,0,w.time)
    cast(w,1)
    w.shots=[]
    const fire=w.marks[0]
    const hp=w.hero.hp
    w.projectiles(fire.duration-.001)
    assert.equal(w.hero.hp,hp)
    castEnemy(w,w.spawn(4,0,230),0,230)
    assert.deepEqual(w.marks.map(m=>m.hideWarning),[true,false])
    if(dodge)w.hero.x=150
    w.projectiles(.002)
    assert.equal(w.hero.hp,dodge?hp:hp-26)
    assert.ok(w.fx.some(f=>f.type==='enemyImpact'&&f.mark===fire))
  }
})

test('extreme boss follow-ups keep their mechanics without advance text prompts',()=>{
  for(const [i,turn] of [[3,1],[7,0],[9,0]]){
    const w=world(i)
    if(i===9)w.form=2
    cast(w,turn,.25)
    until(w,2)
    chapterField(w,1/60)
    if(i===9)assert.equal(w.marks[0].kind,'swoop')
    else assert.ok(w.marks.length>1)
    assert.ok(w.marks.every(m=>m.hideWarning))
    assert.equal(w.message,undefined)
  }
})

test('dragon follow-ups snapshot each target at the correct time, no mid-cast enrage',()=>{
  const first=world(0)
  cast(first,0)
  assert.equal(first.marks.length+first.tasks.length,0)
  for(const {id,tier} of difficulties){
    const w=world(0,id)
    cast(w,1)
    assert.equal(w.shots.length,tier?11:9)
    w.hero.x=180;w.boss.x+=66
    if(tier===3){
      assert.equal(w.secondBreath,undefined)
      until(w,.59);assert.equal(w.shots.length,11)
      until(w,.6);assert.equal(w.shots.length,22)
    }
    until(w,.89)
    assert.equal(w.marks.length,1)
    until(w,.9);w.hero.x=360
    assert.deepEqual(w.marks.map(m=>m.x),tier>=2?[0,180]:[0])
    until(w,1.2)
    assert.equal(w.shots.length,[9,11,11,22][tier])
    if(tier===3){
      assert.equal(w.shots[0].x,w.shots[11].x)
      assert.ok(Math.abs(w.shots[11].a-w.shots[0].a-Math.PI/11)<1e-6)
    }
  }
  const early=world(0)
  cast(early,1,.51);early.boss.hp=1;until(early,2)
  assert.equal(early.shots.length,11)
})

test('fox, phoenix and mirror patterns preserve safe intervals and lock to old positions',()=>{
  const cold=world(1)
  cast(cold,1);cold.hero.x=100;until(cold,1.64*extremeWindup-.001)
  assert.equal(cold.marks.length,3)
  until(cold,1.64*extremeWindup)
  assert.deepEqual(cold.marks.map(m=>m.kind),['fissure','fissure','fissure','blast'])
  assert.equal(cold.marks.at(-1).x,0)
  const fire=world(2)
  cast(fire,1);until(fire,2.74*extremeWindup-.001)
  assert.equal(fire.marks.length,3)
  until(fire,2.74*extremeWindup)
  assert.deepEqual(fire.marks.map(m=>m.r),[128,274,420,274])
  const mirror=world(4)
  mirror.footprints=Array.from({length:7},(_,x)=>({x,y:0}))
  cast(mirror)
  assert.equal(mirror.marks[0].delay,mirror.marks[6].delay)
  assert.ok(mirror.marks[3].delay>mirror.marks[2].delay)
  assert.equal(cold.marks.at(-1).duration,1.1*extremeWindup)
  assert.equal(fire.marks.at(-1).duration,1.1*extremeWindup)
  assert.equal(mirror.marks[0].duration,extremeWindup)
  assert.ok([...cold.marks,...fire.marks,...mirror.marks].every(m=>m.duration>=extremeWindup))
})

test('the tide turns after the full dive, then the wake follows the shortened swallow',()=>{
  const w=world(7)
  cast(w)
  assert.equal(w.turnTide,extremeWindup+.46)
  assert.equal(w.boss.swallow,extremeWindup+.6)
  until(w,w.boss.swallow)
  chapterField(w,1/60)
  const gap=w.marks.at(-1)
  assert.equal(gap.kind,'gap')
  assert.equal(gap.duration,1.7*extremeWindup)
  until(w,w.time+gap.duration)
  assert.deepEqual(w.marks.slice(-2).map(m=>m.duration),[1.21*extremeWindup,1.21*extremeWindup])
})

test('colliding with a stone stops the follow-up in both the tomb and the tide',()=>{
  for(const i of [3,7]){
    const w=world(i)
    cast(w)
    Object.assign(w.boss,{x:w.stones[0].x,y:w.stones[0].y,charge:{}})
    chapterField(w,1/60)
    assert.ok(w.boss.stun>0)
    until(w,2);chapterField(w,1/60)
    assert.equal(w.marks.length,1)
    assert.equal(w.boss.swallow,null)
    assert.equal(w.turnTide,null)
  }
})

test('the second feather fan and prison ring leave a gap, sealed gates cannot summon',()=>{
  const wind=world(5)
  chapterField(wind,1/60);cast(wind,1)
  assert.ok(wind.wingTarget)
  assert.equal(wind.shots.length,16)
  until(wind,2.05*extremeWindup-.001)
  assert.equal(wind.shots.length,16)
  until(wind,2.05*extremeWindup)
  assert.equal(wind.shots.length,32)
  assert.equal(wind.wingTarget,null)
  const prison=world(6)
  prison.seal=2;cast(prison,2)
  assert.deepEqual(prison.foes.slice(1).map(e=>e.type),[1,1])
  assert.equal(prison.marks.filter(m=>m.gate).length,1)
  until(prison,1.88*extremeWindup)
  const ring=prison.marks.at(-1)
  assert.equal(ring.duration,1.28*extremeWindup)
  assert.equal(ring.opening,0)
  assert.equal(inDanger(ring,{x:ring.x+ring.r,y:ring.y}),false)
  assert.equal(inDanger(ring,{x:ring.x-ring.r,y:ring.y}),true)
})

test('thunder burst follows the old intersection and the swordsman only rests after the final cut',()=>{
  const storm=world(8)
  cast(storm);storm.hero.x=240;until(storm,1.2*extremeWindup)
  assert.equal(storm.marks.at(-1).duration,1.12*extremeWindup)
  until(storm,1.2*extremeWindup+1.12*extremeWindup-.001)
  assert.equal(storm.shots.length,0)
  until(storm,1.2*extremeWindup+1.12*extremeWindup)
  assert.equal(storm.shots.length,7)
  assert.ok(storm.shots.every(s=>s.x===0&&s.speed===178*1.12))
  const gate=world(9)
  gate.form=2
  Object.assign(gate.boss,{hp:gate.boss.maxhp*.28,timer:0})
  gate.hero.invincible=20
  gate.cooldown.fill(Infinity)
  const seen=new Set()
  for(let f=0;f<800;f++){
    gate.tick(1/60)
    const {combo,restUntil}=gate.boss
    if(!combo)break
    seen.add(combo.step)
    assert.ok(!(restUntil>gate.time))
    assert.ok(!gate.boss.stun)
  }
  assert.equal(seen.size,8)
  assert.ok(gate.boss.restUntil>gate.time)
  assert.equal(gate.marks.length,0)
})

test('extreme follow-ups lock the running direction once and show only their final half second',()=>{
  for(const [index,turn,at,lead] of [[0,1,.9,165],[1,0,.48,134],[3,0,1,93],[4,0,.5,126],
    [5,0,.94,110],[7,1,.65,100],[8,2,.6,98]]){
    const w=world(index),h=w.hero
    chapterField(w,0)
    cast(w,turn,.8)
    h.x=90
    Object.assign(h.motion,{fromX:86,speed:1})
    until(w,at)
    const m=w.marks.at(-1)
    h.x=-100
    assert.equal(m.x,90+lead,w.region.boss)
    assert.equal(m.y,0)
    assert.equal(m.warningTime,.5)
    assert.equal(warningProgress({...m,delay:.501},w.region.id),null)
    assert.equal(warningProgress({...m,delay:.25},w.region.id),.5)
    assert.equal(warningProgress({...m,delay:0},w.region.id),null)
  }
  const mirror=world(4)
  mirror.fortune='澄心'
  cast(mirror);until(mirror,.5)
  assert.equal(mirror.marks.at(-1).warningTime,1)
  assert.equal(mirror.marks.at(-1).x,mirror.hero.x)
})

test('turning at the second fire or stopping inside the first ring beats continuous running at 60 Hz',()=>{
  function damage(index,react){
    const w=world(index)
    Object.assign(w.boss,{timer:0,x:-260,y:0,salvo:1,speed:0})
    w.cooldown.fill(Infinity)
    let cueFrames=0
    for(let frame=0;frame<110;frame++){
      w.shots=[] // Isolate the floor pattern from the simultaneous projectile fan.
      const respond=react&&cueFrames>=12
      w.tick(1/60,{x:0,y:respond?(index===2?0:-1):1})
      if(w.marks.some(m=>warningProgress(m,w.region.id)!==null))cueFrames++
    }
    if(index===0)assert.equal(cueFrames,30)
    return w.hero.maxhp-w.hero.hp
  }
  for(const i of [0,2]){
    assert.ok(damage(i,false)>0)
    assert.equal(damage(i,true),0)
  }
})

test('extreme stone cover blocks the tiger sweep and wind blade even on the last step',()=>{
  for(const i of [3,5]){
    const w=world(i),h=w.hero
    chapterField(w,0)
    cast(w,0,.8)
    const safe=i===3?w.stones[0]:windCover(w.stones[0],w.flowAngle)
    Object.assign(h,{x:safe.x,y:safe.y})
    until(w,1)
    const m=w.marks.at(-1)
    assert.ok(inDanger(m,h))
    resolveDanger(w,m)
    assert.equal(h.hp,h.maxhp)
    h.y+=150
    assert.ok(inDanger(m,h))
    resolveDanger(w,m)
    assert.ok(h.hp<h.maxhp)
    assert.equal(h.chill,0)
  }
})

test('sealing cuts an active chain and opens the next ring toward that gate',()=>{
  const w=world(6)
  w.hero.y=120
  cast(w,2)
  const chains=()=>w.marks.filter(m=>m.gate)
  assert.equal(chains().length,2)
  assert.ok(chains().every(m=>inDanger(m,w.hero)))
  Object.assign(w.hero,{x:-170,y:0})
  chapterField(w,1)
  assert.deepEqual(chains().map(m=>m.gate),[2])
  w.hero.x=0
  cast(w,1)
  const ring=w.marks.at(-1)
  assert.equal(inDanger(ring,{x:-ring.r,y:0}),false)
  assert.equal(inDanger(ring,{x:ring.r,y:0}),true)
  assert.equal(inDanger(ring,w.hero),false)
})

test('extreme swallow locks after the dive, leaving a visible exit toward the center',()=>{
  const w=world(7)
  cast(w)
  w.hero.x=240
  until(w,w.boss.swallow)
  chapterField(w,0)
  const m=w.marks.at(-1)
  assert.equal(m.warningTime,.75)
  assert.ok(inDanger(m,w.hero))
  assert.equal(inDanger(m,{x:150,y:0}),false)
  assert.ok(inDanger(m,{x:330,y:0}))
})

test('storm cross leaves a diagonal walking exit, then alternates between the old center and the way ahead',()=>{
  for(const turn of [0,2]){
    const w=world(8),h=w.hero
    cast(w,turn,.8)
    const cross=w.marks[0]
    assert.equal(cross.warningTime,.5)
    // Move diagonally at normal speed. The next hit locks just as the cross resolves.
    const step=222/Math.SQRT2/60
    h.x=h.y=36*step
    Object.assign(h.motion,{fromX:h.x-step,fromY:h.y-step,speed:1})
    assert.equal(inDanger(cross,h),false)
    until(w,cross.duration)
    const follow=w.marks.at(-1)
    assert.equal(inDanger(follow,{x:h.x+33*step,y:h.y+33*step}),turn===2)
    assert.equal(inDanger(follow,{x:h.x-33*step,y:h.y+33*step}),false)
  }
})

test('regular difficulty patterns and tips do not opt into extreme follow-ups',()=>{
  for(const mode of ['easy','medium','hard'])for(let i=0;i<9;i++)for(const turn of [0,1,2]){
    const w=world(i,mode)
    chapterField(w,0)
    cast(w,turn)
    until(w,3)
    chapterField(w,0)
    assert.equal(bossHint(w.run),w.region.hint)
    assert.ok(w.marks.every(m=>!m.warningTime&&!m.hideWarning))
    if(i===2&&turn===1)assert.equal(w.marks[0].x,w.boss.x)
  }
})

test('practice opens a separate boss replay for every school, preserving gate and trial entries',()=>{
  for(const {id} of schools)for(let i=0;i<10;i++){
    const run=practiceReplay(i,'extreme',id,true)
    assert.ok(run.practice&&run.replay)
    assert.equal(run.level,i<8?rankAt(i+1)-1:rankAt(8))
    const w=new Realm(undefined,regions[i].id,undefined,run)
    assert.ok(w.boss)
    assert.equal(w.school,id)
    assert.equal(w.tier,3)
  }
  const trial=practiceReplay(8,'hard','body',false)
  assert.equal(trial.leg,0)
  assert.equal(trial.difficulty,'hard')
})

test('sword scars clear together after 2/3/4/5 uninterrupted seconds without taking damage',()=>{
  for(const [id,seconds] of [['easy',2],['medium',3],['hard',4],['extreme',5]]){
    const w=world(9,id,'phoenix'),h=w.hero
    const orb=()=>w.hurt(12,w.boss,false,'orb')
    assert.ok(tacticFor(9,id).includes('连续 '+seconds+' 秒无伤'))
    const first=orb()
    assert.equal(first,[15,17,19,25][w.tier])
    assert.equal(w.swordScars,1)
    w.time=seconds-1/60
    h.invincible=0
    assert.equal(orb(),Math.round(first*1.2))
    assert.equal(w.swordScars,2)
    w.heal(h.maxhp)
    w.time+=seconds-1/60
    h.invincible=0
    assert.equal(w.hurt(w.boss.damage,w.boss,false,'contact'),[24,27,30,40][w.tier])
    assert.equal(w.swordScars,2)
    w.time+=seconds-1/60
    assert.equal(w.swordScars,2)
    w.time+=1/60
    assert.equal(w.swordScars,0)
    h.invincible=0
    assert.equal(orb(),first)
  }
})

test('the gate volley and floor spells share up to three scars, even after healing or changing forms',()=>{
  const w=world(9,'extreme','phoenix'),h=w.hero
  w.orb(w.boss,0,'fire',0,12,{origin:h})
  w.projectiles(1/60)
  assert.equal(h.hp,h.maxhp-25)
  assert.equal(w.swordScars,1)
  w.boss.hp=w.boss.maxhp*.6
  chapterField(w,1/60)
  assert.equal(w.form,1)
  for(const [i,damage] of [38,45,51,51].entries()){
    w.time+=2
    w.heal(h.maxhp)
    h.invincible=0
    resolveDanger(w,w.markDanger(w.boss,'cross',h,.6,37,{a:0,length:440}))
    assert.equal(h.hp,h.maxhp-damage)
    assert.equal(w.swordScars,Math.min(2+i,3))
  }
  w.time+=4.99
  assert.equal(w.swordScars,3)
  w.time+=.01
  assert.equal(w.swordScars,0)
})

test('blocked hits and pauses do not change the sword scar timer, and expired scars stay gone on contact',()=>{
  const w=world(9),h=w.hero
  const orb=()=>w.hurt(15,w.boss,false,'orb')
  assert.equal(orb(),32)
  w.mode='countdown'
  w.tick(5)
  assert.equal(w.time,0)
  w.mode='play'
  w.time=.6
  assert.equal(orb(),0)
  w.time=2;h.invincible=0
  w.shield(32,3)
  assert.equal(orb(),0)
  w.time=4;h.invincible=0
  w.mirrorEnd=4.1
  assert.equal(orb(),0)
  assert.equal(w.swordScars,1)
  w.time=5;h.invincible=0
  assert.equal(w.swordScars,0)
  assert.equal(w.hurt(w.boss.damage,w.boss,false,'contact'),40)
  assert.equal(w.swordScars,0)
  for(const i of [0,9]){
    const other=world(i)
    const caster=i===9?null:other.boss
    resolveDanger(other,other.markDanger(caster,'blast',other.hero,1,96))
    assert.equal(other.hero.hp,other.hero.maxhp-(caster?30:21))
    assert.equal(other.swordScars,0)
  }
})

test('each extreme gate cut shows its locked area for 30 ticks, longer for large hazards',()=>{
  for(const form of [0,1,2])for(const salvo of [0,1]){
    const w=world(9),e=w.boss
    w.form=form
    w.hero.invincible=10
    w.cooldown.fill(Infinity)
    Object.assign(e,{timer:0,salvo,hp:e.maxhp*[1,.6,.3][form]})
    const seen=new Map()
    for(let frame=0;frame<750;frame++){
      w.tick(1/60)
      if(!e.combo)break
      for(const m of w.marks){
        if(!seen.has(m))seen.set(m,0)
        const p=warningProgress(m,w.region.id)
        if(p===null){
          dangerGround(null,null,m,w.region.id,w.time)
          dangerEdge(null,null,m,w.region.id,w.time)
          continue
        }
        assert.ok(m.delay>0&&m.delay<=m.warningTime+1e-7)
        seen.set(m,seen.get(m)+1)
      }
    }
    assert.ok(seen.size>=5)
    for(const [m,count] of seen){
      if(m.kind==='fissure'&&m.shade===undefined)assert.equal(m.warningTime,.5)
      const ticks=Math.min(m.duration,m.warningTime)*60
      assert.ok(Math.abs(count-ticks)<=1.01,m.kind+' '+count+' '+ticks)
    }
    assert.equal(w.marks.length,0)
    assert.equal(e.combo,null)
  }
})

test('unmarked attacks outside the gate stay hidden and regular wind-ups remain intact',()=>{
  const m={kind:'blast',delay:.5,duration:.61,hideWarning:true}
  assert.equal(warningProgress({...m,delay:.501},'gate'),null)
  assert.equal(warningProgress(m,'gate'),0)
  assert.equal(warningProgress({...m,delay:.25},'gate'),.5)
  assert.equal(warningProgress({...m,delay:0},'gate'),null)
  for(const {id} of regions.slice(0,9))assert.equal(warningProgress(m,id),null)
  assert.equal(warningProgress({...m,hideWarning:false},'gate'),1-.5/.61)
})

function gateBattle(id,form=0,turn=0){
  const w=world(9,id)
  w.form=form
  w.hero.invincible=30
  w.cooldown.fill(Infinity)
  Object.assign(w.boss,{x:-260,y:0,speed:0,timer:0,salvo:turn,hp:w.boss.maxhp*[1,.6,.3][form]})
  return w
}
function reach(w,condition,input){
  for(let i=0;i<900;i++){
    if(condition())return
    w.tick(1/60,input)
  }
  assert.fail('stalled at '+w.boss.combo?.label+' / '+w.time)
}
const gateStep=(w,n,input)=>reach(w,()=>w.boss.combo?.step===n,input)

test('追火, 追身冰线 and 回剑 predict a run only once and leave a walking exit',()=>{
  for(const {id,tier} of difficulties)for(const [form,n] of [[0,2],[1,4],[2,6]]){
    const w=gateBattle(id,form),e=w.boss,h=w.hero
    gateStep(w,n-1)
    gateStep(w,n,{x:1,y:0})
    const m=w.marks.find(m=>m.fromBoss)
    if(!form)assert.equal(m.x>h.x,tier>0)
    if(form===1)assert.equal(m.kind,'fissure')
    if(form===2)assert.ok(m.returning)
    const locked=[m.x,m.y,m.a,m.r]
    assert.equal(guardianFrame(e,e.motion.releaseAt),45)
    w.shots=[]
    h.invincible=0
    const hp=h.hp
    reach(w,()=>warningProgress(m,'gate')!==null)
    for(let f=0;f<12;f++)w.tick(1/60)
    const normal=(m.a??0)+Math.PI/2
    const projection=(h.x-m.x)*Math.cos(normal)+(h.y-m.y)*Math.sin(normal)
    const a=projection<0?normal+Math.PI:normal
    reach(w,()=>!w.marks.includes(m),{x:Math.cos(a),y:Math.sin(a)})
    assert.deepEqual([m.x,m.y,m.a,m.r],locked)
    assert.equal(h.hp,hp,id+' / '+m.tip)
    assert.equal(h.dash,0)
  }
})

test('一剑三千 replays the three actual dashes in order, then two at once',()=>{
  for(const {id} of difficulties){
    const w=gateBattle(id,2),e=w.boss
    const paths=[]
    for(let i=0;i<3;i++){
      gateStep(w,i)
      const m=w.marks[0]
      assert.equal(m.kind,'swoop')
      assert.equal(m.from.x,e.x)
      paths.push([m.x,m.y,m.a,m.length])
      gateStep(w,i+1,{x:0,y:1})
      // The third attack relocates the boss before cutting across the arena.
      if(i!==1)assert.ok(Math.hypot(e.x-m.end.x,e.y-m.end.y)<.01)
    }
    assert.equal(e.combo.shades.length,3)
    for(const [n,ids] of [[4,[0]],[5,[1,2]]]){
      gateStep(w,n)
      assert.deepEqual(w.marks.map(m=>m.replay),ids)
      for(const m of w.marks){
        assert.deepEqual([m.x,m.y,m.a,m.length],paths[m.replay])
        assert.ok(m.returning&&inDanger(m,m))
      }
    }
  }
})

test('霜焰囚笼 keeps both walls dangerous until the spikes land and 镜花水月 strikes only from lit shades',()=>{
  const w=gateBattle('hard',1,1)
  gateStep(w,1)
  const walls=w.boss.combo.walls
  assert.equal(walls.length,2)
  assert.ok(walls.every(m=>!inDanger(m,w.hero)))
  Object.assign(w.hero,{x:walls[0].x,y:walls[0].y,invincible:0})
  w.tick(1/60)
  assert.ok(w.hero.hp<w.hero.maxhp)
  w.hero.invincible=20
  gateStep(w,2)
  assert.equal(w.boss.combo.walls,walls)
  gateStep(w,3)
  assert.equal(w.boss.combo.walls,null)
  const v=gateBattle('extreme',2,1)
  gateStep(v,0)
  const c=v.boss.combo
  assert.equal(c.shades.length,3)
  for(const [n,ids] of [[1,[0]],[2,[1]],[7,[0,1,2]]]){
    gateStep(v,n)
    assert.deepEqual(v.marks.map(m=>m.shade),ids)
    for(const m of v.marks)assert.equal(m.from,c.shades[m.shade])
  }
})

test('the delayed giant sword has a walking exit after the visible cue, even on extreme',()=>{
  for(const {id} of difficulties){
    const w=gateBattle(id,0,1)
    gateStep(w,5)
    const m=w.marks[0]
    assert.ok(m.great&&inDanger(m,w.hero))
    reach(w,()=>warningProgress(m,'gate')!==null)
    w.hero.invincible=0
    for(let f=0;f<12;f++)w.tick(1/60)
    reach(w,()=>!w.boss.combo,{x:1,y:0})
    assert.ok(!inDanger(m,w.hero))
    assert.equal(w.hero.hp,w.hero.maxhp)
    assert.equal(w.hero.dash,0)
  }
})

test('gate phase changes cancel old paths, hazards and orbs, never player bolts',()=>{
  for(const form of [0,1,2])for(const turn of [0,1]){
    const w=gateBattle('extreme',form,turn),e=w.boss
    gateStep(w,form===1&&turn?1:0)
    const bolt=w.markDanger(null,'bolt',w.hero,4,14)
    e.hp=e.maxhp*[.6,.3,.15][form]
    chapterField(w,1/60)
    assert.equal(e.combo,null)
    assert.ok(!e.charge&&!w.shots.some(s=>s.kind==='orb'))
    assert.deepEqual(w.marks,[bolt])
    assert.equal(e.motion.releaseAt,-10)
    assert.equal(w.phaseIndex,form+1)
    for(let f=0;f<60;f++)w.tick(1/60)
    assert.deepEqual(w.marks,[bolt])
  }
})

test('天门问剑 blocks damage from the opening wind-up through the ninth cut, then allows an immediate counter',()=>{
  for(const {id} of difficulties){
    const w=gateBattle(id,2),e=w.boss
    const hp=Math.floor(e.maxhp*.15)
    w.hit(e,e.hp-hp,'#fff',{exact:true})
    assert.equal(e.hp,hp)
    w.tick(1/60)
    assert.ok(w.gateTrial&&!e.combo)
    const hitAt=e.motion.hitAt
    w.hit(e,100,'#fff',{critical:true})
    assert.equal(e.hp,hp)
    assert.equal(e.motion.hitAt,hitAt)
    for(let n=0;n<9;n++){
      gateStep(w,n)
      w.hit(e,e.maxhp,'#fff',{exact:true})
      assert.equal(e.hp,hp)
    }
    reach(w,()=>w.gateSpent)
    assert.equal(e.hp,hp)
    w.hit(e,100,'#fff',{exact:true})
    assert.equal(e.hp,hp-100)
  }
})

test('a lethal burst cannot skip the nine cuts, the final refuge releases one 2.5-second recovery, then 归剑式 resumes',()=>{
  for(const {id} of difficulties){
    const w=gateBattle(id),e=w.boss,h=w.hero
    w.hit(e,e.maxhp*2,'#fff',{exact:true})
    assert.equal(e.hp,1)
    w.tick(1/60)
    assert.ok(w.gateTrial)
    assert.equal(Math.hypot(e.x,e.y),0)
    assert.equal(w.phaseIndex,3)
    const names=[]
    for(let n=0;n<9;n++){
      gateStep(w,n)
      const c=e.combo
      assert.equal(c.count,9)
      names.push(c.label)
      assert.equal(c.name,'天门问剑')
      w.hit(e,e.maxhp,'#fff',{exact:true})
      assert.equal(e.hp,1)
      if(n===7){
        assert.equal(w.marks.length,2)
        assert.ok(w.marks[1].delay>w.marks[0].delay)
        Object.assign(h,{x:810,y:0})
      }
    }
    assert.deepEqual(names,['游龙','追月','霜华','焚天','破军','流光','轮回','无影','天地一剑'])
    const [m]=w.marks,p=m.refuge
    assert.ok(m.finalSword&&inDanger(m,h)&&!inDanger(m,p))
    assert.ok(Math.hypot(p.x,p.y)+p.r<=810)
    w.mode='countdown'
    const paused=m.delay
    w.tick(3)
    assert.equal(m.delay,paused)
    w.mode='play'
    h.invincible=0
    const hp=h.hp
    for(let f=0;f<12;f++)w.tick(1/60)
    const a=Math.atan2(p.y-h.y,p.x-h.x)
    reach(w,()=>!inDanger(m,h),{x:Math.cos(a),y:Math.sin(a)})
    reach(w,()=>w.gateSpent)
    assert.equal(h.hp,hp)
    assert.ok(!w.gateTrial&&w.fx.some(f=>f.type==='gateFall'))
    assert.equal(e.weakUntil-e.weakAt,2.5)
    assert.equal(e.restUntil,e.weakUntil)
    assert.equal(w.phaseIndex,2)
    // Give the boss enough HP to survive passive attacks through recovery.
    e.hp=Math.floor(e.maxhp*.14)
    const end=[e.x,e.y]
    for(let i=0;i<149;i++)w.tick(1/60)
    assert.deepEqual([e.x,e.y],end)
    assert.equal(e.combo,null)
    gateStep(w,0)
    assert.equal(e.combo.name,'一剑三千')
    w.hit(e,e.maxhp,'#fff',{exact:true})
    assert.equal(w.mode,'won')
  }
})

test('天地一剑 outside the seal scales with existing sword scars, then allows the killing blow',()=>{
  const damage={
    easy:[40,48,56,64],medium:[45,54,63,72],
    hard:[50,60,70,80],extreme:[81,97,113,130]
  }
  for(const {id} of difficulties)for(const [stacks,loss] of damage[id].entries()){
    const w=gateBattle(id,2)
    // Keep the hero alive to measure the full hit at every scar count.
    w.hero.hp=w.hero.maxhp=150
    w.boss.hp=w.boss.maxhp*.14
    gateStep(w,8)
    assert.equal(w.marks[0].damage,id==='extreme'?38.4:32)
    w.hero.invincible=0
    w.scarCount=stacks
    w.scarEnd=w.time+w.difficulty.scarDuration
    reach(w,()=>w.gateSpent)
    assert.equal(w.hero.maxhp-w.hero.hp,loss,`${id}, ${stacks} scars`)
    assert.equal(w.swordScars,Math.min(stacks+1,3))
    w.hit(w.boss,w.boss.maxhp,'#fff',{exact:true})
    assert.equal(w.mode,'won')
  }
})
