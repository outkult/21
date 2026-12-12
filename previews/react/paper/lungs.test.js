import assert from 'node:assert/strict'
import {test} from 'node:test'
import {anatomy,cycleAt} from './lungs.js'

test('the whole cycle is continuous with a longer exhalation',()=>{
  assert.equal(cycleAt(0).volume,0)
  assert.ok(cycleAt(.42).volume>.9999)
  assert.equal(cycleAt(1).volume,0)
  for(let i=1;i<=1000;i++){
    const delta=cycleAt(i/1000).volume-cycleAt((i-1)/1000).volume
    assert.ok(Math.abs(delta)<.004)
    assert.equal(delta>0,i<=420)
  }
})
test('the diaphragm descends and lungs widen together at every step',()=>{
  for(let i=1;i<=1000;i++){
    const a=anatomy((i-1)/1000), b=anatomy(i/1000)
    assert.ok(b.width>a.width && b.dome>a.dome && b.base>a.base)
  }
})
