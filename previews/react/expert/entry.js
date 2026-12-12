import {savedExpertKey} from './device.js'

export async function openExpertReview(incoming) {
  history.replaceState(incoming ? null : history.state, '', location.pathname + location.search)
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
