import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Realm} from '../src/realm.js'
import {newBook,restoreBook,startRun,rankAt} from '../src/campaign.js'
import {schools} from '../src/schools.js'
import {regions,waves} from '../src/regions.js'
import {chapterDamage} from '../src/chapters.js'
import {fortunesFor} from '../src/fortunes.js'
import {fortuneHTML,resultHTML} from '../src/expedition-ui.js'

const bossRun=(index,skill='swords')=>({...startRun(newBook(),0,skill),index,leg:waves[index],
  level:rankAt(index),fortune:index?'both':null})
const scene=run=>new Realm(undefined,regions[run.index].id,undefined,run)

test('each school gets two distinct illustrated offers and both effects run independently',()=>{
  for(const {id} of schools)for(let i=1;i<10;i++){
    const r=bossRun(i,id),options=fortunesFor(r),w=scene(r)
    const cards=fortuneHTML({...r,fortune:null})
    assert.doesNotMatch(cards,/undefined|NaN/)
    assert.equal(cards.match(/data-act="fortune"/g).length,2)
    assert.equal(new Set(cards.match(/<i class="spell [^>]+>/g)).size,2)
    for(const [name] of options)assert.ok(w.hasFortune(name)&&cards.includes(name))
    if(w.swordPath)continue
    w.tick(1/60)
    assert.equal(w.timers.guardianArt,w.time+options[0][3])
    assert.equal(w.timers.guardianArt2,w.time+options[1][3])
  }
})

test('double fortune survives a saved boss retry but stays out of the permanent build',()=>{
  const book=newBook({cleared:regions.slice(0,9).map(r=>r.id)})
  book.checkpoint=bossRun(9)
  const run=restoreBook(JSON.parse(JSON.stringify(book)),{}).checkpoint
  for(const fortune of [0,1,'both']){
    const w=scene({...run,fortune})
    assert.equal(w.armor,fortune===1?0:45)
    assert.equal(chapterDamage(w,w.boss,100),fortune===0?100:115)
  }
  assert.equal(run.fortune,'both')
  assert.equal(run.build.fortune,undefined)
  const storm=scene(bossRun(8))
  assert.equal(storm.armor,35)
  assert.equal(storm.trial.saved,1)
  assert.equal(storm.run.bolts,0)
})

test('the defeat report pairs each boss with its health, last attack, and available actions',()=>{
  const button=(label,act)=>`<button data-act="${act}">${label}</button>`
  for(const [index,region] of regions.entries()){
    const w=scene(bossRun(index))
    w.boss.hp=Math.floor(w.boss.maxhp*.9)
    w.time=8
    w.hurt(999,w.boss,false,'orb')
    const {title,body,guardian}=resultHTML(w,newBook(),button)
    assert.ok(guardian)
    assert.equal(title,'修行受挫')
    assert.ok(body.includes(region.boss)&&body.includes('data-region="'+region.id+'"'))
    assert.match(body,/剩余气血 <b>90%<\/b>/)
    assert.match(body,/00:08/)
    for(const part of w.defeatTip.split(' · '))assert.ok(body.includes(part))
    for(const act of ['retry','restart','home'])assert.ok(body.includes('data-act="'+act+'"'))
    assert.doesNotMatch(body,/undefined|NaN/)
  }
})

test('lethal hits end waves and trials while innate survival absorbs one hit',()=>{
  for(const index of [0,8]){
    const w=scene({...bossRun(index),leg:0,fortune:null})
    w.hurt(999)
    assert.equal(w.mode,'lost')
  }
  for(const skill of ['swords','body','phoenix']){
    const r=bossRun(9,skill)
    if(skill==='swords')r.build.soul='life'
    const w=scene(r)
    w.hurt(999)
    assert.equal(w.mode,'play')
    w.hero.invincible=0
    w.hurt(999)
    assert.equal(w.mode,'lost')
  }
})
