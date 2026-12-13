import {test} from 'node:test'
import assert from 'node:assert/strict'
import {restorePosition,rememberPosition,trackScroll} from './resume.js'
import {rememberPage,savedPage} from '../react/student/page.js'

function browser(){
  const data=new Map()
  const login=resumeSlot=>({resumeSlot,position:async()=>structuredClone(data.get(resumeSlot)),
    savePosition:async view=>data.set(resumeSlot,structuredClone(view))})
  globalThis.window=new EventTarget()
  globalThis.document=new EventTarget()
  const reopen=()=>{
    const entries=[null]
    globalThis.history={
      get state(){return entries.at(-1)},
      replaceState(view){entries[entries.length-1]=structuredClone(view)},
      pushState(view){entries.push(structuredClone(view))},
      back(){entries.pop()},
    }
    return entries
  }
  reopen()
  return {data,reopen,login}
}

test('fresh browser opens W Chat with the same ticket and a working Back entry',async()=>{
  const {reopen,data,login}=browser()
  const cache=login('one')
  await restorePosition(cache,true)
  rememberPosition({home:'a',subject:'b',expertLanguage:'ar',listTop:211})
  rememberPosition({chat:true},true)
  const bank={bank:'histology',lang:'fa'}
  const ticket={ids:['a','b','c'],queue:[0,1,2],number:1,until:15000}
  rememberPage(bank,{tab:1,ticket,examTop:105})
  assert.equal(data.size,1)
  const stack=reopen()
  await restorePosition(cache,true)
  assert.equal(history.state.chat,true)
  assert.deepEqual(savedPage(bank),{...bank,tab:1,ticket,examTop:105})
  await restorePosition(cache,true)
  assert.equal(stack.length,2)
  history.back()
  rememberPosition()
  reopen()
  await restorePosition(cache,true)
  assert.equal(history.state.chat,false)
  assert.equal(history.state.subject,'b')
  assert.equal(history.state.listTop,211)
  assert.equal(history.state.expertLanguage,'ar')
})

test('expert card and student pages remain independent across logins',async()=>{
  const {reopen,login}=browser()
  const expert=login('expert'),student=login('student')
  await restorePosition(expert,true)
  rememberPosition({home:'anatomy',expertCard:'3.4',cardTop:370})
  await restorePosition(student)
  assert.equal(history.state.expertCard,undefined)
  const route={bank:'biology',lang:'en'}
  rememberPage(route,{tab:2,scheduleTop:90})
  reopen()
  await restorePosition(expert,true)
  assert.equal(history.state.expertCard,'3.4')
  assert.equal(history.state.cardTop,370)
  assert.equal(history.state.studentPage,undefined)
  reopen()
  await restorePosition(student)
  assert.equal(savedPage(route).scheduleTop,90)
  assert.deepEqual(savedPage({...route,lang:'ru'}),{})
})

test('scroll position is durable without a close event and flushes on background',t=>{
  browser()
  t.mock.timers.enable({apis:['setTimeout']})
  const node=new EventTarget()
  let writes=0
  const stop=trackScroll(node,()=>writes++)
  node.dispatchEvent(new Event('scroll'))
  node.dispatchEvent(new Event('scroll'))
  t.mock.timers.tick(500)
  assert.equal(writes,1)
  node.dispatchEvent(new Event('scroll'))
  document.hidden=true
  document.dispatchEvent(new Event('visibilitychange'))
  assert.equal(writes,2)
  stop()
  window.dispatchEvent(new Event('pagehide'))
  t.mock.timers.tick(500)
  assert.equal(writes,2)
})

test('closing a tab cannot overwrite the last scroll with a collapsed layout',t=>{
  browser()
  t.mock.timers.enable({apis:['setTimeout']})
  window.scrollY=720
  const offsets=[]
  const stop=trackScroll(window,offset=>offsets.push(offset))
  window.dispatchEvent(new Event('scroll'))
  t.mock.timers.tick(500)
  window.scrollY=0
  window.dispatchEvent(new Event('pagehide'))
  assert.deepEqual(offsets,[720])
  window.scrollY=391
  window.dispatchEvent(new Event('scroll'))
  window.scrollY=0
  window.dispatchEvent(new Event('pagehide'))
  t.mock.timers.tick(500)
  assert.deepEqual(offsets,[720,391])
  stop()
})
