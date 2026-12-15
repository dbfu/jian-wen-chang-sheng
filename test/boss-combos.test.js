import test from 'node:test'
import assert from 'node:assert/strict'
import {Realm} from '../src/realm.js'
import {regions,waves,inDanger,windCover} from '../src/regions.js'
import {resolveDanger} from '../src/encounters.js'
import {newBook,startRun} from '../src/campaign.js'
import {point,dist,onLine,RADIUS} from '../src/geometry.js'
import {difficulties} from '../src/difficulty.js'
import {warningProgress} from '../src/danger-art.js'

const right={x:1,y:0},up={x:0,y:1},still={x:0,y:0}
function battle(i,id='easy',turn=1,hp=.4){
  const run={...startRun(newBook({},id),0,'swords'),index:i,leg:waves[i]}
  const w=new Realm(undefined,regions[i].id,undefined,run)
  w.cooldown.fill(Infinity)
  w.packTimer=Infinity
  Object.assign(w.boss,{timer:0,x:-300,y:0,salvo:turn,speed:0,hp:w.boss.maxhp*hp})
  return w
}
// Use the live combat clock and isolate the ground strikes from stray orbs.
function until(w,condition,input=still){
  for(let f=0;f<480;f++){
    if(condition())return
    w.shots=[]
    w.tick(1/60,input)
  }
  assert.fail(w.region.boss+' stalled at '+w.time+' / '+w.boss.combo?.label)
}
const step=(w,n,input)=>until(w,()=>w.boss.combo?.step===n,input)
const finish=(w,input)=>until(w,()=>w.boss.restUntil>w.time,input)

test('both rotations tighten from 朱雀 to 雷麟, adding a finisher at half health in every difficulty',()=>{
  for(const {id} of difficulties)for(const turn of [0,1])for(const hp of [1,.5]){
    let previous=Infinity
    for(let i=2;i<=8;i++){
      const w=battle(i,id,turn,hp),b=w.boss
      w.hero.invincible=30
      w.fortune=undefined
      if(i===3||i===7)w.stones=[] // Test the whole chain without a successful bait.
      step(w,1)
      const count=[3,3,4,4,5,5,6][i-2]+Number(hp===.5)
      assert.equal(b.combo.count,count)
      assert.equal(b.combo.alternate,turn===1)
      const delay=w.marks.find(m=>m.fromBoss).duration
      assert.ok(delay<previous,w.region.boss+' / '+id)
      previous=delay
      for(let n=2;n<count;n++)step(w,n)
      finish(w)
      assert.equal(b.salvo,turn+1)
      assert.equal(b.combo,null)
      assert.ok(!w.marks.some(m=>m.fromBoss))
    }
  }
})

test('守门剑仙 alternates six patterns independently of the beast combo schedule',()=>{
  for(const {id} of difficulties)for(const turn of [0,1])for(const form of [0,1,2]){
    const w=battle(9,id,turn,[1,.6,.3][form])
    w.form=form
    w.hero.invincible=10
    until(w,()=>w.boss.salvo===turn+1)
    assert.equal(w.boss.combo.count,6+form)
    assert.equal(w.boss.combo.name,[['游龙逐月','万剑穿云'],['冰火两仪','霜焰囚笼'],['一剑三千','镜花水月']][form][turn])
    for(let i=1;i<6+form;i++)step(w,i)
    finish(w)
    assert.equal(w.boss.combo,null)
    assert.ok(w.boss.restUntil>w.time)
  }
})

test('赤龙 teaches breath first, then catches running, camping and a late straight escape',()=>{
  for(const {id} of difficulties){
    const first=battle(0,id,0)
    first.tick(1/60)
    assert.equal(first.boss.combo,null)
    assert.ok(first.shots.length>0)
    for(const react of [false,true]){
      const w=battle(0,id)
      step(w,1,right)
      const h=w.hero,hp=h.hp,ring=w.marks[0]
      assert.equal(ring.kind,'ring')
      step(w,2,react?still:right)
      assert.equal(h.hp===hp,react)
      assert.equal(dist(w.marks[0],ring),0)
      step(w,3,react?up:still)
      const chase=w.marks[0]
      if(react){
        assert.ok(chase.y>h.y)
        finish(w,right)
        assert.equal(h.hp,hp)
      }
    }
    const w=battle(0,id)
    step(w,1,right)
    const hp=w.hero.hp
    step(w,3,still)
    assert.ok(w.hero.hp<hp)
  }
})

test('crossing half health mid-combo does not insert a hit or consume the recovery window',()=>{
  const w=battle(0,'medium',1,.51),e=w.boss
  step(w,1,right)
  e.hp=1;e.speed=90
  step(w,2)
  finish(w,up)
  const x=e.x,y=e.y
  for(let f=0;f<30;f++)w.tick(1/60)
  assert.equal(e.combo,null)
  assert.equal(e.salvo,2)
  assert.equal(dist(e,{x,y}),0)
  assert.equal(w.marks.length,0)
})

test('天狐 locks each running axis once, allowing a lateral turn, diagonal and stop even while chilled',()=>{
  for(const {id} of difficulties){
    const w=battle(1,id,0)
    step(w,1,right)
    const path=w.marks[0],hp=w.hero.hp
    assert.equal(path.a,0)
    assert.ok(inDanger(path,point(w.hero,0,140)))
    w.hero.chill=2
    step(w,2,up)
    assert.equal(path.a,0)
    assert.equal(w.marks[0].a,Math.PI/2)
    step(w,3,{x:1,y:1})
    assert.equal(w.marks[0].kind,'ring')
    finish(w)
    assert.equal(w.hero.hp,hp)
  }
})

test('霜月双影 catches an uninterrupted run, but a stop, sidestep and walk through the gap cost no HP',()=>{
  for(const {id} of difficulties){
    const run=battle(1,id)
    step(run,2,right)
    assert.ok(run.hero.hp<run.hero.maxhp,id)
    assert.ok(!run.boss.charge)

    const w=battle(1,id),h=w.hero
    step(w,1,right)
    const first=w.marks[0]
    assert.equal(w.marks.length,1)
    assert.ok(first.phantom&&first.x>h.x)
    assert.equal(first.a,Math.PI/2)
    // Allow 0.2 seconds to respond after the warning actually appears.
    const respond=(m,input)=>{
      until(w,()=>warningProgress(m,'frost')!==null,input)
      for(let f=0;f<12;f++)w.tick(1/60,input)
    }
    respond(first,right)
    const stop=h.x
    step(w,2)
    assert.ok(!inDanger(first,h))
    const back=w.marks[0]
    assert.equal(back.x,stop)
    assert.equal(back.a,first.a-Math.PI/2)
    assert.ok(inDanger(back,h))
    assert.equal(w.foes.length,1)
    h.chill=2
    respond(back,still)
    step(w,3,up)
    assert.equal(back.y,0)
    const prison=w.marks[0]
    assert.equal(prison.kind,'gap')
    assert.ok(inDanger(prison,h))
    assert.ok(inDanger(prison,point(h,prison.a+Math.PI,95)))
    if(id==='extreme'){
      assert.equal(first.warningTime,.5)
      assert.equal(back.warningTime,.5)
      assert.equal(prison.warningTime,.75)
    }
    respond(prison,still)
    finish(w,point(still,prison.a,1))
    assert.equal(h.hp,h.maxhp,id)
    assert.equal(h.dash,0)
    assert.ok(!w.boss.charge)
    assert.equal(w.marks.length+w.tasks.length,0)
  }
})

test('天狐 alternates openers, commits to the phase at launch and drops both shades on defeat',()=>{
  const w=battle(1,'extreme',0,.51),b=w.boss
  w.hero.invincible=30
  step(w,1,right)
  assert.equal(b.combo.name,'九尾封途')
  finish(w)
  until(w,()=>b.salvo===2)
  assert.equal(b.combo.name,'霜月双影')
  b.hp=b.maxhp/2
  step(w,1)
  assert.equal(b.combo.count,3)
  assert.equal(dist(w.marks[0],w.hero),0)
  const t=w.time,m=w.marks[0],delay=m.delay
  w.mode='countdown'
  w.tick(2)
  assert.equal(w.time,t)
  assert.equal(m.delay,delay)
  w.mode='play'
  finish(w)
  until(w,()=>b.salvo===3)
  assert.equal(b.combo.count,4)
  assert.equal(b.combo.name,'九尾封途')
  assert.equal(w.shots.length,15)
  finish(w)
  until(w,()=>b.salvo===4)
  step(w,1)
  assert.ok(w.marks[0].phantom)
  w.hit(b,b.maxhp,'#fff',{exact:true})
  assert.equal(b.combo,null)
  assert.equal(w.mode,'won')
  assert.equal(w.marks.length,0)
})

const walk=a=>point(still,a,1)
test('朱雀 waits for both dives, then changes the safe corridor into the burning lane',()=>{
  for(const {id} of difficulties){
    const w=battle(2,id,0),b=w.boss
    w.hero.invincible=10
    step(w,1,up)
    const dive=w.marks[0]
    assert.equal(dive.kind,'swoop')
    assert.ok(!b.charge&&b.x>0)
    const end=point(dive,dive.a,dive.length)
    step(w,2,right)
    assert.ok(dist(b,end)<1e-5)
    assert.ok(!b.charge)
    assert.equal(w.marks[0].kind,'ring')
    step(w,3)
    assert.equal(w.marks[0].kind,'blast')
    finish(w,right)

    const wings=battle(2,id)
    wings.hero.invincible=5
    step(wings,1)
    wings.hero.invincible=0
    const h=wings.hero,hp=h.hp
    const pair=wings.marks
    assert.equal(pair.length,2)
    assert.ok(pair.every(m=>m.noChill&&!inDanger(m,h)))
    assert.ok(pair.some(m=>inDanger(m,point(h,Math.PI/2,140))))
    step(wings,2,right)
    assert.ok(inDanger(wings.marks[0],h))
    step(wings,3,up)
    assert.ok(wings.marks[0].y>h.y)
    finish(wings,right)
    assert.equal(h.hp,hp)
  }
})

test('白虎 leaves a walking lane between claws and turns the old sword cross through half a sector',()=>{
  for(const {id} of difficulties){
    const w=battle(3,id,0)
    w.stones=[]
    w.hero.invincible=10
    step(w,1,up)
    const claws=w.marks
    assert.equal(claws.length,3)
    assert.ok(claws.every(m=>m.cover))
    assert.ok(claws.every(m=>!inDanger(m,point(w.hero,m.a+Math.PI/2,73))))
    step(w,2)
    assert.equal(w.marks[0].a,claws[0].a+Math.PI/2)
    step(w,3)
    assert.equal(w.marks[0].kind,'swoop')
    finish(w)
    assert.ok(!w.boss.charge)
    const v=battle(3,id)
    v.stones=[]
    v.hero.invincible=10
    step(v,2)
    const cross=v.marks[0],exit=point(cross,cross.a+Math.PI/4,115)
    assert.ok(!inDanger(cross,exit))
    step(v,3)
    assert.ok(inDanger(v.marks[0],exit))
    assert.ok(!inDanger(v.marks[0],point(cross,cross.a,115)))
  }
})

test('剑冢回锋 breaks off on a successful bait, including the late pounce',()=>{
  const w=battle(3,'extreme')
  w.hero.invincible=12
  const rock={x:-155,y:0,hp:1}
  w.stones=[rock]
  step(w,1)
  until(w,()=>w.boss.stun>0)
  assert.equal(rock.hp,0)
  assert.equal(w.boss.combo,null)
  assert.equal(w.marks.length,0)
  assert.equal(w.tasks.length,0)
})

test('镜花迷踪 leaves a real path at the blue butterfly and recalls old locations only once',()=>{
  for(const {id} of difficulties)for(const turn of [0,1]){
    const w=battle(4,id,turn),e=w.boss
    w.hero.invincible=20
    step(w,turn?1:2,right)
    const petals=w.marks,guide=petals.find(m=>m.guide).guide
    assert.equal(petals.length,3)
    assert.ok(petals.every(m=>m.echo&&!inDanger(m,guide)))
    const origin=e.combo.origin
    step(w,turn?2:3,walk(e.combo.a))
    const last=e.combo.last
    assert.ok(dist(last,guide)<100)
    step(w,4,up)
    assert.ok(w.marks.some(m=>dist(m,last)===0))
    assert.ok(w.marks.some(m=>dist(m,origin)===0))
    assert.ok(w.marks.every(m=>m.echo))
    finish(w)
  }
})

test('澄心 preserves the extra half second on every new mirror lock',()=>{
  for(const turn of [0,1]){
    const w=battle(4,'extreme',turn)
    w.fortune='澄心'
    w.hero.invincible=20
    for(let i=1;i<=4;i++){
      step(w,i)
      for(const m of w.marks){
        assert.equal(m.warningTime,1)
        assert.ok(Math.abs(m.duration-(44/60+.5))<1e-7)
      }
    }
  }
})

test('大鹏 keeps the announced wind until impact and lets both blades pass through intact shelter',()=>{
  for(const {id} of difficulties){
    const w=battle(5,id,0)
    w.hero.invincible=40
    step(w,1)
    w.flowOffset=(w.tier?5:6)-w.time-w.marks[0].duration-.12
    step(w,2)
    const m=w.marks[0],angle=w.flowAngle
    assert.ok(m.windBlade&&m.noChill)
    assert.ok(w.windHold>w.time)
    step(w,3)
    assert.equal(w.flowAngle,angle)
    const p=windCover(w.stones[0],angle)
    Object.assign(w.hero,p)
    w.hero.invincible=0
    const hp=w.hero.hp
    resolveDanger(w,{...m,...p})
    assert.equal(w.hero.hp,hp)
    step(w,4)
    assert.ok(w.marks[0].opening!==undefined)
    finish(w)
    assert.equal(w.hero.hp,hp)
  }
})
test('千羽归巢 sends real feathers along both flanks before closing the centre',()=>{
  for(const {id} of difficulties){
    const w=battle(5,id)
    w.hero.invincible=20
    step(w,1)
    const c=w.boss.combo
    assert.equal(w.shots.length,4)
    assert.ok(w.shots.every(s=>s.a===c.a&&s.element==='feather'))
    assert.ok(w.marks.every(m=>m.windBlade&&!inDanger(m,c.origin)))
    step(w,2,walk(c.a))
    assert.ok(inDanger(w.marks[0],w.hero))
    assert.equal(w.marks[0].a,c.a)
    step(w,3,walk(c.a+Math.PI/2))
    assert.equal(w.marks[0].a,w.flowAngle+Math.PI/2)
  }
})

test('玄武 drops the matching chain when a gate closes, then opens the outer ring toward the seal',()=>{
  for(const {id} of difficulties)for(const role of [1,2]){
    const w=battle(6,id,0)
    w.hero.invincible=40
    step(w,1)
    assert.deepEqual(w.marks.map(m=>m.gate),[1,2])
    const gate=w.gates[role-1]
    Object.assign(w.hero,{x:gate.x,y:gate.y})
    gate.hold=.99
    w.tick(1/60)
    assert.equal(w.seal,role)
    assert.deepEqual(w.marks.map(m=>m.gate),[3-role])
    step(w,2,up)
    const [core,outer]=w.marks
    const exit=point(outer,outer.opening,outer.r)
    assert.equal(inDanger(outer,exit),false)
    assert.ok(dist(exit,gate)<dist(outer,gate))
    const safe=point(core,0,80)
    assert.ok(!inDanger(core,safe)&&!inDanger(outer,safe))
    step(w,3)
    assert.ok(inDanger(w.marks[0],safe))
    assert.ok(!inDanger(w.marks[0],core))
    step(w,4)
    step(w,5,right)
    assert.equal(w.marks.length,2)
    assert.equal(w.boss.combo.count,6)
    finish(w)
  }
})

test('玄甲围狱 has an escape even when both gates are still active',()=>{
  const w=battle(6,'extreme',1,.8)
  w.hero.invincible=20
  step(w,1)
  assert.equal(w.marks[0].kind,'cross')
  step(w,2,right)
  assert.ok(w.marks[0].x>w.hero.x)
  step(w,3,up)
  assert.equal(w.marks.length,2)
  assert.ok(Array.from({length:24},(_,j)=>point(w.hero,j*Math.PI/12,90))
    .some(p=>w.marks.every(m=>!inDanger(m,p))))
  step(w,4)
  assert.equal(w.boss.combo.count,5)
  assert.ok(w.marks.some(m=>m.kind==='ring'))
  finish(w)
})

test('玄鲲 finishes the original swallow before changing the tide and leaves two walkable exits while chilled',()=>{
  for(const {id} of difficulties)for(const turn of [0,1]){
    const w=battle(7,id,turn)
    w.stones=[]
    w.hero.invincible=20
    if(!turn){
      until(w,()=>w.marks.some(m=>m.kind==='gap'))
      assert.equal(w.boss.combo.step,0)
      assert.equal(w.boss.swallow,null)
    }
    const n=turn?3:2
    step(w,n-1)
    Object.assign(w.hero,{x:640,y:0})
    step(w,n)
    const cycle=w.flowCycle
    assert.ok(w.turnTide>w.time)
    w.hero.invincible=0
    w.hero.chill=3
    for(let j=0;j<2;j++){
      const gap=w.marks[0]
      assert.equal(gap.kind,'gap')
      assert.ok(inDanger(gap,w.hero))
      assert.ok(!inDanger(gap,point(gap,gap.a,90)))
      const saved=gap.a
      for(let f=0;f<15;f++)w.tick(1/60)
      step(w,n+j+1,walk(gap.a))
      assert.equal(gap.a,saved)
      assert.equal(w.flowCycle,cycle+1)
      assert.equal(w.hero.hp,w.hero.maxhp,id)
      assert.equal(w.hero.dash,0)
    }
    assert.ok(!w.turnTide)
    if(!turn)assert.equal(w.marks.length,2)
  }
})

test('the second 玄鲲 dive is interruptible and respects 惊涛',()=>{
  const w=battle(7,'extreme',1)
  w.hero.invincible=20
  w.fortune='惊涛'
  step(w,2)
  const lane=w.marks[0]
  w.stones=[{...point(lane,lane.a,-lane.length+120),hp:1}]
  until(w,()=>w.boss.stun>0)
  assert.ok(w.boss.stun>3.5)
  assert.equal(w.boss.combo,null)
  assert.ok(!w.turnTide&&!w.boss.charge&&!w.boss.swallow)
  assert.equal(w.marks.length+w.tasks.length,0)
})

test('九霄雷麟 rotates the wheel into old safe lanes and offers a connected walk through every star',()=>{
  for(const {id} of difficulties)for(const turn of [0,1]){
    const w=battle(8,id,turn)
    w.hero.invincible=20
    const b=w.boss
    if(!turn){
      step(w,2)
      assert.equal(w.marks.length,2)
      const [cross]=w.marks
      const pocket=point(cross,cross.a+Math.PI/8,93)
      assert.ok(w.marks.every(m=>!inDanger(m,pocket)))
      step(w,3)
      assert.ok(w.marks.some(m=>inDanger(m,pocket)))
      assert.ok(w.marks.every(m=>!inDanger(m,point(cross,cross.a,93))))
    }else{
      step(w,1)
      const pocket=point(w.hero,0,85)
      assert.ok(w.marks.every(m=>!inDanger(m,pocket)))
      step(w,2)
      assert.ok(inDanger(w.marks[0],pocket))
      step(w,3)
      assert.equal(w.marks.length,3)
      step(w,4)
      assert.equal(w.marks[0].kind,'gap')
      step(w,5)
    }
    w.hero.x=795
    step(w,turn?6:4)
    const saved=w.trial.saved
    const route=w.marks[0].route
    assert.equal(b.combo.count,7)
    assert.equal(route.length,turn?1:3)
    w.hero.invincible=0
    for(const [j,p] of route.entries()){
      assert.equal(w.marks[0].refuge,p)
      assert.equal(w.marks[0].pulse,j)
      assert.ok(dist(still,p)<810&&dist(p,b)>70)
      assert.ok(!inDanger(w.marks[0],p))
      const active=w.marks[0]
      assert.ok(warningProgress(active,'storm')!==null)
      for(let f=0;f<12;f++)w.tick(1/60)
      while(w.marks.includes(active)){
        const d=dist(p,w.hero)
        w.tick(1/60,d<3?still:{x:(p.x-w.hero.x)/d,y:(p.y-w.hero.y)/d})
      }
      assert.equal(w.hero.hp,w.hero.maxhp,id)
    }
    assert.equal(b.combo,null)
    assert.ok(b.restUntil>w.time)
    assert.equal(w.trial.saved,saved)
    assert.ok(w.fx.some(f=>f.type==='skyfall'))
  }
})

test('金印 routes keep the walk clear of 雷麟 when the hero is pinned against the arena rim',()=>{
  for(const {id} of difficulties)for(const separation of [70,85,110]){
    const w=battle(8,id,0),b=w.boss
    w.hero.invincible=20
    step(w,3)
    Object.assign(w.hero,{x:RADIUS,y:0})
    Object.assign(b,point(w.hero,Math.PI,separation))
    step(w,4)
    let from=w.hero
    for(const to of w.marks[0].route){
      assert.ok(dist(still,to)<=RADIUS)
      assert.ok(!onLine(b,from,to,b.r+14))
      from=to
    }
  }
})

test('missing a boss seal only damages the hero and does not consume the trial counter',()=>{
  const w=battle(8,'extreme',1)
  w.hero.invincible=20
  step(w,6)
  const saved=w.trial.saved
  w.hero.invincible=0
  finish(w)
  assert.ok(w.hero.hp<w.hero.maxhp)
  assert.equal(w.trial.saved,saved)
})
