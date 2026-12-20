import test from 'node:test'
import assert from 'node:assert/strict'
import {leadingGutter,edgePull,panOrigin,panPose,previewStrength,returnPosition,touchReleaseSpeed} from './pan.js'

test('the previous card enters from the leading edge and the current card leaves by that same edge',()=>{
  for(const [width,viewport,inset] of [[368,390,11],[582,1280,349],[582,1280,579]])for(const direction of [1,-1]){
    const back=panPose(100,width,()=>true)
    assert.deepEqual(back,{step:-1,back:100,front:0})
    const left=direction===1?inset:viewport-inset-width
    const gutter=leadingGutter({left,right:left+width},viewport,direction)
    assert.equal(gutter,inset)
    const x=travel=>returnPosition(travel,width,gutter,direction)*direction
    assert.ok(x(0)+width+inset<0)
    assert.ok(x(0)<x(back.back)&&x(back.back)<0)
    assert.ok(x(width+8)===0)
    assert.deepEqual(panPose(-100,width,()=>true),{step:1,back:0,front:-100})
  }
})

test('regrabbing a moving face keeps its position until crossing the center',()=>{
  const available=()=>true
  const forward=panOrigin(-180,0,available)
  assert.deepEqual(panPose(forward+40,400,available),{step:1,front:-140,back:0})
  assert.deepEqual(panPose(forward+200,400,available),{step:-1,front:0,back:20})
  const backward=panOrigin(0,100,available)
  assert.equal(panPose(backward-40,400,available).back,60)
  assert.equal(panPose(backward-150,400,available).front,-50)
})
test('grabbing a resisted deck edge does not apply resistance twice',()=>{
  for(const distance of [-300,-80,80,300]){
    const resisted=edgePull(distance)
    const origin=panOrigin(resisted,0,()=>false)
    assert.equal(panPose(origin,400,()=>false).front,resisted)
  }
})


test('touch release uses recent travel and discards momentum after a hold',()=>{
  const g={dx:-70,sampleX:-35,sampleTime:1000,lastMove:1040}
  assert.equal(touchReleaseSpeed(g,1050),-700)
  assert.equal(touchReleaseSpeed(g,1140),0)
})

test('drag opacity and answer tint follow distance back to zero in either direction',()=>{
  for(const direction of [1,-1]){
    const values=[0,12,54,96,200,54,0].map(x=>previewStrength(direction*x))
    assert.deepEqual(values,[0,0,.5,1,1,.5,0])
  }
})
