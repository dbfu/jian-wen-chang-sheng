import test from 'node:test'
import assert from 'node:assert/strict'
import {panAtlas} from '../src/atlas.js'

test('the painting follows the route directly, from the bottom in portrait',t=>{
  class Timeline{
    constructor({source,axis}){this.source=source;this.axis=axis}
  }
  const original=globalThis.ScrollTimeline
  t.after(()=>{if(original)globalThis.ScrollTimeline=original;else delete globalThis.ScrollTimeline})
  globalThis.ScrollTimeline=Timeline
  const view={clientWidth:800}
  for(const vertical of [false,true]){
    let animation,cancelled=false
    const layer={offsetWidth:1200,animate(frames,options){
      animation={frames,options}
      return {cancel(){cancelled=true}}
    }}
    const stop=panAtlas(view,layer,vertical)
    assert.equal(animation.options.timeline.source,view)
    assert.equal(animation.options.timeline.axis,vertical?'y':'x')
    const ends=['translate3d(0px,0,0)','translate3d(-400px,0,0)']
    assert.deepEqual(animation.frames.transform,vertical?ends.reverse():ends)
    stop()
    assert.ok(cancelled)
  }
  // Static and extra-wide views have no overflow to animate.
  panAtlas(view,{offsetWidth:800},false)
})

test('fallback coalesces scrolls, clamps overscroll and reads the latest viewport size',t=>{
  const frames=[]
  const original=globalThis.requestAnimationFrame
  t.after(()=>{if(original)globalThis.requestAnimationFrame=original;else delete globalThis.requestAnimationFrame})
  globalThis.requestAnimationFrame=callback=>frames.push(callback)
  for(const vertical of [false,true]){
    const view=Object.assign(new EventTarget(),{
      clientWidth:400,scrollWidth:1200,scrollLeft:-3,
      clientHeight:600,scrollHeight:1800,scrollTop:1200
    })
    const layer={offsetWidth:1600,style:{}}
    const stop=panAtlas(view,layer,vertical)
    assert.equal(layer.style.transform,'translate3d(0px,0,0)')
    const field=vertical?'scrollTop':'scrollLeft'
    view[field]=200
    view.dispatchEvent(new Event('scroll'))
    if(vertical)view.clientHeight=500
    view[field]=vertical?650:400
    view.dispatchEvent(new Event('scroll'))
    assert.equal(frames.length,1)
    frames.shift()()
    assert.equal(layer.style.transform,'translate3d(-600px,0,0)')
    view[field]=vertical?-10:810
    view.dispatchEvent(new Event('scroll'))
    frames.shift()()
    assert.equal(layer.style.transform,'translate3d(-1200px,0,0)')
    stop()
    view.dispatchEvent(new Event('scroll'))
    assert.equal(frames.length,0)
    assert.equal(layer.style.transform,'')
  }
})
