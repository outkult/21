import test from 'node:test'
import assert from 'node:assert/strict'
import {track,slotAt,dragOffset} from './tabMotion.js'

test('tab drag stays continuous and resists both edges',()=>{
  for(const x of [0,.1,.49,.51,1,1.8,2])assert.equal(track(x,2),x)
  assert.ok(track(-.4,2)<0 && track(-.4,2)>-.4)
  assert.ok(track(2.4,2)>2 && track(2.4,2)<2.4)
})
test('tab release tolerates finger drift and cancels beyond the rail',()=>{
  const rect={left:20,right:320,width:300,top:500,bottom:558}
  for(const [x,slot] of [[9,null],[15,0],[119,0],[120,1],[219,1],[220,2],[325,2],[331,null]]){
    assert.equal(slotAt(rect,x,515),slot)
  }
  assert.equal(slotAt(rect,50,491),0)
  assert.equal(slotAt(rect,50,569),null)
})

test('a drag from either detached book aligns with both remaining tabs',()=>{
  const rect={left:20,width:360}
  for(const [slot,start,sign] of [[0,44,1],[2,356,-1]]){
    const gesture={rect,slot,start,compact:true}
    assert.equal(Math.abs(dragOffset(gesture,start)),0)
    assert.equal(dragOffset(gesture,200),sign)
    assert.equal(dragOffset(gesture,200+sign*120),2*sign)
    assert.equal(dragOffset({...gesture,compact:false},start+60),.5)
  }
})
