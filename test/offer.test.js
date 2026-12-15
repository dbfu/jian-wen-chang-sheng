import {test} from 'node:test'
import assert from 'node:assert/strict'
import {schools,rankAt} from '../src/schools.js'
import {regions} from '../src/regions.js'
import {newBook,claim,nextReward,startRun,nextLeg} from '../src/campaign.js'
import {Realm} from '../src/realm.js'
import {buildEditor} from '../src/expedition-ui.js'
import {selection,libraryBody} from '../src/manual.js'
import {boonSpell,spell} from '../src/emblems.js'
import {tradition} from '../src/traditions.js'

const actions=html=>[...html.matchAll(/data-act="(choose|claim)" data-value="([^"]+)"/g)].map(m=>[m[1],m[2]])

test('the campaign displays all three rewards by id and keeps ordinary training paginated',()=>{
  for(const {id} of schools){
    const book=newBook()
    book.school=book.build.school=id
    book.cleared=regions.slice(0,2).map(r=>r.id)
    const kit=tradition(id)
    for(const i of [2,...kit.partners(2).slice(0,2)])assert.ok(claim(book.build,2,i))
    const {options}=nextReward(book.build,2)
    let html,style,saves=0
    const draw=(_,body,layout)=>{html=body;style=layout}
    const act=buildEditor(book,draw,()=>saves++,()=>{})
    assert.equal(style,'offer')
    assert.doesNotMatch(html,/class="training"/)
    assert.deepEqual(actions(html),options.map(([key])=>['claim',key]))
    for(const option of options)assert.ok(html.includes(boonSpell(option)))
    const main=kit.combos.find(c=>book.build.cards.includes(c.a)&&book.build.cards.includes(c.b)&&c.id!==book.build.main)
    act('master',main.id)
    assert.equal(saves,0)
    act('claim',options[1][0])
    assert.equal(saves,1)
    assert.equal(book.build.main,main.id)
    assert.equal(book.build.dan,options[1][0])
    act('rebuild')
    assert.match(html,/class="training"/)
    assert.notEqual(style,'offer')
    assert.equal(saves,1)
  }
})

test('the build summary shows each school’s pairs and keeps a main change in draft until committed',()=>{
  for(const school of schools){
    const book=newBook({cleared:regions.slice(0,2).map(r=>r.id)})
    book.school=book.build.school=school.id
    const kit=tradition(school.id)
    for(const i of [2,...kit.partners(2).slice(0,2)])assert.ok(claim(book.build,2,i))
    const boon=nextReward(book.build,2).options[0]
    assert.ok(claim(book.build,2,boon[0]))
    book.checkpoint=startRun(book,2)
    const initial=structuredClone(book)
    let html
    const act=buildEditor(book,(_,body)=>{html=body},()=>{},()=>{})
    assert.ok(html.includes(spell(school.icon))&&html.includes(boonSpell(boon)))
    const pairs=kit.combos.filter(c=>book.build.cards.includes(c.a)&&book.build.cards.includes(c.b))
    for(const c of pairs){
      assert.ok(html.includes(spell('combo-'+c.id)))
      assert.ok(html.includes(kit.skills[c.a].name+' ＋ '+kit.skills[c.b].name))
    }
    const other=pairs.find(c=>c.id!==book.build.main)
    act('master',other.id)
    assert.deepEqual(book,initial)
    assert.ok(html.includes('data-value="'+other.id+'" aria-pressed="true"'))
    act('commit')
    assert.equal(book.build.main,other.id)
    assert.equal(book.checkpoint.build.main,other.id)
  }
})

test('ordinary and special choices keep their numeric values',()=>{
  for(const school of schools){
    const w=new Realm(undefined,'altar',school)
    w.pending=w.level=2
    w.offer()
    const html=selection(w)
    assert.deepEqual(actions(html),w.options.map(i=>['choose',String(i)]))
    assert.ok(w.options.every(i=>html.includes(spell(w.kit.skills[i].icon))))
    assert.doesNotMatch(html,/data-act="reroll"/)
    for(let remaining=3;remaining>0;remaining--){
      const before=w.options
      w.rollChoices(true)
      assert.ok(w.options.some(i=>!before.includes(i)))
      assert.equal(w.rerolls,remaining-1)
    }
    assert.ok(w.choose(w.options[0]))
    w.rerolls=3
    w.pending=w.level=rankAt(7)
    w.offer()
    const special=selection(w)
    assert.deepEqual(actions(special),[0,1,2].map(i=>['choose',String(i)]))
    for(const option of w.boons)assert.ok(special.includes(boonSpell(option)))
    assert.ok(w.choose(2))
    assert.equal(w.fate,w.boons[2][0])
  }
})

test('a complete set of combo partners cannot spend another refresh',()=>{
  for(const school of schools){
    const w=new Realm(undefined,'altar',school,startRun(newBook(),0,school.id))
    w.pending=w.level=2
    w.offer()
    w.rollChoices(true)
    w.choose(w.options[0])
    w.pending=w.level=3
    w.offer()
    const partners=w.options
    assert.deepEqual(new Set(partners),new Set(w.kit.partners(w.cards[0])))
    assert.equal(w.canReroll,false)
    w.rollChoices(true)
    assert.equal(w.options,partners)
    w.choose(partners[0])
    assert.equal(nextLeg(w).rerolls,2)
  }
})

test('the last lesson offers a refresh only while an unseen legal choice remains',()=>{
  for(const last of [2,3]){
    const run=startRun(newBook(),0,'swords')
    run.build.cards=[2,3,1,11,12,2,last]
    const w=new Realm(undefined,'altar',undefined,run)
    w.pending=w.level=rankAt(6)+1
    w.offer()
    const before=w.options
    assert.equal(w.canReroll,last===3)
    w.rollChoices(true)
    if(last===2){
      assert.equal(w.options,before)
      assert.equal(w.rerolls,3)
    }else{
      assert.ok(w.options.some(i=>!before.includes(i)))
      assert.ok(w.options.some(i=>w.lv[i]===2))
      assert.ok(w.options.every(i=>w.legal(i)))
      assert.equal(w.rerolls,2)
    }
  }
})

test('the sword guide uses the same ten distinct reward illustrations as the choice panel',()=>{
  const icons=Object.values(tradition('swords').rewards).map(boonSpell)
  const guide=libraryBody(4,'swords')
  assert.equal(new Set(icons).size,10)
  for(const icon of icons)assert.ok(icon.includes('sword-boon')&&guide.includes(icon))
  const skills=Array.from({length:9},(_,i)=>spell(i+14))
  assert.equal(new Set(skills).size,9)
  assert.ok(skills.every(icon=>icon.includes('sword-art')))
})
