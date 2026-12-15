import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {build} from 'vite'
import config from '../vite.config.js'
import {regions} from '../src/regions.js'
import {createPreloader} from '../src/assets.js'

test('the built loading screen can paint with only the HTML response',async()=>{
  const {output}=await build({logLevel:'silent',build:{write:false}})
  const html=output.find(file=>file.fileName==='index.html').source
  assert.match(html,/<title>仙魔问道 · 修仙肉鸽<\/title>/)
  assert.match(html,/<h1>仙魔问道<\/h1>/)
  assert.match(html,/<div class="loading-title">仙魔问道<\/div>/)
  for(const id of ['loading','home'])assert.ok(html.includes('id="'+id+'" aria-label="仙魔问道"'))
  assert.doesNotMatch(html,/<link\b[^>]*rel="stylesheet"/)
  assert.doesNotMatch(html,/<link\b[^>]*home-title\.webp/)
  const css=html.match(/<style id="critical-css">([\s\S]*?)<\/style>/)[1]
  assert.match(css,/\.loading-track\s*\{/)
  assert.equal(css.match(/url\(data:image\/webp;base64,/g)?.length,2)
  assert.equal(css.match(/url\(data:font\/woff;base64,/g)?.length,2)
  assert.doesNotMatch(css,/url\((?!data:|#)/)
})

test('the start screen, maps, atlases, icons and fonts have content-versioned URLs',()=>{
  const tags=config.plugins.find(p=>p.name==='game-assets').transformIndexHtml('')
  const tag=tags.find(t=>t.attrs.id==='asset-list')
  const manifest=JSON.parse(tag.children)
  const required=['asura','asura-ink','asura-icons','arcana-ink-icons','arcana-bonus-icons','celestial','arcana-icons','arcana-ink','glacier-light','martial-icons','martial-arts','martial-light','vajra','hero-frost','hero-body','hero-phoenix','heaven','heaven-sky','spells','ultimates','spirits','legions','sovereigns',
    'combo-swords','combo-frost','combo-body','combo-phoenix','sword-arts','sword-boons',
    'home-title','portraits','enemy-light','landmarks','pilgrimage','difficulty','guardians','tomb-frames','mirror-frames','prison-frames','storm-frames','gate-frames',...regions.map(region=>region.id),'seal','ma-shan-zheng','noto-serif-sc']
  assert.ok(!manifest.ink,'archived title art should stay out of the game')
  const floors=new Map()
  for(const {id} of regions){
    floors.set(id+'-map-2k',2048)
    floors.set(id+'-map-4k',4096)
  }
  required.push(...floors.keys())
  for(const name of required){
    assert.ok(manifest[name],name)
    const [path,version]=manifest[name].split('?v=')
    const data=readFileSync(new URL('../public/'+path,import.meta.url))
    assert.equal(version,createHash('sha256').update(data).digest('hex').slice(0,16))
    if(floors.has(name)){
      // The opaque floor exports are simple lossy WebP files. VP8 stores
      // the frame dimensions in the lower 14 bits of each size field.
      assert.equal(data.toString('ascii',8,16),'WEBPVP8 ',name)
      assert.equal(data.readUInt16LE(26)&0x3fff,floors.get(name),name)
      assert.equal(data.readUInt16LE(28)&0x3fff,floors.get(name),name)
    }
  }
})

test('progress waits for every asset and subsequent loads reuse decoded objects',async()=>{
  let finish
  const slow=new Promise(resolve=>{finish=resolve})
  const progress=[],calls=[]
  const load=createPreloader({map:'map.webp',font:'text.woff'},async name=>{
    calls.push(name)
    if(name==='map')await slow
    return {name}
  })
  const ready=load(value=>progress.push(value))
  await Promise.resolve()
  assert.deepEqual(progress,[0,.5])
  finish()
  const assets=await ready
  assert.deepEqual(progress,[0,.5,1])
  const again=await load(()=>{})
  assert.equal(again.map,assets.map)
  assert.equal(again.font,assets.font)
  assert.deepEqual(calls,['map','font'])
})

test('slow downloads leave later assets queued until a slot opens',async()=>{
  const names=['a','b','c','d','e','f','home-title','heaven-sky']
  const started=[],release=[]
  const load=createPreloader(Object.fromEntries(names.map(name=>[name,name+'.webp'])),name=>{
    started.push(name)
    return new Promise(resolve=>release.push(()=>resolve(name)))
  })
  const ready=load(()=>{})
  assert.deepEqual(started,['home-title','heaven-sky','a','b'])
  for(let i=0;i<names.length;i++){
    release[i]()
    await Promise.resolve()
    assert.equal(started.length,Math.min(5+i,names.length))
  }
  assert.deepEqual(Object.keys(await ready).sort(),names.sort())
})

test('a retry skips successful assets and bypasses the failed cached response',async()=>{
  const calls=[],progress=[]
  const load=createPreloader({a:'a.webp',b:'b.webp'},async (name,url,retry)=>{
    calls.push([url,retry])
    if(name==='a'&&!retry)throw new Error('decode failed')
    return name
  })
  await assert.rejects(load(value=>progress.push(value)),/decode failed/)
  assert.deepEqual(progress,[0,.5])
  assert.deepEqual(await load(value=>progress.push(value)),{a:'a',b:'b'})
  assert.deepEqual(progress,[0,.5,.5,1])
  assert.deepEqual(calls,[['a.webp',false],['b.webp',false],['a.webp',true]])
})
