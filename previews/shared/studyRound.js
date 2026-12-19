// Only the current card and the next two retry slots are needed.
// Ordinary draws can repeat, but never immediately if another card exists.
export function deal(bank,previous,again=false,random=Math.random){
  if(!bank.length)return null
  const queue=previous?.queue.slice()??[]
  const due=queue.shift()
  if(again && previous)queue[1]=previous.question.id
  const current=previous?.question
  const retry=due!=null && bank.find(card=>card.id===due && card.id!==current?.id)
  const pool=bank.filter(card=>card.id!==current?.id && !queue.includes(card.id))
  const candidates=pool.length?pool:bank.filter(card=>card.id!==current?.id)
  const question=retry || candidates[Math.floor(random()*candidates.length)] || bank[0]
  return {question,queue:queue.map(id=>id===question.id?null:id)}
}

export function studyBookmark(round,revealed,top){
  return {id:round.question.id,queue:round.queue,revealed,top}
}

export function restoreStudy(saved,lookup){
  if(saved?.id==null)return null
  const question=lookup(saved.id)
  if(!question)return null
  const queue=Array.isArray(saved.queue)?saved.queue.slice(0,2):[]
  const top=Number.isFinite(saved.top)?Math.max(0,saved.top):0
  return {round:{question,queue},revealed:saved.revealed===true,top}
}
