import assert from 'node:assert/strict'
import {test} from 'node:test'
import {draw,check,rate,retry,result,remaining,clock,duration} from './practice.js'

const questions=['first','second','third']
const start=1100

test('a ticket runs for twenty minutes of wall time, including suspended time',()=>{
  const ticket=draw(7,questions,start)
  assert.equal(ticket.review,false)
  assert.equal(clock(remaining(ticket,start)),'20:00')
  assert.equal(clock(remaining(ticket,start+78999)),'18:42')
  assert.equal(clock(remaining(ticket,ticket.until-1)),'00:01')
  assert.equal(clock(remaining(ticket,ticket.until+12345)),'00:00')
  assert.equal(remaining(ticket,start-50000),duration)
})

test('a ticket scores each question once, including out-of-order review',()=>{
  const ticket=draw(7,questions,start)
  const answer=check(ticket,1)
  assert.deepEqual(answer.queue,[1,0,2])
  const next=rate(answer,true)
  assert.equal(next.review,true)
  assert.deepEqual(next.queue,[0,2])
  assert.equal(result(next),null)
  const done=rate(rate(next,false),false)
  assert.deepEqual(result(done),{known:2,total:3})
  assert.deepEqual(done.missed,[1])
  assert.deepEqual(ticket.queue,[0,1,2])
  const practice=retry(done)
  assert.equal(practice.until,null)
  assert.equal(practice.review,false)
  assert.deepEqual(practice.queue,[1])
  assert.equal(check(practice,2),practice)
  const perfect=rate(check(practice),false)
  assert.deepEqual(result(perfect),{known:3,total:3})
  assert.equal(retry(perfect),perfect)
})

test('expired single-question tickets can be retried without an endless review',()=>{
  const ticket=draw(1,['one'],start)
  const done=rate(check(ticket),true)
  assert.deepEqual(result(done),{known:0,total:1})
  assert.equal(rate(done,false),done)
  assert.deepEqual(rate(check(retry(done)),true),done)
})

test('partial retries keep prior successes and never duplicate misses',()=>{
  const allMissed=questions.reduce(t=>rate(t,true),check(draw(1,questions,start)))
  assert.deepEqual(result(allMissed),{known:0,total:3})
  const second=rate(rate(rate(check(retry(allMissed),2),false),true),false)
  assert.deepEqual(result(second),{known:2,total:3})
  assert.deepEqual(retry(second).queue,[0])
})

test('reload restores ticket order, review and deadline from IDs only',async()=>{
  const {ticketBookmark,restoreTicket}=await import('./practice.js')
  const rows=questions.map((q,id)=>({id,q,a:'private'}))
  const ticket=check(draw(5,rows,start),2)
  const bookmark=ticketBookmark(ticket)
  assert.deepEqual(bookmark.ids,[0,1,2])
  assert.equal(JSON.stringify(bookmark).includes('private'),false)
  const updated=rows.map(row=>({...row,a:'updated'}))
  assert.deepEqual(restoreTicket(bookmark,()=>updated),{...ticket,questions:updated})
  assert.equal(restoreTicket(bookmark,()=>updated.slice(1)),null)
})

test('restore partial and completed scores, including old bookmarks',async()=>{
  const {ticketBookmark,restoreTicket}=await import('./practice.js')
  const rows=questions.map((q,id)=>({id,q}))
  const partial=rate(check(draw(3,rows,start)),true)
  const done=rate(rate(partial,false),false)
  for(const ticket of [partial,done,retry(done)]){
    assert.deepEqual(restoreTicket(ticketBookmark(ticket),()=>rows),ticket)
  }
  const old=ticketBookmark(draw(1,rows,start))
  delete old.missed
  assert.deepEqual(restoreTicket(old,()=>rows).missed,[])
  assert.equal(restoreTicket({...old,missed:[1]},()=>rows),null)
})
