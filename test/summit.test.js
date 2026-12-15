import {test} from 'node:test'
import assert from 'node:assert/strict'
import {summitPose,drape} from '../src/summit-motion.js'

function compare(a,b){
  for(const key of Object.keys(a)){
    if(key!=='phase')assert.ok(Math.abs(a[key]-b[key])<1e-9,key)
  }
}
test('idle joints and wind return to the same pose every eight seconds',()=>{
  for(const t of [0,.1,.93,2.5,6.9,7.98]){
    const now=summitPose(t),next=summitPose(t+8)
    compare(now,next)
    const ribbon=p=>drape(424,48,p,.27,6.6,.35)
    const nodes=ribbon(now),repeat=ribbon(next)
    nodes.forEach((v,i)=>compare(v,repeat[i]))
  }
})
test('manual lift blends into idle without snapping at the beginning or end',()=>{
  for(const t of [.5,.93,3.78,7.88]){
    compare(summitPose(t),summitPose(t,t))
    compare(summitPose(t+2.8),summitPose(t+2.8,t))
    assert.ok(summitPose(t+.88,t).lift>1.4)
  }
  assert.equal(summitPose(.8,-Infinity,false).lift,0)
  assert.ok(summitPose(.8,0,false).lift>1)
})
test('flowing silk stays anchored and links conserve their lengths in a gust',()=>{
  for(let t=0;t<8;t+=.05){
    const links=drape(424,48,summitPose(t,t-.9),.27,6.6,.35)
    assert.deepEqual(links[0],{x:0,y:0,z:0})
    for(let i=1;i<links.length;i++){
      const p=links[i-1],q=links[i]
      assert.ok(q.x>p.x)
      assert.ok(Math.abs(Math.hypot(p.x-q.x,p.y-q.y,p.z-q.z)-424/48)<1e-9)
    }
    assert.ok(links.at(-1).x>392)
  }
})
