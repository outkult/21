import {reviewQueue,projectReviews} from './queue.js'
import {apiUrl,readerRequest} from '../../../assets/request.js'

// Ordinary reviewers already have this exam's questions and answers. Study
// must not request the operator catalog, send review activity or copy feedback.
function studyBank(exam,bank,requested){
  if(bank!==exam.exam)throw Error('Unavailable exam')
  const availableLanguages=Object.keys(exam.title).filter(code=>
    exam.cards.every(card=>card.q[code] && card.a?.[code]))
  const lang=[requested,exam.lang,...availableLanguages].find(code=>availableLanguages.includes(code))
  if(!lang)throw Error('No complete translation')
  const entries=exam.cards.map(({id,q,a,terms,section})=>({
    id:bank+'/'+id,section,q:q[lang],a:a[lang],terms:[q[lang]],glossary:terms,
    locales:Object.fromEntries(availableLanguages.map(code=>[code,[q[code],a[code]]]))
  }))
  return {bank,banks:[{id:bank,title:exam.title[lang],titles:exam.title}],lang,availableLanguages,
    entries,sections:exam.sections,history:[],edition:exam.edition,validUntil:exam.expiresAt}
}

export function studentSession(session,translations,lang,returnToExpert,saved){
  const {exam,canChat}=session.snapshot()
  let current=saved?.lang??lang
  let downloading=false
  const downloaded=new Map()
  return {
    translations,initialBank:canChat && saved?.bank ? saved.bank : exam.exam,
    restoreDevice:async()=>true,returnToExpert,
    chatSecret:canChat?session.chatSecret:undefined,
    studentCacheSecret:canChat?session.chatSecret:undefined,
    async preload(store,bundle){
      if(!canChat||!store||downloading||!session.snapshot().authorized)return
      downloading=true
      try{
        navigator.serviceWorker?.ready.then(reg=>reg.active?.postMessage('cache-models')).catch(()=>{})
        downloaded.set(bundle.bank,bundle.validUntil)
        const pending=bundle.banks.filter(row=>!(downloaded.get(row.id)>Date.now()/1000))
        async function download(){
          while(pending.length&&session.snapshot().canChat&&!session.snapshot().locked){
            const {id}=pending.shift()
            try{
              const bank=await session.chat(id,bundle.lang)
              if(session.snapshot().canChat&&!session.snapshot().locked){
                await store.write(bank,bank.validUntil*1000,id)
                downloaded.set(id,bank.validUntil)
              }
            }catch{/* Retry missing banks on the next online refresh. */}
          }
        }
        await Promise.all([download(),download()])
      }finally{downloading=false}
    },
    async api(path,{bank,lang}){
      const state=session.snapshot()
      if(path!=='/state'||!state.verified||state.locked||!state.exam)throw Error('Invalid request')
      const bundle=state.canChat ? await session.chat(bank,lang??current) : studyBank(state.exam,bank,lang??current)
      current=bundle.lang
      return bundle
    }
  }
}

export function reviewSession(key, post = fetch, now = Date.now, cache = null, subject = null, device = null) {
  const listeners = new Set()
  let state = { exam:null, card:null, busy:false, verified:false, comment:'', dirty:false, conflict:null, error:'', locked:!key }
  let deadline = Infinity, expiryTimer, stateRequest = 0
  const update = changes => {
    state = {...state, ...changes}
    listeners.forEach(fn => fn())
  }
  let pending = Promise.resolve()
  const volatileOpens=new Map()
  const durable=!!cache?.enqueue
  const journal=durable ? cache : {
    enqueue:async op=>{volatileOpens.set(op.op,op)},
    queued:async()=>[...volatileOpens.values()],
    acknowledge:async ids=>ids.forEach(id=>volatileOpens.delete(id)),
  }
  const queue=reviewQueue(journal,request,afterCommit,()=>{
    if(!state.locked)update({syncError:true})
  },now)
  const batching=()=>durable && state.exam?.batchReviews===true
  const failedOpens=new Map()
  async function recordOpen(id){
    const op={kind:'open',id,at:now(),op:'open-'+id}
    try{
      await queue.add(op,deadline)
    }catch{
      failedOpens.set(id,op)
      if(!state.locked)update({syncError:true})
    }
  }
  async function flush(){
    if(!state.exam?.batchReviews || state.locked)return
    try{
      for(const [id,op] of failedOpens){
        await journal.enqueue(op,deadline)
        failedOpens.delete(id)
      }
      await queue.flush()
    }catch{if(!state.locked)update({syncError:true})}
  }
  async function afterCommit(edits,results){
    const waiting=await journal.queued()
    if(!state.exam || state.locked)return
    const saved=new Map(edits.map((e,i)=>[e.id,results[i].review]))
    const exam=projectReviews({...state.exam,cards:state.exam.cards.map(row=>{
      const review=saved.get(row.id)
      return review && review.version>=row.review.version ? {...row,review} : row
    })},waiting)
    const review=state.card && exam.cards.find(r=>r.id===state.card.id)?.review
    update({exam,syncError:false,...(review ? {card:{...state.card,review},...(state.dirty?{}:{comment:review.comment})} : {})})
    remember()
  }
  function remember() {
    const exam = state.exam
    if (cache && exam) pending = pending.then(() => cache.write(exam,exam.expiresAt*1000)).catch(() => {})
  }
  function lock(denied=false) {
    if (cache) pending = pending.then(() => cache.clear()).catch(() => {})
    queue?.dispose()
    key = null
    clearTimeout(expiryTimer)
    try { sessionStorage.removeItem('21-expert-key') } catch {}
    update({locked:true, denied, exam:null, card:null, comment:'', dirty:false, busy:false, conflict:null, error:''})
  }
  async function request(route, payload = {}) {
    if (!key || now() >= deadline) { lock(); throw Error('locked') }
    if(device)payload={...payload,device:await device()}
    const {response,data:body} = await readerRequest(route==='state',()=>{
      if (!key || now() >= deadline) { lock(); throw Error('locked') }
      return post(apiUrl('/expert/' + route), {
        redirect:'error',
        signal:AbortSignal.timeout(8000), method:'POST', cache:'no-store', credentials:'omit', referrerPolicy:'no-referrer',
        headers:{'Content-Type':'application/json',Authorization:'Bearer ' + key},
        body:JSON.stringify(subject ? {...payload,exam:subject} : payload),
      })
    })
    if (response.status === 403 || now() >= deadline) lock(response.status === 403)
    if (!key) throw Error('locked')
    if (!response.ok && response.status !== 409) throw Error('network')
    const data = route==='state' && response.ok ? body : await response.json()
    if (!key || now() >= deadline) {lock(); throw Error('locked')}
    return {status:response.status,data}
  }
  function mergeReview(id, review, opened=false) {
    const cards = state.exam.cards.map(row => row.id === id ? {...row,review,opened:opened || row.opened} : row)
    return {...state.exam,cards}
  }
  let refreshing
  function refresh() {
    refreshing ??= refreshOnce().finally(() => {refreshing = null})
    return refreshing
  }
  async function refreshOnce() {
    if (state.locked) return
    const seq = ++stateRequest
    try {
      if (!state.exam && cache) {
        const saved = await cache.read().catch(() => null)
        if (state.locked || seq !== stateRequest) return
        if (saved && saved.expiresAt*1000 > now()) {
          deadline = saved.expiresAt*1000
          clearTimeout(expiryTimer)
          expiryTimer = setTimeout(lock, Math.min(deadline-now(),2147483647))
          const restored=saved.batchReviews ? projectReviews(saved,await journal.queued()) : saved
          if(state.locked)return
          update({exam:restored,canChat:saved.canChat===true,verified:globalThis.navigator?.onLine===false})
          if(batching())queue.schedule()
        }
      }
      const cursor = state.exam ? {edition:state.exam.edition,revision:state.exam.revision} : {}
      const {data:sync} = await request('state', {...cursor,offline:true})
      if (seq !== stateRequest || state.locked) return
      if (!state.authorized || state.canChat !== (sync.canChat===true))
        update({authorized:true,canChat:sync.canChat===true})
      deadline = sync.expiresAt * 1000
      if (now() >= deadline) return lock()
      clearTimeout(expiryTimer)
      expiryTimer=setTimeout(lock, Math.min(deadline-now(),2147483647))
      if(queue && sync.batchReviews){
        queue.schedule()
        if(state.exam && !state.exam.batchReviews)update({exam:{...state.exam,batchReviews:true}})
      }
      if (!sync.cards && !sync.reviews) {
        const capability=sync.catalogAvailable===true
        if (state.exam.canChat!==state.canChat || state.exam.expiresAt !== sync.expiresAt || Boolean(state.exam.catalogAvailable)!==capability) {
          update({verified:true,exam:{...state.exam,canChat:state.canChat,expiresAt:sync.expiresAt,catalogAvailable:capability},error:''})
          remember()
        } else if (!state.verified || state.error) update({verified:true,error:''})
        return
      }
      let data = sync.cards ? sync : {
        ...state.exam, canChat:state.canChat, ...(sync.followupReviews ? {followups:(state.exam.followups ?? []).map(item=>
          ({...item,review:sync.followupReviews[item.round]?.[item.id] ?? item.review}))} : {}), revision:sync.revision, expiresAt:sync.expiresAt, catalogAvailable:sync.catalogAvailable===true,
        cards:state.exam.cards.map(row=>({...row,review:sync.reviews[row.id] ?? row.review,
          opened:row.opened || sync.opened?.includes(row.id)})),
      }
      if(data.batchReviews)data=projectReviews(data,await journal.queued())
      if(state.locked || seq!==stateRequest)return
      const card = state.card
      if (card && sync.cards && cursor.edition && cursor.edition !== sync.edition) {
        if (state.dirty || state.busy || state.conflict) {
          if (!state.verified) update({verified:true,error:''})
          return
        }
        update({verified:true,exam:data,card:null,comment:'',dirty:false,conflict:null,error:''})
        remember()
        return
      }
      const remote = card && data.cards.find(r=>r.id===card.id)?.review
      if (remote && remote.version > card.review.version && !state.busy) {
        if (state.dirty) update({verified:true,error:'',exam:data,conflict:remote})
        else update({verified:true,error:'',exam:data,card:{...card,review:remote},comment:remote.comment})
      } else update({verified:true,error:'',exam:data})
      remember()
    } catch { if (!state.locked && seq===stateRequest) update({verified:!!state.exam,error:state.exam?'':'network'}) }
  }
  async function loadCard(id, stillWanted = () => true) {
    const cached = state.exam.cards.find(row => row.id === id)
    const data=cached?.a ? cached : (await request('card',{id})).data
    if (!key || now() >= deadline) return lock()
    if (!stillWanted()) return
    update({card:data,exam:mergeReview(id,data.review,true),comment:data.review.comment,dirty:false,conflict:null})
    if(state.exam.batchReviews && !cached?.opened) void recordOpen(id)
    // Batch-mode opens are recorded separately from rendering.
    // The full exam snapshot is written after synchronization.
    if (!cached?.opened && !state.exam.batchReviews) remember()
  }
  async function action(fn) {
    if (now() >= deadline) return lock()
    if (state.locked || !state.verified || state.busy) return
    update({busy:true,error:''})
    try {await fn()} catch {if (!state.locked) update({error:'network'})}
    finally {if (!state.locked) update({busy:false})}
  }
  async function persist(verdict, version=state.card.review.version, clear=false) {
    const id=state.card.id
    const submitted = state.comment
    if(verdict==='fix' && !submitted.trim()){
      const review=state.conflict ?? state.card.review
      update({card:{...state.card,review},exam:mergeReview(id,review),comment:review.comment,dirty:false,conflict:null})
      return 'unchanged'
    }
    let status,data
    if(batching() && (verdict || clear)){
      const op={kind:'review',op:crypto.randomUUID().replaceAll('-',''),at:now(),id,verdict,comment:submitted,version}
      if(clear)op.clear=true
      await queue.add(op,deadline)
      if(!key || now()>=deadline){lock();return false}
      data={review:{verdict,comment:submitted,version:version+1}}
    }else ({status,data}=await request('review',{id,verdict,comment:submitted,version}))
    if (status===409) { update({conflict:data.review});return false }
    ++stateRequest
    const comment = state.comment === submitted ? data.review.comment : state.comment
    update({exam:mergeReview(id,data.review),card:{...state.card,review:data.review},
      dirty:comment!==data.review.comment,comment,conflict:null})
    remember()
    return true
  }
  return {
    snapshot:()=>state, subscribe(fn){listeners.add(fn);return ()=>listeners.delete(fn)},refresh,
    async chatSecret(){
      if(!state.canChat || state.locked || !key)throw Error('locked')
      return new TextEncoder().encode('expert-chat:'+key)
    },
    async chat(bank,lang){
      if(!state.canChat || state.locked)throw Error('locked')
      const {data}=await request('state',{chat:bank,lang,multilingual:true})
      const fallback=data.availableLanguages?.[0]===data.lang && !data.availableLanguages.includes(lang)
      if(data.bank!==bank || (data.lang!==lang && !fallback) || !Array.isArray(data.entries))throw Error('network')
      return data
    },
    async catalog(){
      const {data}=await request('state',{catalog:true})
      return Array.isArray(data.catalog) ? data.catalog : []
    },
    async saveFollowup(row,verdict,comment){
      if(state.locked || now()>=deadline){lock();return false}
      const {status,data}=await request('review',{id:row.id,round:row.round,verdict,comment,version:row.review.version})
      if(state.locked || now()>=deadline){lock();return false}
      ++stateRequest
      update({exam:{...state.exam,followups:state.exam.followups.map(item=>
        item.id===row.id && item.round===row.round ? {...item,review:data.review} : item)}})
      remember()
      return status===200
    },
    flush,
    dispose(){clearTimeout(expiryTimer);queue?.dispose();listeners.clear()},
    edit(comment){update({comment,dirty:comment!==state.card.review.comment})},
    open(id, pendingVerdict){
      if (state.locked || !state.verified || state.conflict) return
      if (state.destination !== undefined) {
        update({destination:id})
        return
      }
      if (state.busy) return
      update({destination:id})
      return action(async()=>{
        if (state.dirty && !await persist(pendingVerdict ?? state.card.review.verdict)) return
        while (!state.locked) {
          const target = state.destination
          if (target === null) {
            update({card:null,comment:'',dirty:false})
            return
          }
          if (target === state.card?.id) return
          try { await loadCard(target, () => state.destination === target) }
          catch (error) { if (state.destination === target || state.locked) throw error }
          if (state.destination === target) return
        }
      }).finally(()=>update({destination:undefined}))
    },
    clearVerdict(){return action(async()=>{
      if(state.card?.review.verdict && !state.conflict)await persist(null,state.card.review.version,true)
    })},
    save(verdict, advance=false, afterSave){return action(async()=>{
      if (state.conflict) return
      const saved=await persist(verdict)
      if(saved!==true)return
      afterSave?.()
      if (advance) {
        if(!key || now()>=deadline) return lock()
        const rows=state.exam.cards,index=rows.findIndex(r=>r.id===state.card.id)
        if (index+1<rows.length) await loadCard(rows[index+1].id)
        else update({card:null,comment:''})
      }
    })},
    acceptRemote(){const review=state.conflict
      update({exam:mergeReview(state.card.id,review),card:{...state.card,review},comment:review.comment,dirty:false,conflict:null})},
    keepComment(verdict){return action(()=>persist(verdict ?? state.conflict.verdict,state.conflict.version))},
  }
}
