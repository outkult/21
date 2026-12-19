// The credential-specific slot comes from the device store. Only navigation
// metadata goes here. Every card and conversation still requires a valid grant.
let store,tabPosition

export function replaceTabPosition(view){
  history.replaceState(view,'')
  tabPosition=history.state
}

// Only the overview and the open deck are history stops. Turns and flips
// keep replacing the deck bookmark, including when a card resumes on load.
export function openStudyEntry(){
  const view=history.state
  if(view?.studyDeck)return
  replaceTabPosition({...view,studyDeck:false,studentPage:{...view?.studentPage,studyCard:null}})
  history.pushState({...view,studyDeck:true},'')
  tabPosition=history.state
}

export function trackStudyEntry(change){
  function pop({state}){
    if(typeof state?.studyDeck!=='boolean'||state.resumeSlot!==tabPosition?.resumeSlot)return
    // Keep the latest row offsets, ratings and mode when revisiting the row.
    const card=state.studyDeck ? state.studentPage?.studyCard : null
    replaceTabPosition({...tabPosition,studyDeck:state.studyDeck})
    change(card)
  }
  // The legacy mode guard must not overwrite this navigation.
  window.addEventListener('popstate',pop,{capture:true})
  return ()=>window.removeEventListener('popstate',pop,{capture:true})
}

// Old tabs can still have an Expert entry behind Student. Moving across it
// must not discard the open page or its scroll offset on the next reload.
export function keepTabPosition(){
  if(tabPosition?.resumeSlot && history.state?.resumeSlot===tabPosition.resumeSlot)
    history.replaceState(tabPosition,'')
}

export async function restorePosition(cache,expert=false){
  store=cache
  tabPosition=globalThis.history?.state
  const slot=cache?.resumeSlot
  if(!slot)return
  const current=tabPosition
  if(current?.resumeSlot===slot)return current
  let view
  // Adopt open tabs from before durable bookmarks were introduced.
  if(!current?.resumeSlot && (expert ? current?.home : current?.studentPage && !current.home)){
    view=current
  }else{
    view=await cache.position().catch(()=>null)
    if(store!==cache)return
    if(!view || view.resumeSlot!==slot)view={resumeSlot:slot}
    // Older builds stored the mode with the bookmark shared by every tab.
    delete view.chat
    delete view.reviewMode
  }
  replaceTabPosition({...view,resumeSlot:slot})
  return history.state
}

export function rememberPosition(changes={}){
  const slot=store?.resumeSlot
  const next={...history.state,...changes}
  if(slot)next.resumeSlot=slot
  replaceTabPosition(next)
  if(slot){
    const {home,subject,expertCard,expertLanguage,cardTop,listTop,studentPage}=next
    // Queue the write immediately in the same store as the login's bank selection.
    // The tab's history remains usable if the device has run out of storage.
    store.savePosition({resumeSlot:slot,home,subject,expertCard,expertLanguage,cardTop,listTop,studentPage}).catch(()=>{})
  }
}

// Save during use as mobile browsers can terminate without sending pagehide.
export function trackScroll(node,save){
  let timer,offset
  function flush(){
    // Some browsers collapse the viewport to zero during teardown.
    // Only commit a pending scroll event and never sample layout on close.
    if(timer===undefined)return
    clearTimeout(timer)
    timer=undefined
    save(offset)
  }
  function schedule(){
    offset=node===window ? window.scrollY : node.scrollTop
    if(timer===undefined)timer=setTimeout(flush,400)
  }
  function visibility(){if(document.hidden)flush()}
  node.addEventListener('scrollend',flush)
  node.addEventListener('scroll',schedule,{passive:true})
  window.addEventListener('pagehide',flush)
  document.addEventListener('visibilitychange',visibility)
  return ()=>{
    clearTimeout(timer)
    node.removeEventListener('scrollend',flush)
    node.removeEventListener('scroll',schedule)
    window.removeEventListener('pagehide',flush)
    document.removeEventListener('visibilitychange',visibility)
  }
}
