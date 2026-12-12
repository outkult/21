import assert from 'node:assert/strict'
import {test} from 'node:test'
import {programWheelGesture,wheelGesture} from './wheel.js'

function fixture(t){
  const pans=[], releases=[]
  const card={id:'a',beginPan:()=>({threshold:76,width:500}),pan:(_,x)=>pans.push(x),endPan:()=>releases.push(card.id)}
  const router=wheelGesture(()=>card)
  t.after(router.clear)
  let time=0
  function input(x,y,gap=8){
    let blocked=false
    router.wheel({deltaX:x,deltaY:y,deltaMode:0,timeStamp:time+=gap,cancelable:true,
      target:{closest:()=>false},preventDefault(){blocked=true}})
    return blocked
  }
  return {input,pans,releases,card}
}

test('vertical scroll retains ownership through sideways noise',t=>{
  const {input,pans}=fixture(t)
  assert.equal(input(1,8),false)
  assert.equal(input(1,18),false)
  assert.equal(input(15,1),false)
  assert.equal(pans.length,0)
})
test('horizontal swipe keeps ownership through a diagonal and consumes its momentum after navigation',t=>{
  const {input,pans,releases,card}=fixture(t)
  for(const [x,y] of [[48,2],[36,5],[16,23],[10,14],[6,9]])assert.equal(input(x,y),true)
  assert.deepEqual(releases,['a'])
  card.id='b'
  assert.equal(input(4,8),true)
  assert.equal(pans.length,5)
  input(-18,1,160)
  assert.equal(pans.at(-1),18)
})

test('a fast trackpad burst releases while the outgoing card is still visible',t=>{
  for(const direction of [-1,1]){
    const {input,card,pans,releases}=fixture(t)
    input(62*direction,3)
    input(600*direction,8)
    card.id='b'
    input(95*direction,12)
    assert.deepEqual(pans,[-62*direction,-210*direction])
    assert.deepEqual(releases,['a'])
  }
})


test('program picker consumes momentum and accepts a fresh flick before a quiet gap',()=>{
  const moves=[]
  const wheel=programWheelGesture(()=>320,step=>moves.push(step))
  let timeStamp=0
  for(const x of [20,27,42,24,12,5,2,16,30,40,20,7,2,-13,-35,-5]){
    wheel({deltaX:x,deltaY:1,deltaMode:0,timeStamp:timeStamp+=16,cancelable:true,preventDefault(){}})
  }
  assert.deepEqual(moves,[1,1,-1])
})
