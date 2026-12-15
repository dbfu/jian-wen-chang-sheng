import test from 'node:test'
import assert from 'node:assert/strict'
import {Realm,ultimates} from '../src/realm.js'
import {Painter} from '../src/paint.js'
import {atlasTiles} from '../src/brush.js'
import {Actors,releaseFlashes} from '../src/actors.js'

test('single-target selection preserves range, spawn order and lightning exclusions',()=>{
  const w=new Realm()
  const foe=(x,y,hp=1)=>({x,y,hp})
  const left=foe(-30,40),right=foe(50,0),edge=foe(670,0)
  w.foes=[foe(0,0,0),edge,left,right,foe(349,0)]
  assert.equal(w.closest(),left)
  assert.deepEqual(w.nearest(),[left,right,w.foes[4]])
  assert.equal(w.closest(right,308,[right,left]),w.foes[4])
  right.hp=left.hp=w.foes[4].hp=0
  assert.equal(w.closest(),undefined)
  assert.equal(w.closest({x:362,y:0},308),undefined)
})

test('cooldown ticks skip sorting and simultaneous sword casts share the ordered targets',()=>{
  const w=new Realm()
  w.learn(1)
  w.cooldown[0]=w.cooldown[1]=.1
  let sorts=0
  const nearest=w.nearest.bind(w)
  w.nearest=()=>{sorts++;return nearest()}
  for(let i=0;i<5;i++)w.spells(1/60)
  assert.equal(sorts,0)
  assert.ok(Number.isFinite(w.hero.motion.readyAt))
  w.spells(.02)
  assert.equal(sorts,1)
  assert.equal(w.shots[0].target,nearest()[0])
  assert.equal(w.marks[0].target,w.shots[0].target)
})

test('crowd bursts keep the newest 800 particles and recycle expired ones without duplicates',()=>{
  const w=new Realm()
  w.burst({x:1,y:2},'red',800,20)
  const originals=new Set(w.motes)
  assert.equal(originals.size,800)
  w.burst({x:3,y:4},'blue',11,40)
  assert.equal(w.motes.length,800)
  assert.equal(w.motes[788].color,'red')
  assert.equal(w.motes[789].color,'blue')
  assert.equal(new Set(w.motes).size,800)
  w.advanceEffects(1)
  assert.equal(w.motes.length,0)
  w.burst(w.hero,'gold',805,50)
  assert.equal(w.motes.length,800)
  assert.equal(new Set(w.motes).size,800)
  assert.ok(w.motes.every(p=>originals.has(p)&&p.age===0&&p.x===0&&p.y===0&&p.color==='gold'))
})

test('all projectiles keep the exact previous position, while ribbons keep 12 ordered points',()=>{
  for(const skill of ultimates){
    const w=new Realm(undefined,'altar',skill)
    w.foes=[]
    w.orb({type:2,x:110,y:0},0,'fire',120,10)
    w.ice(w.hero,0,20)
    w.volley([{x:620,y:0,hp:100,r:15}])
    const [orb,ice,sword]=w.shots,positions=[],swordPositions=[]
    for(let i=0;i<25;i++){
      const previous={x:orb.x,y:orb.y}
      positions.push({x:ice.x,y:ice.y})
      swordPositions.push({x:sword.x,y:sword.y})
      w.projectiles(1/60)
      assert.deepEqual(orb.trail,[previous])
      assert.deepEqual(ice.trail,positions.slice(skill.id==='frost'?-1:-12))
      assert.deepEqual(sword.trail,swordPositions.slice(-12))
    }
  }
})

test('skill atlas cells are copied once on demand at the original pixel size',t=>{
  const original=globalThis.document
  t.after(()=>{if(original)globalThis.document=original;else delete globalThis.document})
  const draws=[],sheet={}
  globalThis.document={createElement:()=>({
    getContext(){return {canvas:this,drawImage(...args){draws.push(args)}}}
  })}
  const tile=atlasTiles(sheet,{hit:[0,786,414,400],flame:[834,0,420,396]})
  assert.equal(draws.length,0)
  const hit=tile('hit')
  assert.equal(tile('hit'),hit)
  assert.deepEqual([hit.width,hit.height],[414,400])
  assert.deepEqual(draws,[[sheet,0,786,414,400,0,0,414,400]])
  tile.clear()
  assert.equal(hit.width,0)
  assert.notEqual(tile('hit'),hit)
  assert.equal(draws.length,2)
})

test('a shared hit flash is allocated on demand and released between battles, including same-time retries',t=>{
  const original=globalThis.document
  t.after(()=>{if(original)globalThis.document=original;else delete globalThis.document})
  const created=[]
  globalThis.document={createElement:()=>{
    const canvas={getContext:()=>({canvas,drawImage(){},fillRect(){}})}
    created.push(canvas)
    return canvas
  }}
  const c={save(){},restore(){},translate(){},drawImage(image){assert.ok(image.width)}}
  const actor=new Actors(c)
  const base={width:40,height:30}
  actor.rig={body:{base}}
  actor.time=3
  actor.flash=0
  actor.part('body')
  assert.equal(created.length,0)
  actor.flash=.4
  actor.shareFlash=true
  for(let n=0;n<2;n++){
    for(let j=0;j<4;j++)actor.part('body')
    assert.equal(created.length,2*(n+1))
    releaseFlashes(actor.rig)
    assert.ok(created.every(canvas=>!canvas.width&&!canvas.height))
    assert.equal(base.width,40)
  }
})

test('mirrored vignette covers odd and even backing sizes exactly once at native density',()=>{
  for(const [width,height] of [[2532,1170],[1179,2553],[1440,901]]){
    const tiles=[]
    let matrix
    const c={
      save(){},restore(){},
      setTransform(...args){matrix=args},
      drawImage(v,sx,sy,sw=v.width,sh=v.height,dx=0,dy=0,dw=sw,dh=sh){
        const [a,,,d,x,y]=matrix
        assert.equal(sw,dw)
        assert.equal(sh,dh)
        tiles.push([x+Math.min(0,a*dw),y+Math.min(0,d*dh),dw,dh])
      }
    }
    const w=Math.ceil(width/2),h=Math.ceil(height/2)
    Painter.prototype.drawVignette.call({canvas:{width,height},c,vignette:{width:w,height:h}})
    assert.deepEqual(tiles,[[0,0,w,h],[w,0,width-w,h],[0,h,w,height-h],[w,h,width-w,height-h]])
  }
})

test('an offscreen impact can be skipped but a crossing skill must still draw',()=>{
  const view=Object.create(Painter.prototype)
  view.cam={x:350,y:-100}
  view.halfWidth=300;view.halfHeight=500
  let draws=0
  view.c={
    save(){},restore(){},translate(){},rotate(){},fillRect(){},
    createLinearGradient(){return {addColorStop(){}}}
  }
  const from={x:-250,y:-100,r:24,age:.08,life:.29,color:'#ffcb61'}
  view.effect({...from,type:'cut'})
  assert.equal(draws,0)
  view.blade=()=>{draws++}
  view.effect({...from,type:'line',to:{x:850,y:-100}})
  assert.equal(draws,1)
})
