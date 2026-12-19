export const duration=20*60

export function draw(number,questions,now){
  return {number,questions,until:now+duration*1000,review:false,missed:[],queue:questions.map((_,i)=>i)}
}
export function remaining(ticket,now){
  return Math.min(duration,Math.max(0,Math.ceil((ticket.until-now)/1000)))
}
export function check(ticket,index=ticket.queue[0]){
  if(!ticket.queue.includes(index))return ticket
  return {...ticket,review:true,queue:[index,...ticket.queue.filter(i=>i!==index)]}
}
export function rate(ticket,again){
  if(!ticket.review || !ticket.queue.length)return ticket
  const [current,...queue]=ticket.queue
  const missed=again?[...ticket.missed,current]:ticket.missed
  return {...ticket,queue,missed,review:queue.length>0,until:null}
}
export function retry(ticket){
  if(ticket.queue.length || !ticket.missed.length)return ticket
  return {...ticket,queue:ticket.missed,missed:[],review:false,until:null}
}
export function result(ticket){
  if(!ticket || ticket.queue.length)return null
  return {known:ticket.questions.length-ticket.missed.length,total:ticket.questions.length}
}
export function clock(seconds){
  return [Math.floor(seconds/60),seconds%60].map(n=>String(n).padStart(2,'0')).join(':')
}

export function ticketBookmark(ticket){
  if(!ticket || !ticket.questions.every(row=>row.id!=null))return null
  const {number,until,review,queue,missed}=ticket
  return {number,until,review,queue,missed,ids:ticket.questions.map(row=>row.id)}
}

export function restoreTicket(saved,select){
  if(!saved?.ids?.length || !Array.isArray(saved.queue))return null
  const {ids,number,until,review,queue,missed=[]}=saved
  if(!Array.isArray(missed) || (!queue.length && !saved.missed))return null
  const pending=[...queue,...missed]
  if(new Set(pending).size!==pending.length ||
    pending.some(i=>!Number.isInteger(i) || i<0 || i>=ids.length))return null
  const questions=select(ids)
  if(questions.length!==ids.length || questions.some((row,i)=>row.id!==ids[i]))return null
  return {number,until,review,queue,missed,questions}
}
