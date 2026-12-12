import test from 'node:test'
import assert from 'node:assert/strict'
import {motionBudget,retainedFaces} from './motion-budget.js'

test('low memory starts light; repeated slow windows switch on the next gesture',()=>{
  let frame
  const budget=motionBudget(undefined,fn=>{frame=fn;return 1},()=>{frame=null})
  assert.equal(motionBudget(2,()=>{},()=>{}).initial,true)
  assert.equal(budget.initial,false)
  for(let turn=0;turn<3;turn++){
    const start=turn*600
    assert.equal(budget.begin(start),false)
    for(let i=1;i<=14;i++){const fn=frame;frame=null;if(fn)fn(start+i*32)}
  }
  assert.equal(budget.begin(2000),true)
  assert.equal(frame,null)
})
test('reversals retain the deepest backing face and recent departures',()=>{
  const deck=[20,19,18,17,16,15].map(index=>({index}))
  assert.deepEqual(retainedFaces(deck,14,2).map(i=>i.index),[20,15])
  assert.deepEqual(retainedFaces(deck,18,5).map(i=>i.index),[20,19,17,16,15])
})
