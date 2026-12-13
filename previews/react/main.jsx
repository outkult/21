import {leaveExpertMode} from './expert/mode.js'
import {openExpertReview} from './expert/entry'
import React, { useEffect, useId, useState, useSyncExternalStore } from 'react'
import { createRoot } from 'react-dom/client'
import SmoothButton from './smoothui/SmoothButton'
import FloatInput from './smoothui/FloatInput'
import HeaderStatus from './HeaderStatus'
import Student from './student/Student'
import {lessonEntries} from './student/lessons'
import './expert/review.css'
import '../../assets/viewport.js'
import {
  subscribe,
  snapshot,
  start, leaveChat, reconnect, retryLabel,
  license,
  invalidKeyMessage,
  setup,
  languages,
  years,
} from '../shared/reader'
import './style.css'
import './student/student.css'

export function Reader({requireLicense,leave,session}) {
  const s = useSyncExternalStore(subscribe, snapshot)
  const licenseErrorId = useId()
  const [lang, setLang] = useState('en'),
    [year, setYear] = useState(1)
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
  if (s.screen === 'loading') return null
  const enteringLicense=s.screen==='license'
  const status=<HeaderStatus lang={s.lang} message={enteringLicense ? '' : s.error} />
  if(chat)return <Student state={s} session={session} status={status}/>
  return (
    <div className="react gate">
      <header>{!enteringLicense && <span className="mark">21</span>}{status}</header>
      <main className="gate-panel">
          {session?.returnToExpert && <button type="button" onClick={session.returnToExpert}>Expert</button>}
          {s.screen === 'renewing' ? <progress aria-label={retryLabel[s.lang]}/> :
            s.screen === 'reconnect' ? <SmoothButton onClick={reconnect}>{retryLabel[s.lang]}</SmoothButton> : enteringLicense ? (<>
            <FloatInput
              label="license key"
              value={s.key}
              describedBy={s.error ? licenseErrorId : undefined}
              invalid={s.error===invalidKeyMessage || undefined}
              onChange={value => {
                const key = value.trim()
                if (/^[A-Za-z0-9_-]{43}$/.test(key)) {
                  leave()
                  openExpertReview(key)
                } else {
                  license(value)
                }
              }}
              disabled={s.busy}
              inputClassName="license-field"
              labelClassName="license-label"
            />
            <p className="license-error" id={licenseErrorId} role="status">{s.error}</p>
          </>) : (
            <form
              onSubmit={(e) => {
                e.preventDefault()
                setup(lang, year)
              }}
            >
              <label>
                language
                <select value={lang} onChange={(e) => setLang(e.target.value)}>
                  {languages.map((l) => (
                    <option key={l.value} value={l.value}>
                      {l.label}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                study year
                <select value={year} onChange={(e) => setYear(+e.target.value)}>
                  {years.map((y) => (
                    <option key={y}>{y}</option>
                  ))}
                </select>
              </label>
              <button className="primary" disabled={s.busy}>
                continue
              </button>
            </form>
          )}
      </main>
    </div>
  )
}
export const root=createRoot(document.getElementById('app'))
export function mountReader(requireLicense=false,session){
  root.render(<Reader session={session} requireLicense={requireLicense} leave={()=>root.render(null)}/>)
}
