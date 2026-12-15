import {test} from 'node:test'
import assert from 'node:assert/strict'
import {pageBounds} from '../src/panel-pages.js'
import {loadoutGrid,spell,libraryBody,guideText} from '../src/manual.js'
import {tradition} from '../src/traditions.js'
import {buildState,freshBuild} from '../src/campaign.js'
import {schools} from '../src/schools.js'

const item=(offsetTop,offsetHeight)=>({offsetTop,offsetHeight})

test('pagination fits complete rows, including the tallest cell and gaps',()=>{
  const cards=[item(80,40),item(130,28),item(130,55),item(195,40),item(195,32)]
  assert.deepEqual(pageBounds(cards,105),[0,3,5])
  assert.deepEqual(pageBounds(cards,104),[0,1,3,5])
  assert.deepEqual(pageBounds(cards,155),[0,5])
})

test('a single oversized row gets its own page and never creates an empty one',()=>{
  const cards=[item(25,105),item(25,30),item(140,25),item(175,25)]
  assert.deepEqual(pageBounds(cards,60),[0,2,4])
})

test('the pause and build grids pair each icon with its name and rank or type',()=>{
  for(const school of schools){
    const state=buildState({...freshBuild(school.id),cards:[2,2,11]})
    const grid=loadoutGrid(state)
    for(const [id,label] of [[0,'1重'],[2,'2重'],[11,'心法']]){
      const skill=state.kit.skills[id]
      assert.ok(grid.includes(spell(skill.icon)+'<span>'+skill.name+'</span><small>'+label+'</small>'))
    }
    assert.ok(loadoutGrid(state,school).includes(spell(school.icon)+'<span>'+school.name+'</span><small>绝技</small>'))
  }
})

test('each combo has one distinct tile from its school atlas next to its name',()=>{
  const icons=new Set()
  for(const school of schools){
    const pairs=libraryBody(2,school.id)
    const index=pairs.match(/<nav class="skill-list"[^>]*>(.*?)<\/nav>/s)[1]
    const {combos}=tradition(school.id)
    assert.equal(index.match(/class="spell /g).length,combos.length)
    for(const {id,name} of combos){
      const icon=spell('combo-'+id)
      assert.ok(icon.includes('combo-icon combo-'+school.id),name)
      assert.ok(index.includes(icon+'<span>'+name+'</span>'),name)
      assert.ok(!icons.has(icon),name)
      icons.add(icon)
    }
  }
})

test('every school keeps all five guide chapters and a matching detail for each selection',()=>{
  for(const school of schools){
    const kit=tradition(school.id)
    const [realm,arts,pairs,hearts,boons]=[0,1,2,3,4].map(i=>libraryBody(i,school.id))
    const guide=guideText.match(/<p class="guide-skill">.*?<\/p>/g).find(p=>p.includes(school.name))
    for(const entry of [realm,guide]){
      assert.ok(entry.includes(school.description))
      assert.match(entry,/释放绝技时，进入 2\.2 秒无敌状态。/)
    }
    for(const name of [...school.ranks,...school.gifts,school.title])assert.ok(realm.includes(name))
    for(const [i,skill] of kit.skills.entries()){
      const html=i<=10?arts:hearts
      assert.ok(html.includes(skill.name))
      for(const line of skill.text.filter(Boolean))assert.ok(html.includes(line))
    }
    const leaves=[...pairs.matchAll(/<article class="skill-leaf"[^>]*>(.*?)<\/article>/gs)]
    for(const [i,c] of kit.combos.entries()){
      const a=kit.skills[c.a],b=kit.skills[c.b],leaf=leaves[i][1]
      assert.ok(leaf.includes(spell(a.icon)) && leaf.includes(spell(b.icon)))
      assert.ok(leaf.replace(/<[^>]*>/g,'').includes(a.name+' ＋ '+b.name))
      for(const line of [c.name,c.desc,c.action,c.awake])assert.ok(leaf.includes(line))
    }
    for(const [,name] of Object.values(kit.rewards))assert.ok(boons.includes(name))
    for(const [html,count] of [[arts,11],[pairs,kit.combos.length],[boons,3]]){
      const choices=[...html.matchAll(/data-act="inspect-entry" data-value="(\d+)"/g)].map(m=>m[1])
      const entries=[...html.matchAll(/data-entry="(\d+)"/g)].map(m=>m[1])
      assert.equal(new Set(choices).size,count)
      assert.deepEqual(choices,entries)
    }
  }
})
