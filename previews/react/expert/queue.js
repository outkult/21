// The journal owns unsent actions. The exam cache is only a projection for reading.
export function reviewQueue(cache, send, committed, failed, now) {
  let timer, flight, disposed=false, retryAfter=0, backoff=15000
  function schedule(delay=45000) {
    if(disposed || timer)return
    timer=setTimeout(()=>{timer=null;flush().catch(failed)},Math.max(delay,retryAfter-now()))
  }
  async function flush() {
    if(disposed || flight || now()<retryAfter)return flight
    clearTimeout(timer);timer=null
    flight=(async()=>{
      const rows=await cache.queued()
      const edits=rows.filter(r=>r.kind==='review').slice(0,10)
      const opens=rows.filter(r=>r.kind==='open').slice(0,10)
      if(!edits.length && !opens.length)return
      const {data}=await send('review',{
        changes:edits.map(({op,id,verdict,comment,version,clear})=>({op,id,verdict,comment,version,...(clear ? {clear:true} : {})})),
        opened:opens.map(o=>o.id),
      })
      if(data.results?.length!==edits.length || edits.some((e,i)=>
        data.results[i]?.op!==e.op || !data.results[i].saved || !data.results[i].review))throw Error('missing receipt')
      await cache.acknowledge([...edits,...opens].map(o=>o.op))
      retryAfter=0;backoff=15000
      await committed(edits,data.results)
      if((await cache.queued()).length)schedule(2500)
    })().catch(error=>{
      retryAfter=now()+backoff
      schedule(backoff)
      backoff=Math.min(300000,backoff*2)
      throw error
    }).finally(()=>{flight=null})
    return flight
  }
  return {
    flush,
    async add(op,deadline){
      await cache.enqueue(op,deadline)
      const rows=await cache.queued()
      const count=rows.filter(r=>r.kind==='review').length
      if(count>=10 || (!count && rows.length>=10))
        flush().catch(failed)
      else schedule()
    },
    schedule,
    dispose(){disposed=true;clearTimeout(timer)},
  }
}

export function projectReviews(exam, rows) {
  if(!rows.length)return exam
  const byId=new Map(exam.cards.map(c=>[c.id,c]))
  for(const op of rows){
    const row=byId.get(op.id)
    if(!row)continue
    const review=op.kind==='review' ? {verdict:op.verdict,comment:op.comment,version:op.version+1} : row.review
    byId.set(op.id,{...row,opened:true,review})
  }
  return {...exam,cards:[...byId.values()]}
}
