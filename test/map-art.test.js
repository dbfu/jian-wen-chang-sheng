import test from 'node:test'
import assert from 'node:assert/strict'
import {mapArt} from '../src/map-art.js'
import {prepareMap} from '../src/map-entry.js'

const files={'altar-map-4k':'large','altar-map-2k':'compact'}
const device={deviceMemory:8}

test('the active map is shared across waves and only its upgrade is closed on exit',async()=>{
  const maps=['altar','frost'],calls=[]
  const hd={close:()=>calls.push('closed')}
  const loader=mapArt(files,maps,async url=>{calls.push(url);return hd})
  const ready=loader.select(0,device)
  assert.equal(maps[0],'altar')
  assert.equal(loader.select(0,device),ready)
  assert.ok(await ready)
  assert.equal(maps[0],hd)
  await loader.select(0,device)
  assert.equal(await loader.select(1,device),false)
  loader.clear()
  assert.deepEqual(maps,['altar','frost'])
  assert.deepEqual(calls,['large','closed'])
})

test('compact devices load 2K directly without decoding a 4K image first',async()=>{
  for(const info of [{deviceMemory:4},{connection:{saveData:true}}]){
    const maps=['base'],calls=[]
    const loader=mapArt(files,maps,async url=>{calls.push(url);return url})
    await loader.select(0,info)
    assert.deepEqual(calls,['compact'])
    assert.equal(maps[0],'compact')
    loader.clear()
    assert.equal(maps[0],'base')
  }
})

test('a failed upgrade keeps the base, allows a retry and falls back from 4K to 2K',async()=>{
  const maps=['base'],calls=[]
  const loader=mapArt(files,maps,async url=>{
    calls.push(url)
    if(calls.length<4)throw Error('unavailable')
    return url
  })
  assert.equal(await loader.select(0,device),false)
  assert.equal(maps[0],'base')
  assert.ok(await loader.select(0,device))
  assert.equal(maps[0],'compact')
  assert.deepEqual(calls,['large','compact','large','compact'])
})

test('an abandoned request cannot start a fallback or replace a later visit to the same map',async()=>{
  for(const success of [true,false]){
    const maps=['base'],pending=[],released=[]
    const loader=mapArt(files,maps,(url,signal)=>new Promise((resolve,reject)=>{
      pending.push({signal,resolve,reject})
    }))
    const first=loader.select(0,device)
    loader.clear()
    assert.ok(pending[0].signal.aborted)
    const second=loader.select(0,device)
    pending[1].resolve('new')
    await second
    if(success)pending[0].resolve({close:()=>released.push('old')})
    else pending[0].reject(Error('aborted'))
    assert.equal(await first,false)
    assert.deepEqual(released,success?['old']:[])
    assert.equal(maps[0],'new')
    assert.equal(pending.length,2)
  }
})

test('entry waits for both the guardian and the floor in either order before revealing the battle',async()=>{
  for(const first of ['mapArt','bosses']){
    const progress=[],finish={}
    const group=name=>({select:()=>new Promise(resolve=>{finish[name]=resolve})})
    const art={mapArt:group('mapArt'),bosses:group('bosses')}
    const ready=prepareMap(art,0,(label,n)=>progress.push([label,n]))
    finish[first]()
    await Promise.resolve()
    assert.deepEqual(progress,[['正在加载地图',0],[first==='bosses'?'正在加载地图':'正在加载首领',33]])
    finish[first==='mapArt'?'bosses':'mapArt']()
    await ready
    assert.deepEqual(progress.at(-1),['正在准备战场',67])
  }
})

test('an entry timeout discards only the pending upgrade and ignores late progress',async()=>{
  const maps=['base'],closed=[],progress=[]
  let finish
  const art={
    mapArt:mapArt(files,maps,()=>new Promise(resolve=>{finish=resolve})),
    bosses:{select:async()=>{},clear:()=>closed.push('boss')}
  }
  await prepareMap(art,0,(_,n)=>progress.push(n),1)
  finish({close:()=>closed.push('late map')})
  await new Promise(resolve=>setImmediate(resolve))
  assert.deepEqual(closed,['late map'])
  assert.deepEqual(maps,['base'])
  assert.deepEqual(progress,[0,33])
})
