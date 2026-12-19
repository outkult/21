import React,{useId,useState} from 'react'
import {invalidKeyMessage,languages,retryLabel,years} from '../shared/reader'
import {isRTL} from './expert/languages'
import {ConnectionIcon} from './HeaderStatus'
import ReaderCard,{ReaderScreen} from './ReaderCard'
import CardActions from './CardActions'
import FloatInput from './smoothui/FloatInput'
import {Envelope} from './student/TicketArt'

const copy={
  ru:['Не удалось подключиться','эксперт','Подключение','язык','курс','продолжить'],
  en:['Could not connect','expert','Connecting','language','study year','continue'],
  fr:['Connexion impossible','expert','Connexion en cours','langue','année d’études','continuer'],
  ar:['تعذر الاتصال','الخبير','جار الاتصال','اللغة','السنة الدراسية','متابعة'],
  fa:['اتصال برقرار نشد','کارشناس','در حال اتصال','زبان','سال تحصیلی','ادامه']
}

function AccessCard({lang,children}){
  return <ReaderScreen className="access" lang={lang} dir={isRTL(lang)?'rtl':'ltr'}>
    <ReaderCard>{children}</ReaderCard>
  </ReaderScreen>
}

export function AccessMessage({lang,message,busy,retry,label,back}){
  const [network,expert,connecting]=copy[lang]
  const [pending,setPending]=useState(false)
  async function attempt(){
    setPending(true)
    try{await retry()}finally{setPending(false)}
  }
  return <AccessCard lang={lang}>
    <div className="access-message" role="status" aria-live="polite">
      {busy?<span className="chat-thinking-dots" aria-label={connecting} role="img"><i/><i/><i/></span>:<>
        {retry&&<ConnectionIcon offline/>}
        <h1>{message||network}</h1>
      </>}
    </div>
    {!busy&&retry&&<CardActions onClick={attempt} disabled={pending} aria-busy={pending}
      secondary={back&&{label:expert,onClick:back}}>{pending?connecting:label||retryLabel[lang]}</CardActions>}
  </AccessCard>
}

export default function Access({state,onKey,onSetup,retry,back}){
  const {screen,lang,busy,error}=state
  const errorId=useId()
  const [language,setLanguage]=useState('en')
  const [year,setYear]=useState(1)
  if(screen==='license')return <AccessCard lang="en">
    <div className="access-message"><Envelope label="21"/></div>
    <div className="access-key">
      <FloatInput label="key" value={state.key} disabled={busy} onChange={onKey}
        inputClassName="reader-field" labelClassName="license-label"
        describedBy={error?errorId:undefined} invalid={error===invalidKeyMessage||undefined}/>
      <p className="access-error" id={errorId} role="status">{error}</p>
    </div>
  </AccessCard>
  if(screen==='setup'){
    const [,,,languageLabel,yearLabel,go]=copy[language]
    return <AccessCard lang={language}>
      <form className="access-setup" onSubmit={event=>{event.preventDefault();onSetup(language,year)}}>
        <div className="access-message"><Envelope label="21"/></div>
        <label>{languageLabel}<select className="reader-field" value={language} onChange={e=>setLanguage(e.target.value)}>
          {languages.map(l=><option key={l.value} value={l.value}>{l.label}</option>)}
        </select></label>
        <label>{yearLabel}<select className="reader-field" value={year} onChange={e=>setYear(+e.target.value)}>
          {years.map(y=><option key={y}>{y}</option>)}
        </select></label>
        {error&&<p className="access-error" role="alert">{error}</p>}
        <CardActions type="submit" disabled={busy}>{go}</CardActions>
      </form>
    </AccessCard>
  }
  return <AccessMessage lang={lang} busy={screen!=='reconnect'} retry={retry} back={back}/>
}
