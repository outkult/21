import {cardPose} from '../deckMotion.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import {tabAxis,track,slotAt,dragOffset,swipeTab} from './tabMotion.js'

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

test('card swipes respect direction, travel, reversals and both ends',()=>{
  assert.equal(swipeTab(0,-80,390,0,false),1)
  assert.equal(swipeTab(1,-32,390,-600,false),2)
  assert.equal(swipeTab(1,-32,390,600,false),1)
  assert.equal(swipeTab(1,12,390,900,false),1)
  assert.equal(swipeTab(0,110,390,0,false),0)
  assert.equal(swipeTab(2,-110,390,0,false),2)
  assert.equal(swipeTab(0,100,390,0,true),1)
  assert.equal(swipeTab(2,-100,390,0,true),1)
})

test('the front card exits over a stationary backing card in either direction',()=>{
  for(const direction of [1,-1]){
    assert.deepEqual(cardPose(0,1,direction,390),{x:-direction*454,y:0,rotate:-direction*.85})
    assert.deepEqual(cardPose(1,0,direction,390),{x:0,y:5,rotate:0})
    assert.deepEqual(cardPose(1,1,direction,390),{x:0,y:0,rotate:0})
  }
})

test('the vertical rail shares slot boundaries, drag travel and cancellation with the bar',()=>{
  const box={left:24,right:122,top:120,bottom:432,width:98,height:312}
  for(const [clientX,clientY,slot] of [[60,130,0],[60,250,1],[60,385,2],[140,250,null],[52,458,null]]){
    const {rect,x,y}=tabAxis(box,{clientX,clientY},true)
    assert.equal(slotAt(rect,x,y),slot)
    assert.equal(dragOffset({rect,start:130,slot:0,compact:false},x),(clientY-130)/104)
    assert.deepEqual(tabAxis(box,{clientX,clientY},false),{rect:box,x:clientX,y:clientY})
  }
})
