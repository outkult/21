import {savedExpertKey} from './device.js'
import {setReviewTab} from './mode.js'

export async function openExpertReview(incoming) {
  history.replaceState(incoming ? null : history.state, '', location.pathname + location.search)
  // Keep a review card already open during the upgrade. A newly supplied
  // key or a fresh tab always starts in Student, regardless of saved cards.
  if(incoming || !history.state)setReviewTab(false)
  else if(history.state.reviewMode==null && history.state.expertCard && !history.state.chat)setReviewTab(true)
  let key = incoming
  try {
    if (incoming) {
      if (incoming !== sessionStorage.getItem('21-expert-key')) sessionStorage.removeItem('21-expert-language')
      sessionStorage.setItem('21-expert-key', incoming)
    }
    else key = sessionStorage.getItem('21-expert-key')
  } catch { /* The supplied key can still open this page without session storage. */ }
  if (!key) key = await savedExpertKey().catch(() => null)
  if (!key) return import('../main.jsx').then(({mountReader}) => mountReader(true))
  return import('./Review.jsx').then(({ mount }) => mount(key))
}
