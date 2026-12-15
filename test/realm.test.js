import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Realm,WAVE,RADIUS,skills,ultimates} from '../src/realm.js'
import {rankAt,ultimateDuration} from '../src/schools.js'

const step = 1/60
const right = {x:1,y:0}
function advance(realm,n,input){
  for(let i=0;i<n;i++)realm.tick(step,input)
}

test('each loadout starts with only its school attack and one ready ultimate',()=>{
  assert.deepEqual(ultimates.map(s=>s.name),['万剑归宗','冰封千里','不灭金身','血焰焚天'])
  for(const skill of ultimates){
    const events=[]
    const r=new Realm(id=>events.push(id),'altar',skill)
    assert.deepEqual(r.lv,skills.map((_,i)=>Number(i===0)))
    assert.equal(ultimates.find(u=>u.icon===skill.icon).name,skill.name)
    advance(r,90)
    assert.ok(events.includes({body:'impactFist',frost:'ice',phoenix:'claw',swords:'sword'}[skill.id]))
    assert.ok(!events.includes('bolt')&&!events.includes('ult'))
    assert.equal(r.hero.ult,0)
    r.cast('ult')
    r.cast('ult')
    assert.equal(events.filter(id=>id==='ult').length,1)
    assert.equal(r.hero.ult,skill.cooldown)
    assert.equal(r.hero.invincible,2.2)
    assert.equal(r.hurt(100),0)
    assert.equal(r.hero.dash,0)
    r.hit(r.foes.find(e=>e.hp>0),1000,'#ffffff')
    assert.equal(r.hero.ult,skill.cooldown-.13)
    r.xp=100
    advance(r,100)
    assert.equal(r.mode,'play')
    advance(r,300)
    assert.equal(r.mode,'choose')
    assert.ok(r.options.every(i=>i>0&&i<=10))
    r.choose(r.options[0])
    assert.equal(r.ultSkill,skill)
  }
})

test('the invincibility label follows ultimate protection, including the extended body finale',()=>{
  for(const skill of ultimates){
    const r=new Realm(undefined,'altar',skill)
    r.foes=[]
    r.spawnTimer=10
    if(skill.id==='body')r.level=rankAt(7)
    r.cast('dash')
    assert.ok(r.hero.invincible>0)
    assert.equal(r.hero.ultGuard,false)
    r.cast('ult')
    assert.equal(r.hero.ultGuard,true)
    advance(r,Math.round(ultimateDuration/step)-1)
    assert.equal(r.hero.ultGuard,true)
    advance(r,2)
    assert.equal(r.hero.ultGuard,skill.id==='body')
    advance(r,130)
    assert.equal(r.hero.ultGuard,false)
    r.cast('ult')
    assert.equal(r.hero.ultGuard,false)
  }
})

test('lightning can still be learned and paired after starting with the sword alone',()=>{
  const r=new Realm()
  r.mode='choose';r.options=[1];r.choose(1)
  advance(r,1)
  assert.equal(r.marks.filter(m=>m.kind==='bolt').length,2)
  assert.ok(!r.linked('guard'))
  r.mode='choose';r.options=[4];r.choose(4)
  assert.ok(r.linked('guard'))
  r.learn(1)
  r.cooldown[0]=0
  advance(r,1)
  assert.ok(r.shots.some(s=>s.charged))
})

test('the fixed ice field freezes newcomers, slows bosses, then releases survivors',()=>{
  const r=new Realm(undefined,'altar',ultimates.find(s=>s.id==='frost'))
  r.foes=[]
  r.spawn(4,0,180)
  r.spawn(5,Math.PI,320)
  const [elite,boss]=r.foes
  elite.hp=2000
  r.cooldown[0]=10
  r.cast('ult')
  advance(r,30,right)
  assert.equal(r.zones.find(z=>z.kind==='frost').x,0)
  assert.equal(elite.x,180)
  assert.ok(elite.frozen>0)
  assert.equal(boss.frozen,0)
  assert.ok(boss.cold>0&&boss.x>-320&&boss.x<-320+boss.speed*.3)
  advance(r,108)
  assert.ok(elite.hp<2000)
  r.spawn(1,Math.PI/2,300)
  const newcomer=r.foes.at(-1)
  advance(r,60)
  assert.ok(newcomer.frozen>0)
  assert.equal(newcomer.y,300)
  advance(r,111)
  assert.ok(!r.zones.some(z=>z.kind==='frost'))
  assert.equal(newcomer.frozen,0)
  assert.ok(newcomer.y<300)
})

test('phoenix heals once and burns around the moving hero, including during a dash',()=>{
  const r=new Realm(undefined,'altar',ultimates.find(s=>s.id==='phoenix'))
  r.foes=[]
  r.spawn(4,Math.PI,280)
  r.spawn(4,0,490)
  const [behind,ahead]=r.foes
  r.cooldown[0]=10
  r.hero.hp=40
  r.cast('ult')
  r.cast('ult')
  assert.equal(r.hero.hp,60)
  r.cast('dash',right)
  advance(r,45,right)
  assert.equal(behind.hp,behind.maxhp)
  assert.ok(ahead.hp<ahead.maxhp-50)
  assert.ok(!r.fx.some(f=>f.type==='rain'||f.type==='heaven'))
  assert.deepEqual(r.zones.map(z=>z.kind),['emberField'])
  assert.equal(r.fireDash,false)
})

test('movement, boundary, dash immunity and cooldown',()=>{
  const r=new Realm()
  r.cast('dash',right)
  r.hurt(10)
  assert.equal(r.hero.hp,100)
  advance(r,12)
  assert.ok(r.hero.x>155)
  const cd=r.hero.dash
  r.cast('dash',right)
  assert.equal(r.hero.dash,cd)
  advance(r,20)
  r.hurt(10)
  assert.equal(r.hero.hp,90)
  r.hero.x=RADIUS-1
  r.tick(step,right)
  assert.equal(r.hero.x,RADIUS)
})

test('each full bar advances immediately and the excess carries into the next one',()=>{
  const r=new Realm()
  for(const [level,threshold] of [[2,100],[3,120],[4,180]]){
    assert.equal(r.xpNeeded,threshold)
    r.xp=threshold-1
    r.gems=[{x:r.hero.x,y:r.hero.y,age:1,amount:6}]
    r.tick(step)
    assert.equal(r.level,level)
    if(level===4)break
    assert.equal(r.mode,'choose')
    assert.equal(r.xp,5)
    r.choose(r.options[0])
  }
  assert.equal(r.mode,'play')
  assert.equal(r.xp,0)
  assert.match(r.message,/圆满/)
})

test('breakthrough freezes the simulation, excludes capped skills, and budgets rerolls',()=>{
  const r=new Realm()
  r.xp=100
  r.time=8
  r.lv[2]=3
  r.tick(step)
  assert.equal(r.mode,'choose')
  advance(r,80,right)
  assert.equal(r.time,8+step)
  assert.equal(r.hero.x,0)
  for(let i=0;i<3;i++){
    assert.equal(new Set(r.options).size,3)
    assert.ok(!r.options.includes(2))
    const before=r.options
    r.rollChoices(true)
    assert.ok(r.options.every(s=>!before.includes(s)))
  }
  assert.equal(r.rerolls,0)
  const before=r.options
  r.rollChoices(true)
  assert.equal(before,r.options)
  const choice=r.options[0],lv=r.lv[choice]
  r.choose(choice)
  r.choose(choice)
  assert.equal(r.mode,'play')
  assert.equal(r.lv[choice],lv+1)
})

test('ultimate schedules the sword rain and final impact before offering upgrades',()=>{
  const events=[]
  const r=new Realm(id=>events.push(id))
  r.xp=100
  r.time=8
  r.cast('ult')
  r.cast('ult')
  advance(r,120)
  assert.equal(r.mode,'play')
  assert.ok(events.includes('rain'))
  assert.equal(events.filter(v=>v==='impact').length,1)
  assert.equal(events.filter(v=>v==='ult').length,1)
  advance(r,20)
  assert.equal(r.mode,'choose')
  assert.ok(r.kills>=9)
})

test('first-rank pair effects and second-rank sword lightning',()=>{
  const r=new Realm()
  r.learn(1);r.learn(1);r.chain(r.foes[0])
  assert.ok(r.fx.some(f=>f.type==='arc'))
  const fire=new Realm()
  fire.learn(2);fire.learn(3)
  fire.foes[0].cold=1
  fire.zone('lotus',fire.foes[0])
  fire.projectiles(step)
  assert.equal(fire.shots.filter(s=>s.kind==='ice').length,8)
  const vortex=new Realm()
  vortex.learn(4);vortex.learn(5)
  vortex.zone('vortex',vortex.hero)
  vortex.zones[0].age=3.599
  vortex.projectiles(step)
  assert.equal(vortex.fx.filter(f=>f.type==='rain').length,12)
})

test('survive three acts including nine waves, defeat the dragon, then start fresh',()=>{
  const r=new Realm()
  for(let n=1;n<=9;n++){
    r.level=Math.min(33,n*4)
    r.time=WAVE*n-step/2
    r.tick(step)
    for(let f=0;r.gathering&&f<30;f++)r.tick(step)
    assert.equal(r.stage,n)
    assert.equal(r.wave,Math.floor(n/3))
    assert.equal(Boolean(r.boss),n===9)
    if(r.mode==='choose')r.choose(r.options[0])
  }
  r.hit(r.boss,r.boss.hp*2,'#ffffff')
  assert.equal(r.mode,'won')
  const count=r.kills
  r.hurt(100)
  assert.equal(r.mode,'won')
  advance(r,100)
  assert.equal(r.kills,count)
  const fresh=new Realm()
  assert.equal(fresh.wave,0)
  assert.equal(fresh.kills,0)
  assert.equal(fresh.hero.ult,0)
})

test('lethal damage locks the defeat state',()=>{
  const r=new Realm()
  r.hurt(1000)
  advance(r,100)
  assert.equal(r.mode,'lost')
  assert.equal(r.hero.hp,0)
  assert.equal(r.time,0)
})
