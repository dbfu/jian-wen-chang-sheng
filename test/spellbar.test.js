import test from 'node:test'
import assert from 'node:assert/strict'
import {Realm,ultimates} from '../src/realm.js'
import {setupSpellbar,spellSlots} from '../src/spellbar.js'

test('each school shows only learned effects, including the third rank name',()=>{
  for(const school of ultimates){
    const w=new Realm(undefined,'altar',school)
    const {name,text,title}=w.kit.skills[0]
    for(let rank=1;rank<=3;rank++){
      w.lv[0]=rank
      const html=spellSlots(w)
      assert.ok(html.includes(name))
      assert.ok(html.includes('<span>'+rank+'</span>'))
      assert.equal(html.includes(title),rank===3)
      text.forEach((line,i)=>assert.equal(html.includes(line),i<rank))
    }
  }
})

test('mouse hover ends on leave, touch taps toggle, switch and dismiss without moving',()=>{
  const w=new Realm()
  w.learn(1)
  const slots=[0,1].map(()=>({
    classList:{add(){this.open=true},remove(){this.open=false}},
    setPointerCapture(){}
  }))
  const doc=new EventTarget()
  const bar={ownerDocument:doc,contains:target=>slots.includes(target),querySelectorAll:()=>slots}
  const drags=[]
  const ui=setupSpellbar(bar,(e,x,y)=>drags.push([e.pointerId,x,y]))
  ui.draw(w)
  const open=()=>slots.findIndex(s=>s.classList.open)
  const touch={button:0,pointerType:'touch',pointerId:2,clientX:25,clientY:60,preventDefault(){}}
  const down=slot=>slot.onpointerdown({...touch,currentTarget:slot})
  const tap=slot=>{down(slot);bar.onpointerup(touch);bar.onlostpointercapture(touch)}
  slots[0].onpointerenter({pointerType:'mouse'})
  assert.equal(open(),0)
  slots[0].onpointerleave({pointerType:'mouse'})
  slots[0].onpointerenter(touch)
  assert.equal(open(),-1)
  tap(slots[0])
  assert.equal(open(),0)
  tap(slots[1])
  assert.equal(open(),1)
  assert.equal(slots[0].classList.open,false)
  tap(slots[1])
  assert.equal(open(),-1)
  tap(slots[0])
  doc.dispatchEvent(new Event('pointerdown'))
  assert.equal(open(),-1)
  down(slots[0])
  bar.onpointercancel(touch)
  bar.onpointerup(touch)
  assert.equal(open(),-1)
  assert.deepEqual(drags,[])
  down(slots[0])
  bar.onpointermove({...touch,clientX:65})
  bar.onpointerup(touch)
  assert.equal(open(),-1)
  assert.deepEqual(drags,[[2,25,60]])
})
