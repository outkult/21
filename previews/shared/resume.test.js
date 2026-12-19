import {test} from 'node:test'
import assert from 'node:assert/strict'
import {restorePosition,rememberPosition,keepTabPosition,trackScroll,openStudyEntry,trackStudyEntry} from './resume.js'
import {reviewTab,setReviewTab,usesExpertReader} from '../react/expert/mode.js'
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

test('one Back returns the deck to its row after turns, a flip and reload',async()=>{
  const {login,reopen,data}=browser()
  const stack=reopen(),cache=login('one'),bank={bank:'course',lang:'ru'}
  await restorePosition(cache,true)
  rememberPage(bank,{topics:{top:606}})
  openStudyEntry()
  rememberPage(bank,{studyCard:{id:'a'}})
  const studyCard={id:'b',revealed:true,top:246}
  rememberPage(bank,{studyCard,study:{count:3}})
  await restorePosition(cache,true)
  openStudyEntry()
  assert.equal(stack.length,2)
  assert.equal(stack[0].studentPage.studyCard,null)
  assert.equal(data.get('one').studyDeck,undefined)
  const changes=[],deck=history.state
  const stop=trackStudyEntry(card=>changes.push(card))
  const pop=()=>window.dispatchEvent(Object.assign(new Event('popstate'),{state:history.state}))
  history.back()
  pop()
  keepTabPosition()
  assert.deepEqual(changes,[null])
  assert.equal(savedPage(bank).topics.top,606)
  assert.equal(savedPage(bank).study.count,3)
  rememberPage(bank,{studyCard:null})
  history.pushState(deck)
  pop()
  assert.deepEqual(changes,[null,studyCard])
  stop()
  history.back()
  pop()
  assert.equal(changes.length,2)
})

test('a fresh tab restores Student without an Expert history entry or a shared mode',async()=>{
  const {reopen,data,login}=browser()
  const cache=login('one')
  await restorePosition(cache,true)
  rememberPosition({home:'a',subject:'b',expertLanguage:'ar',listTop:211})
  rememberPosition({reviewMode:true})
  const bank={bank:'histology',lang:'fa'}
  const ticket={ids:['a','b','c'],queue:[0,1,2],number:1,until:15000}
  rememberPage(bank,{tab:1,ticket,examTop:105})
  assert.equal(data.size,1)
  assert.equal(history.state.reviewMode,true)
  assert.equal(data.get('one').reviewMode,undefined)
  // A bookmark from an older client can carry either mode.
  data.get('one').chat=true
  const stack=reopen()
  await restorePosition(cache,true)
  assert.equal(history.state.reviewMode,undefined)
  assert.deepEqual(savedPage(bank),{...bank,tab:1,ticket,examTop:105})
  await restorePosition(cache,true)
  assert.equal(stack.length,1)
  data.get('one').chat=false
  reopen()
  await restorePosition(cache,true)
  assert.equal(history.state.reviewMode,undefined)
  assert.equal(history.state.subject,'b')
  assert.equal(history.state.listTop,211)
  assert.equal(history.state.expertLanguage,'ar')
})

test('reviewing is an opt-in for one tab and one grant, never a new Back entry',async()=>{
  const {reopen,login}=browser()
  const cache=login('one')
  const storage=()=>{
    const data=new Map()
    return {getItem:k=>data.get(k),setItem:(k,v)=>data.set(k,v),removeItem:k=>data.delete(k)}
  }
  const first=globalThis.sessionStorage=storage()
  const stack=reopen()
  await restorePosition(cache,true)
  assert.equal(reviewTab(),false)
  setReviewTab(true)
  await restorePosition(cache,true)
  assert.ok(reviewTab())
  assert.equal(stack.length,1)
  const firstTab=history
  globalThis.sessionStorage=storage()
  reopen()
  await restorePosition(cache,true)
  assert.equal(reviewTab(),false)
  globalThis.sessionStorage=first
  globalThis.history=firstTab
  assert.ok(reviewTab())
  await restorePosition(login('other'),true)
  assert.equal(reviewTab(),false)
  delete globalThis.sessionStorage
})

test('Back across a legacy mode entry preserves the Student answer and never crosses grants',async()=>{
  const {login}=browser()
  const cache=login('one')
  await restorePosition(cache,true)
  rememberPosition({home:'a',chat:false})
  history.pushState({...history.state,chat:true})
  const studyCard={id:'a/1',revealed:true,top:720}
  const bank={bank:'a',lang:'ru'}
  rememberPage(bank,{studyCard})
  history.back()
  keepTabPosition()
  await restorePosition(cache,true)
  assert.equal(reviewTab(),false)
  assert.deepEqual(savedPage(bank).studyCard,studyCard)
  history.replaceState({resumeSlot:'two'})
  keepTabPosition()
  assert.deepEqual(history.state,{resumeSlot:'two'})
})

test('a different tab signing in as a reviewer does not replace a student license',async t=>{
  const {login}=browser()
  await restorePosition(login('licensed'))
  rememberPage({bank:'biology',lang:'en'},{tab:0})
  globalThis.localStorage={getItem:()=> 'expert'}
  t.after(()=>{delete globalThis.localStorage})
  assert.equal(usesExpertReader(''),false)
  assert.equal(usesExpertReader('#expert=explicit'),true)
  assert.equal(reviewTab(),false)
})

test('switches still use the current history entry when tab storage is unavailable',async()=>{
  const {login}=browser()
  const cache=login('one')
  await restorePosition(cache,true)
  setReviewTab(true)
  await restorePosition(cache,true)
  assert.equal(reviewTab(),true)
  setReviewTab(false)
  assert.equal(reviewTab(),false)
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
