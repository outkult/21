import assert from 'node:assert/strict'
import {test} from 'node:test'
import {draw,check,rate,remaining,clock,duration} from './practice.js'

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

test('question taps prioritize one answer and repeat returns to rehearsal without resetting time',()=>{
  const ticket=draw(7,questions,start)
  const answer=check(ticket,1)
  assert.equal(answer.review,true)
  assert.deepEqual(answer.queue,[1,0,2])
  const repeat=rate(answer,true,start+900)
  assert.equal(repeat.review,false)
  assert.equal(repeat.until,ticket.until)
  assert.deepEqual(repeat.queue,[0,2,1])
  const next=rate(check(repeat),false,start+1000)
  assert.equal(next.review,true)
  assert.deepEqual(next.queue,[2,1])
  const last=rate(next,false,start+4000)
  assert.deepEqual(last.queue,[1])
  assert.equal(rate(last,false,start+5000),null)
  assert.deepEqual(ticket.queue,[0,1,2])
})

test('an expired ticket can be rehearsed without re-triggering automatic review',()=>{
  const ticket=draw(1,['one'],start)
  const repeat=rate(check(ticket),true,ticket.until)
  assert.equal(repeat.review,false)
  assert.equal(repeat.until,null)
  assert.deepEqual(check(repeat).queue,[0])
  assert.equal(rate(check(repeat),false,ticket.until+500),null)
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
