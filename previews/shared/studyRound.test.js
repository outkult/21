import test from 'node:test'
import assert from 'node:assert/strict'
import {deal,restoreStudy,studyBookmark} from './studyRound.js'

const bank=[0,1,2,3].map(id=>({id,q:'q'+id,a:'a'+id}))
const first=()=>0
const last=()=>.999

test('study has no order or exhaustion and avoids consecutive duplicates',()=>{
  let turn=deal(bank,null,false,last)
  assert.equal(turn.question.id,3)
  turn=deal(bank,turn,false,first)
  assert.equal(turn.question.id,0)
  assert.equal(deal(bank,turn,false,last).question.id,3)
  assert.deepEqual(turn.queue,[])
})
test('repeat returns the question after two other turns, including consecutive retries',()=>{
  const a=deal(bank,null,false,first)
  const b=deal(bank,a,true,first)
  const c=deal(bank,b,true,first)
  const d=deal(bank,c,false,last)
  const e=deal(bank,d,false,last)
  assert.deepEqual([a,b,c,d,e].map(t=>t.question.id),[0,1,2,0,1])
  assert.deepEqual(a.queue,[])
  assert.deepEqual(e.queue,[])
})
test('empty and small courses terminate, stale retries cannot leak across banks',()=>{
  assert.equal(deal([]),null)
  const only=deal(bank.slice(0,1))
  assert.equal(deal(bank.slice(0,1),only,true).question.id,0)
  assert.equal(deal(bank.slice(0,2),only,true).question.id,1)
  assert.equal(deal(bank.slice(2),{question:bank[1],queue:[0]},false,first).question.id,2)
})

test('reload restores the current edition and offset without storing course text',()=>{
  const round=deal(bank,null,false,first)
  const updated={...bank[0],a:'updated'}
  const lookup=id=>id===updated.id?updated:null
  const saved=studyBookmark(round,328.5)
  assert.deepEqual(saved,{id:0,queue:[],top:328.5})
  for(const legacy of [saved,{...saved,revealed:true},{...saved,revealed:false}]){
    assert.deepEqual(restoreStudy(legacy,lookup),{round:{question:updated,queue:[]},top:328.5})
  }
  assert.equal(restoreStudy(undefined,lookup),null)
  assert.equal(restoreStudy({id:42,revealed:true,top:500},lookup),null)
})

test('reload preserves the two intervening cards before a retry',()=>{
  const a=deal(bank,null,false,first)
  const b=deal(bank,a,true,first)
  const saved=JSON.parse(JSON.stringify(studyBookmark(b,0)))
  const {round}=restoreStudy(saved,id=>bank[id])
  const c=deal(bank,round,false,first)
  assert.equal(deal(bank,c,false,last).question.id,a.question.id)
})
