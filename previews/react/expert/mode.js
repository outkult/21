const keySlot = '21-expert-key'
export const modeSlot = '21-reader-mode'

export function usesExpertReader(fragment) {
  const params=new URLSearchParams(fragment.slice(1))
  if (params.has('expert')) return true
  if (params.has('key')) return false
  try { if (sessionStorage.getItem(keySlot)) return true } catch {}
  try { return localStorage.getItem(modeSlot) === 'expert' } catch { return false }
}

export function rememberExpertMode() {
  try { localStorage.setItem(modeSlot, 'expert') } catch {}
}

export function leaveExpertMode() {
  try { sessionStorage.removeItem(keySlot) } catch {}
  try { localStorage.removeItem(modeSlot) } catch {}
}
