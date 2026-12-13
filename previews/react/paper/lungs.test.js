import assert from 'node:assert/strict'
import {test} from 'node:test'
import {anatomy,cycleAt,phaseAt,lungDrag,diaphragmTap} from './lungs.js'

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

test('resuming a held or dragged pose preserves volume and direction',()=>{
  for(const inhale of [true,false]){
    for(const volume of [0,.02,.22,.5,.92,.99,1]){
      const next=cycleAt(phaseAt({volume,inhale}))
      assert.ok(Math.abs(next.volume-volume)<1e-10)
      if(volume>0 && volume<1)assert.equal(next.inhale,inhale)
    }
  }
})

test('dragging either lung outward expands it and keeps the chosen axis',()=>{
  for(const side of [-1,1]){
    const grab={x:100,y:100,side,volume:.5,height:250}
    assert.equal(lungDrag(grab,102,101),null)
    assert.equal(lungDrag(grab,100+10*side,100),.7)
    assert.equal(lungDrag(grab,100+10*side,160),.7)
    assert.equal(lungDrag(grab,100-35*side,100),0)
  }
})

test('only a quick diaphragm tap triggers recall, never a hold or drag',()=>{
  const grab={x:100,y:100,side:1,diaphragm:true,volume:.5,height:250,time:30}
  assert.equal(diaphragmTap(grab,130),true)
  assert.equal(diaphragmTap(grab,530),false)
  assert.equal(lungDrag(grab,100,125),1)
  assert.equal(lungDrag(grab,100,75),0)
  assert.equal(diaphragmTap(grab,170),false)
})
