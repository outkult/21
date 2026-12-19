import {leaveExpertMode} from './expert/mode.js'
import {openExpertReview} from './expert/entry'
import React, { useEffect, useSyncExternalStore } from 'react'
import { createRoot } from 'react-dom/client'
import Access from './Access'
import HeaderStatus from './HeaderStatus'
import Student from './student/Student'
import {lessonEntries} from './student/lessons'
import './expert/review.css'
import '../../assets/viewport.js'
import {
  subscribe,
  snapshot,
  start, leaveChat, reconnect,
  license,
  setup,
} from '../shared/reader'
import './style.css'
import './student/student.css'

export function Reader({requireLicense,leave,session}) {
  const s = useSyncExternalStore(subscribe, snapshot)
  const chat = s.screen === 'reader'
  useEffect(()=>{
    if(!chat)return
    document.documentElement.dataset.student=''
    window.dispatchEvent(new Event('reader-appearance'))
    return ()=>{delete document.documentElement.dataset.student}
  },[chat])
  useEffect(() => {
    start(requireLicense,session,lessonEntries)
    if(session?.returnToExpert)return ()=>leaveChat(session)
  }, [requireLicense,session])
  useEffect(() => {
    if(requireLicense && ['reader','setup'].includes(s.screen)){
      leaveExpertMode()
    }
  },[requireLicense,s.screen])
  if(chat)return <Student state={s} session={session} status={<HeaderStatus lang={s.lang} message={s.error}/>}/>
  return <Access state={s} retry={reconnect} back={session?.returnToExpert} onSetup={setup} onKey={value=>{
    const key=value.trim()
    if(/^[A-Za-z0-9_-]{43}$/.test(key)){
      leave()
      openExpertReview(key)
    }else license(value)
  }}/>
}
export const root=createRoot(document.getElementById('app'))
export function mountReader(requireLicense=false,session){
  root.render(<Reader session={session} requireLicense={requireLicense} leave={()=>root.render(null)}/>)
}
