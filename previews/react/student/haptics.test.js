import test from 'node:test'
import assert from 'node:assert/strict'
import {haptic} from './haptics.js'

test('one pulse per action, with no switch fallback when vibration is denied',()=>{
  const pulses=[]
  const nav={maxTouchPoints:1,vibrate(ms){pulses.push(ms);return false}}
  const doc={createElement(){pulses.push('switch')}}
  for(const action of ['tab','rating','ticket','unknown'])haptic(action,nav,doc)
  haptic('ticket',nav,{hidden:true})
  assert.deepEqual(pulses,[5,8,12])
})

test('unsupported and blocked devices stay silent',()=>{
  assert.doesNotThrow(()=>haptic('tab',{},{}))
  assert.doesNotThrow(()=>haptic('rating',{vibrate(){throw Error('blocked')}},{}))
  let created=0
  const doc={createElement(){created++;return {}}}
  haptic('rating',{maxTouchPoints:1,userActivation:{isActive:false}},doc)
  assert.equal(created,0)
  haptic('ticket',{maxTouchPoints:1},doc)
  assert.equal(created,1)
})

test('switch feedback leaves no control behind even if activation fails',()=>{
  for(const blocked of [true,false]){
    let clicks=0,attached=false
    const input={switch:false}
    const label={append(node){this.child=node},click(){clicks++;if(blocked)throw Error('blocked')},remove(){attached=false}}
    const doc={createElement(tag){return tag==='input'?input:label},body:{append(){attached=true}}}
    const nav={maxTouchPoints:2}
    haptic('rating',nav,doc,0)
    if(!blocked)haptic('tab',nav,doc,200)
    assert.equal(clicks,1)
    assert.equal(label.hidden,true)
    assert.equal(label.child.switch,true)
    assert.equal(input.tabIndex,-1)
    assert.equal(attached,false)
  }
})

test('rapid actions share a cooldown without delaying the next deliberate tap',()=>{
  const pulses=[]
  const nav={vibrate(ms){pulses.push(ms);return true}}
  haptic('tab',nav,{},0)
  haptic('ticket',nav,{},180)
  haptic('rating',nav,{},499)
  haptic('rating',nav,{},500)
  haptic('ticket',nav,{},1100)
  assert.deepEqual(pulses,[5,8,12])
})
