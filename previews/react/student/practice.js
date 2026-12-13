export const duration=20*60

export function draw(number,questions,now){
  return {number,questions,until:now+duration*1000,review:false,queue:questions.map((_,i)=>i)}
}
export function remaining(ticket,now){
  return Math.min(duration,Math.max(0,Math.ceil((ticket.until-now)/1000)))
}
export function check(ticket,index=ticket.queue[0]){
  return {...ticket,review:true,queue:[index,...ticket.queue.filter(i=>i!==index)]}
}
export function rate(ticket,again,now){
  const [current,...rest]=ticket.queue
  if(again)rest.push(current)
  // Repeat hides the answers. After expiry do not immediately flip back.
  return rest.length ? {...ticket,review:!again,queue:rest,until:ticket.until>now?ticket.until:null} : null
}
export function clock(seconds){
  return [Math.floor(seconds/60),seconds%60].map(n=>String(n).padStart(2,'0')).join(':')
}

export function ticketBookmark(ticket){
  if(!ticket || !ticket.questions.every(row=>row.id!=null))return null
  const {number,until,review,queue}=ticket
  return {number,until,review,queue,ids:ticket.questions.map(row=>row.id)}
}

export function restoreTicket(saved,select){
  if(!saved?.ids?.length || !saved.queue?.length)return null
  const {ids,number,until,review,queue}=saved
  const questions=select(ids)
  if(questions.length!==ids.length || questions.some((row,i)=>row.id!==ids[i]))return null
  return {number,until,review,queue,questions}
}
