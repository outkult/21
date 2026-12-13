// The credential-specific slot comes from the device store. Only navigation
// metadata goes here. Every card and conversation still requires a valid grant.
let store

export async function restorePosition(cache,expert=false){
  store=cache
  const slot=cache?.resumeSlot
  if(!slot)return
  const current=history.state
  if(current?.resumeSlot===slot)return current
  let view
  // Adopt open tabs from before durable bookmarks were introduced.
  if(!current?.resumeSlot && (expert ? current?.home : current?.studentPage && !current.home)){
    view=current
  }else{
    view=await cache.position().catch(()=>null)
    if(store!==cache)return
    if(!view || view.resumeSlot!==slot)view={resumeSlot:slot}
    if(expert && view.chat){
      // A new tab has no previous Expert entry for Back to return to.
      history.replaceState({...view,chat:false,studentPage:null},'')
      history.pushState(view,'')
      return view
    }
  }
  history.replaceState({...view,resumeSlot:slot},'')
  return history.state
}

export function rememberPosition(changes={},push=false){
  const slot=store?.resumeSlot
  const next={...history.state,...changes}
  if(slot)next.resumeSlot=slot
  if(push)history.pushState(next,'')
  else history.replaceState(next,'')
  if(slot){
    const {home,subject,expertCard,expertLanguage,cardTop,listTop,chat,studentPage}=next
    // Queue the write immediately in the same store as the login's bank selection.
    // The tab's history remains usable if the device has run out of storage.
    store.savePosition({resumeSlot:slot,home,subject,expertCard,expertLanguage,cardTop,listTop,chat,studentPage}).catch(()=>{})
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
