import test from 'node:test'
import assert from 'node:assert/strict'
import {edgePull,panOrigin,panPose,touchReleaseSpeed} from './pan.js'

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
