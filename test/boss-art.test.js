import {test} from 'node:test'
import assert from 'node:assert/strict'
import {baseAssets,bossArt} from '../src/boss-art.js'
import {regions} from '../src/regions.js'
import {battlePixelRatio} from '../src/paint.js'
import {drawGuardian} from '../src/guardian-frames.js'
import {motionFor} from '../src/motion.js'
import config from '../vite.config.js'

const manifest=JSON.parse(config.plugins[0].transformIndexHtml('').find(t=>t.attrs.id==='asset-list').children)
const tomb=regions[3],gate=regions[9]
const rigsForTest=()=>({20:{sheet:{width:832}},50:{sheet:{width:2080}}})

test('the startup pack includes fallbacks but excludes large portraits, pose pages and arena upgrades',()=>{
  const base=baseAssets(manifest)
  const extra=Object.keys(manifest).filter(k=>!base[k])
  const expected=[]
  for(const r of regions){
    assert.ok(base[r.id],r.id)
    expected.push(r.id+'-portrait',r.id+'-map-4k',r.id+'-map-2k')
    if(!base[r.id+'-frames'])continue
    for(let i=0;i<(r===gate?3:1);i++)expected.push(r.id+'-poses-'+i)
  }
  assert.deepEqual(extra.sort(),expected.sort())
})

test('switching realms discards late decodes and closes only the previous textures',async()=>{
  const rigs=rigsForTest(),pending=[],released=[]
  const loader=bossArt(manifest,rigs,(url,signal)=>new Promise(resolve=>{
    pending.push({signal,finish:()=>resolve({url,close(){released.push(url)}})})
  }))
  const first=loader.select(tomb)
  const second=loader.select(tomb,{battle:true})
  assert.equal(pending.length,2)
  pending[0].finish()
  await first
  assert.ok(rigs[20].portrait)
  const third=loader.select(gate,{portrait:false,battle:true})
  assert.equal(pending.length,5)
  assert.ok(pending[1].signal.aborted)
  for(const p of pending.slice(1))p.finish()
  await Promise.all([second,third])
  assert.equal(released.length,2)
  assert.equal(rigs[20].pages,undefined)
  assert.equal(rigs[50].pages.length,3)
  assert.equal(rigs[50].portrait,undefined)
  loader.clear()
  assert.equal(released.length,5)
})

test('a failed optional download keeps the animated fallback and can retry',async()=>{
  const rigs=rigsForTest(),sheet=rigs[20].sheet
  let calls=0
  const loader=bossArt(manifest,rigs,async()=>{
    if(!calls++)throw new Error('offline')
    return {width:2048}
  })
  await loader.select(tomb,{portrait:false,battle:true})
  assert.equal(rigs[20].pages.length,0)
  assert.equal(rigs[20].sheet,sheet)
  await loader.select(tomb,{portrait:false,battle:true})
  assert.equal(rigs[20].pages[0].width,2048)
})

test('waves use the portrait alone, then reuse all HD poses at boss entry and release the flash on exit',async()=>{
  const rigs=rigsForTest(),loads=[],closed=[]
  const loader=bossArt(manifest,rigs,async url=>{
    loads.push(url)
    return {close:()=>closed.push(url)}
  })
  for(const region of [tomb,gate]){
    const rig=rigs[region.art+5]
    const start=loads.length
    await loader.select(region,{battle:false})
    assert.deepEqual(loads.slice(start),[manifest[region.id+'-portrait']])
    assert.ok(rig.portrait)
    assert.deepEqual(rig.pages,[])
    await loader.select(region,{battle:true})
    await loader.select(region,{battle:true,portrait:false})
    const count=region===gate?3:1
    assert.equal(rig.pages.length,count)
    assert.equal(loads.length,start+1+count)
    const canvas={width:512,height:512}
    rig.light={canvas}
    loader.clear()
    assert.equal(canvas.width,0)
    assert.equal(rig.light,undefined)
  }
  assert.deepEqual(closed,loads)
})

test('the first recoil uses frame 52 on both the third high-resolution page and the gate fallback',()=>{
  const u={skin:50,timer:3,seed:0}
  u.motion={...motionFor(u,1),castAt:1,releaseAt:1}
  const rig=rigsForTest()[50],page={width:2048},calls=[]
  const c={translate(){},drawImage(...args){calls.push(args)}}
  // Frame 52 starts the separate hit clip. Avoid rendering the glow in Node.
  u.motion.recoilAt=2
  drawGuardian(c,rig,u,2,0)
  rig.pages=[,,page]
  drawGuardian(c,rig,u,2,0)
  assert.deepEqual(calls[0],[rig.sheet,416,1040,208,208,-48,-48,608,608])
  assert.deepEqual(calls[1],[page,0,1536,512,512,-48,-48,608,608])
})

test('phone canvas uses native density in both orientations and large screens stay within budget',()=>{
  assert.equal(battlePixelRatio(390,844,3),3)
  assert.equal(battlePixelRatio(844,390,3),3)
  assert.equal(battlePixelRatio(1920,1080,1),1)
  for(const [w,h] of [[430,932],[1440,900],[2732,2048],[5120,1440]]){
    const ratio=battlePixelRatio(w,h,3)
    assert.ok(w*h*ratio*ratio<=(w<600?3000000:4147200)+1)
    assert.ok(Math.max(w,h)*ratio<=2880)
  }
})

test('the roc and leviathan reuse their portrait for combat joints and release them on exit',async()=>{
  const rigs={},decoded=[],built=[]
  const loader=bossArt(manifest,rigs,async url=>{
    decoded.push(url)
    return {url}
  })
  for(const r of [regions[5],regions[7]]){
    const rig={fromPortrait:img=>{built.push(img);return {body:img}}}
    rigs[r.art+5]=rig
    if(r===regions[5]){
      await loader.select(r)
      assert.equal(rig.hdParts,undefined)
    }
    await loader.select(r,{battle:true,portrait:false})
    assert.ok(rig.portrait)
    assert.equal(rig.hdParts.body,rig.portrait)
    await loader.select(r,{battle:true})
    loader.clear()
    assert.equal(rig.hdParts,undefined)
  }
  assert.equal(decoded.length,2)
  assert.equal(built.length,2)
})
