import test from 'node:test'
import assert from 'node:assert/strict'
import {Realm,realms} from '../src/realm.js'
import {regions,rewards} from '../src/regions.js'
import {newBook,startRun} from '../src/campaign.js'
import {promotionFor,advancePromotion} from '../src/breakthrough-art.js'
import {Sound} from '../src/audio.js'

test('only the first clear of a realm-raising chapter gets its own promotion scene',()=>{
  for(let index=0;index<regions.length;index++){
    const w={mode:'won',run:{index}}
    assert.equal(promotionFor(w,false),null)
    const fx=promotionFor(w,true)
    if(index>=8){
      assert.equal(fx,null)
      continue
    }
    assert.ok(fx.major&&fx.age===0&&fx.burst>0&&fx.burst<fx.duration)
    assert.equal(fx.stage,index+1)
    assert.ok(fx.duration-fx.burst>1.5&&fx.duration<=3)
    assert.equal(fx.title,realms[index+1])
    assert.equal(fx.title+' · '+fx.reward,rewards[index])
    const reduced=promotionFor(w,true,true)
    assert.equal(reduced.stage,fx.stage)
    assert.equal(reduced.title,fx.title)
    assert.ok(reduced.reduced&&reduced.duration<fx.duration)
  }
  assert.equal(promotionFor({mode:'lost',run:{index:0}},true),null)
})

test('boss promotions hold for 0.4 seconds and cue the burst once on the scene clock',()=>{
  for(const reduced of [false,true]){
    const fx=promotionFor({mode:'won',run:{index:0}},true,reduced)
    assert.equal(advancePromotion(fx,.38),false)
    assert.equal(fx.age,0)
    assert.equal(advancePromotion(fx,.05),false)
    assert.ok(Math.abs(fx.age-.03)<1e-7)
    assert.equal(advancePromotion(fx,fx.burst-.04),false)
    assert.equal(advancePromotion(fx,.02),true)
    assert.equal(advancePromotion(fx,.02),false)
  }
})

test('all eight breakthroughs have distinct sound cues that respect mute and effects settings',()=>{
  const sound=new Sound({sfx:true})
  sound.ctx={currentTime:0}
  const cues=new Set()
  for(let stage=1;stage<realms.length;stage++){
    const notes=[]
    sound.playTone=(...args)=>notes.push(args)
    sound.ctx.currentTime+=4
    sound.event('ascend',stage)
    assert.ok(notes.length>0)
    cues.add(JSON.stringify(notes))
  }
  assert.equal(cues.size,8)
  sound.playTone=()=>assert.fail('unexpected sound')
  sound.ctx.currentTime+=4
  sound.settings.mute=true
  sound.event('ascend',8)
  sound.settings={sfx:false}
  sound.event('ascend',2)
})

test('a short in-wave reveal keeps the original choices and combat time',()=>{
  const run=startRun(newBook(),0,'swords')
  let fx
  const w=new Realm(id=>{
    if(id==='level')fx=promotionFor(w,false)
  },'altar',undefined,run)
  w.time=12
  w.gems=[{x:0,y:0,age:1,amount:w.xpNeeded}]
  w.tick(1/60)
  assert.equal(fx.title,'养剑 · 中期')
  assert.ok(!fx.major&&fx.duration>0&&fx.duration<1)
  assert.equal(advancePromotion(fx,1/60),false)
  assert.equal(fx.age,1/60)
  const cards=w.options.slice(),time=w.time
  for(let i=0;i<fx.duration*60;i++)w.tick(1/60,{x:1,y:0})
  assert.equal(w.time,time)
  assert.deepEqual(w.options,cards)
  assert.ok(w.choose(cards[0]))
  assert.equal(w.mode,'play')
  assert.equal(w.choicesMade,1)
})
