import {replaceTabPosition} from '../../shared/resume.js'

const keySlot = '21-expert-key'
// The shared flag selects the authentication path, never the displayed screen.
export const modeSlot = '21-reader-mode'
const tabSlot = '21-review-tab'

export function reviewTab(){
  const {resumeSlot,reviewMode}=history.state??{}
  if(resumeSlot)try{return sessionStorage.getItem(tabSlot)===resumeSlot}catch{}
  return reviewMode===true
}

export function setReviewTab(enabled){
  const slot=history.state?.resumeSlot
  try{
    if(enabled&&slot)sessionStorage.setItem(tabSlot,slot)
    else sessionStorage.removeItem(tabSlot)
  }catch{}
  // Retain the choice on reload even when session storage is disabled.
  replaceTabPosition({...history.state,reviewMode:enabled})
}

export function usesExpertReader(fragment) {
  const params=new URLSearchParams(fragment.slice(1))
  if (params.has('expert')) return true
  if (params.has('key')) return false
  // A reviewer signing in elsewhere must not replace this tab's student license.
  if(globalThis.history?.state?.studentPage && !history.state.home)return false
  try { if (sessionStorage.getItem(keySlot)) return true } catch {}
  try { return localStorage.getItem(modeSlot) === 'expert' } catch { return false }
}

export function rememberExpertMode() {
  try { localStorage.setItem(modeSlot, 'expert') } catch {}
}

export function leaveExpertMode() {
  try { sessionStorage.removeItem(tabSlot) } catch {}
  try { sessionStorage.removeItem(keySlot) } catch {}
  try { localStorage.removeItem(modeSlot) } catch {}
}
