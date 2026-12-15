import test from 'node:test'
import assert from 'node:assert/strict'
import {startFrameLoop} from '../src/frame-loop.js'
import {Painter,battlePixelRatio} from '../src/paint.js'
import {mapArt} from '../src/map-art.js'
import {Realm} from '../src/realm.js'
import {practiceReplay} from '../src/practice.js'
import {rankAt} from '../src/campaign.js'
import {waves} from '../src/regions.js'

function webview(){
  const host=new EventTarget(),frames=new Map()
  let time=0,id=0,check
  return Object.assign(host,{
    document:new EventTarget(),
    performance:{now:()=>time},
    requestAnimationFrame(fn){frames.set(++id,fn);return id},
    cancelAnimationFrame(key){frames.delete(key)},
    setInterval(fn){check=fn},
    clearInterval(){check=null},
    wait(ms){time+=ms;check?.()},
    frames,
    take(){
      assert.equal(frames.size,1)
      const [key,fn]=frames.entries().next().value
      frames.delete(key)
      return ()=>fn(time)
    }
  })
}

test('losing a foreground callback replaces it once and a late callback cannot double-step',()=>{
  const host=webview(),times=[]
  const stop=startFrameLoop(t=>times.push(t),assert.fail,host)
  host.take()()
  const lost=host.take()
  host.wait(1500)
  lost()
  host.take()()
  assert.deepEqual(times,[0,1500])
  host.document.hidden=true
  host.take()()
  host.wait(4000)
  assert.equal(times.length,2)
  host.document.hidden=false
  host.document.dispatchEvent(new Event('visibilitychange'))
  host.dispatchEvent(new Event('pageshow'))
  host.take()()
  assert.deepEqual(times,[0,1500,5500])
  stop()
  host.wait(3000)
  host.dispatchEvent(new Event('pageshow'))
  assert.equal(host.frames.size,0)
})

test('even a failed recovery leaves the loop available to redraw after a retry',()=>{
  const host=webview(),errors=[]
  let calls=0
  const stop=startFrameLoop(()=>{
    if(!calls++)throw new Error('frame')
  },e=>errors.push(e.message),host)
  host.take()()
  host.take()()
  assert.deepEqual(errors,['frame'])
  assert.equal(calls,2)
  stop()
})

test('compact mode bounds the battle surface and uses the 2K sea even on high memory devices',async()=>{
  for(const [w,h] of [[948,427],[427,948],[1194,834]]){
    const ratio=battlePixelRatio(w,h,3,true)
    assert.ok(w*h*ratio**2<=1650001)
    assert.ok(Math.max(w,h)*ratio<=2048)
  }
  const maps=[],loads=[]
  const loader=mapArt({'tide-map-4k':'large','tide-map-2k':'compact'},maps,async url=>{
    loads.push(url)
    return url
  },true)
  await loader.select(7,{deviceMemory:8})
  assert.deepEqual(loads,['compact'])
  assert.equal(maps[7],'compact')
})

test('the third tide survives a failed draw at 00:31, keeps its combo and accepts input',t=>{
  let seed=47
  t.mock.method(Math,'random',()=>((seed=seed*16807%2147483647)/2147483647))
  t.mock.method(console,'warn',()=>{})
  const run=practiceReplay(7,'medium','phoenix',false)
  run.leg=waves[7]-1
  run.level=rankAt(7)+2
  run.hp=80
  Object.assign(run.build,{
    cards:[9,4,9,4,0,4,10,11],main:'phoenix-7',
    dan:'phoenix-drain',soul:'phoenix-siphon',fate:'phoenix-flame'
  })
  const game=new Realm(undefined,'tide',undefined,run)
  assert.ok(run.practice&&run.replay)
  assert.equal(game.wave,2)
  assert.equal(game.primary.name,'献身轮回')
  assert.deepEqual([0,9,4,10].map(i=>game.lv[i]),[2,2,3,1])
  for(let i=0;i<315;i++)game.tick(1/60)
  assert.equal(game.mode,'play')
  assert.equal(Math.ceil(36-game.time),31)
  const view=Object.create(Painter.prototype)
  const attempts=[],discarded=[]
  view.art={mapArt:{clear:()=>discarded.push('map')},bosses:{clear:()=>discarded.push('boss')},
    rigs:[],arcana:{iceTile:{clear(){}}},martial:{lightTile:{clear(){}}}}
  view.resize=()=>discarded.push('reset')
  view.draw=(w,settings,fraction,elapsed)=>{
    attempts.push([w.time,w.kills,w.hero.hp,fraction,elapsed])
    if(attempts.length===1)throw new Error('surface lost')
  }
  view.paint(game,{},.5,.02)
  assert.deepEqual(attempts[1],[...attempts[0].slice(0,-1),0])
  assert.deepEqual(discarded,['map','boss','reset'])
  assert.equal(view.compact,true)
  game.cast('dash',{x:1,y:0})
  game.cast('ult')
  for(let i=0;i<90;i++)game.tick(1/60,{x:1,y:0})
  assert.ok(game.hero.x>100&&game.ultTime>0&&game.stats.links>0)
  assert.equal(game.flowCycle,1)
  assert.ok(game.eliteIndex>0)
  assert.equal(Math.ceil(36-game.time),30)
})
