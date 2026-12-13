// The current history entry owns navigation only. Never put credentials,
// question text or answers in browser history.
export function savedPage({bank,lang}){
  const page=history.state?.studentPage
  return page && page.bank===bank && page.lang===lang ? page : {}
}

export function rememberPage(state,changes){
  const {bank,lang}=state
  history.replaceState({...history.state,studentPage:{...savedPage(state),bank,lang,...changes}},'')
}
