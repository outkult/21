import ReaderCard from '../ReaderCard'
import React from 'react'
import {countdown,today,groupPreference} from './academicDates'
import groups from './winter.json'
import {subjectName} from './examSubjects'

import GroupSearch,{groupTitle} from './GroupSearch'

const subgroup={ru:'подгруппа',en:'subgroup',fr:'sous-groupe',ar:'المجموعة الفرعية',fa:'زیرگروه'}
function Exams({exams,lang}){
  const [day,setDay]=React.useState(today)
  React.useEffect(()=>{
    const refresh=()=>setDay(today())
    const timer=setInterval(refresh,60000)
    document.addEventListener('visibilitychange',refresh)
    return ()=>{
      clearInterval(timer)
      document.removeEventListener('visibilitychange',refresh)
    }
  },[])
  const format=new Intl.DateTimeFormat(lang,{calendar:'gregory',timeZone:'UTC',month:'short',day:'numeric'})
  return <div className="schedule-content exams">
    {exams.map(([date,subject,times])=><section key={date+subject}>
      <time dateTime={date}>{format.formatToParts(Date.parse(date)).map(({type,value})=>
        type==='day'?<strong key={type}>{value}</strong>:type==='month'?<span key={type}>{value}</span>:null)}</time>
      <div>
        <h2>{subjectName(subject,lang)}</h2>
        {times.map(([start,room,part])=><p key={start+room+part}>
          {part&&<>{subgroup[lang]} {part} · </>}<bdi dir="ltr">{start} · {room}</bdi>
        </p>)}
        <p className="countdown">{countdown(date,day,lang)}</p>
      </div>
    </section>)}
  </div>
}

export default function AcademicSchedule({state,settings,tools}){
  const {lang,canChangeLanguage:admin}=state
  const preference=groupPreference(admin,history.state?.resumeSlot,groups)
  const [group,setGroup]=React.useState(preference.read)
  const [editing,edit]=React.useState(false)
  const exams=groups[group]?.exams
  const years=exams&&[...new Set(exams.map(([date])=>date.slice(0,4)))].join('–')
  return <ReaderCard className="academic">
    {tools||<div className="schedule-bar">
      <h1>{group?state.t[4].toLocaleLowerCase(lang):groupTitle(lang)}</h1>
      {group&&settings}
    </div>}
    {!group||editing?<GroupSearch groups={groups} lang={lang}
      cancel={group?()=>edit(false):undefined}
      choose={name=>{setGroup(preference.choose(name));edit(false)}}/>:<>
      {admin?<button type="button" className="group-name" onClick={()=>edit(true)}>
        <bdi dir="ltr">{group} · {years}</bdi>
        <svg width="16" height="16" viewBox="0 0 20 20" fill="none" aria-hidden="true">
          <path d="m5 8 5 5 5-5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
        </svg>
      </button>:<bdi className="group-name" dir="ltr">{group} · {years}</bdi>}
      <Exams exams={exams} lang={lang}/>
    </>}
  </ReaderCard>
}
