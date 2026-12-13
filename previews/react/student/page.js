import {rememberPosition} from '../../shared/resume.js'
export function savedPage({bank,lang}){
  const page=history.state?.studentPage
  return page && page.bank===bank && page.lang===lang ? page : {}
}

export function rememberPage(state,changes){
  const {bank,lang}=state
  rememberPosition({studentPage:{...savedPage(state),bank,lang,...changes}})
}
