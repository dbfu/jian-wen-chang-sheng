import {test} from 'node:test'
import assert from 'node:assert/strict'
import {newBook,clearMap,rankAt,place} from '../src/campaign.js'
import {resultHTML} from '../src/expedition-ui.js'
import {practiceReplay} from '../src/practice.js'
import {Realm} from '../src/realm.js'
import {regions} from '../src/regions.js'
import {schools} from '../src/schools.js'

const button=(label,act)=>`<button data-act="${act}">${label}</button>`
const actions=html=>Array.from(html.matchAll(/data-act="(\w+)"/g),match=>match[1])
function scene(i,school,boss){
  const run=practiceReplay(i,'extreme',school,boss)
  const w=new Realm(undefined,regions[i].id,undefined,run)
  w.run.seconds=36
  w.time=13
  w.kills=78
  return w
}

test('a replay shows the played chapter and current build without granting a new seal or reward',()=>{
  const w=scene(9,'swords',true)
  w.mode='won'
  const {title,caption,body}=resultHTML(w,newBook(),button)
  assert.equal(title,'重游告捷')
  assert.equal(caption,w.region.clear)
  for(const text of ['第十关',w.region.name,w.difficulty.name,w.primary.name,'00:49','78','33','主线进度不变'])assert.ok(body.includes(text))
  assert.doesNotMatch(body,/通关印|已开启|总用时/)
  assert.deepEqual(actions(body),['maps','home'])
})

test('first clears present the promoted rank, rewards and the correct next action for every school',()=>{
  for(const {id,title,school} of schools)for(const [i,r] of regions.entries()){
    const book=newBook({cleared:regions.slice(0,i).map(area=>area.id)},'extreme')
    book.school=id
    book.total=60
    const w=scene(i,id,true)
    w.run.replay=false
    w.mode='won'
    assert.ok(clearMap(book,w))
    const report=resultHTML(w,book,button)
    assert.equal(report.caption,r.clear)
    assert.doesNotMatch(report.body,/undefined|NaN/)
    assert.ok(report.body.includes('<dd>'+rankAt(i+1)+'</dd>'))
    if(i===9){
      assert.equal(report.title,title)
      assert.ok(report.body.includes('十境通关印 · '+school+' · 极难'))
      assert.match(report.body,/总用时 01:49/)
      assert.deepEqual(actions(report.body),['maps','home'])
    }else{
      assert.ok(report.title.includes(r.name))
      assert.ok(report.body.includes('已开启 '+regions[i+1].name))
      assert.ok(report.body.includes([1,2,6].includes(i)?'领取破境奖励':'前往'+regions[i+1].name))
      assert.deepEqual(actions(report.body),['proceed','maps','home'])
    }
  }
})

test('non-boss defeats retain the actual retry point, advice and free actions',()=>{
  for(const i of [0,3,8]){
    const w=scene(i,'frost',false)
    w.mode='lost'
    w.defeatTip='弹幕 · 拉开距离'
    const {title,caption,body}=resultHTML(w,newBook(),button)
    assert.equal(title,'修行受挫')
    assert.ok(caption.includes(place(w.run)))
    for(const text of ['弹幕','拉开距离',w.region.name,w.primary.name])assert.ok(body.includes(text))
    assert.deepEqual(actions(body),['restart','retry','home'])
  }
})
