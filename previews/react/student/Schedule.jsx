import Globe from '../Globe'
import {languageNames} from '../expert/languages'
import {changeLanguage} from '../../shared/reader'
import useScreen from './useScreen'
import {savedPage,rememberPage} from './page'
import React,{useLayoutEffect,useRef,useState} from 'react'
import Artwork from './Artwork'
import Subjects,{programTitle,SubjectChevron} from '../expert/Subjects'
import {lessonCopy} from './lessons'
import cells from './art/cells.webp'
import './schedule.css'

const bankLabel={fa:'بانک سوالات',en:'Exam bank',ru:'Экзамен',fr:'Banque d’examen',ar:'بنك الامتحان'}

function BankChooser({banks,bank,lang,busy,onSelect}){
  const [open,setOpen]=useState(false)
  const title=banks?.find(option=>option.id===bank)?.title
  if(!banks || banks.length<2)return title?<bdi className="single-bank">{title}</bdi>:null
  const catalog=banks.map(option=>({...option,reader_course:option.id,subject:option.title,status:'ready'}))
  return <Subjects exam={bank} catalog={catalog} lang={lang} open={open} setOpen={setOpen}
    label={bankLabel[lang]+' '+title} inComposer disabled={busy} onSelect={onSelect}>
    <span><bdi>{title}</bdi><SubjectChevron/></span>
  </Subjects>
}

const copy={
  fa:['ادامه','شروع مطالعه','باز کردن با','نمونه','ماه قبل','ماه بعد','امتحانی نیست'],
  ru:['Продолжить','Начать подготовку','Открыть за','Пример','Предыдущий месяц','Следующий месяц','Нет экзаменов'],
  en:['Continue','Start studying','Unlock for','Preview','Previous month','Next month','No exams'],
  fr:['Continuer','Commencer','Ouvrir pour','Aperçu','Mois précédent','Mois suivant','Aucun examen'],
  ar:['متابعة','ابدأ الدراسة','فتح مقابل','معاينة','الشهر السابق','الشهر التالي','لا امتحانات'],
}
function Chevron({direction='next'}){
  return <svg className={'chevron '+direction} viewBox="0 0 28 28" aria-hidden="true">
    <path d="M11 7L18 14L11 21" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
  </svg>
}

function Calendar({state,calendar,study,page}){
  const {bank,banks,lang,busy}=state
  const t=copy[lang], lesson=lessonCopy(lang)
  const [month,move]=useState(0)
  const [expanded,open]=useState(()=>calendar.events.find(row=>row.slide)?.id)
  const [sample,show]=useState(null)
  const [access,setAccess]=useState({})
  const title=id=>banks.find(b=>b.id===id)?.title
  const date=(day,format)=>new Date(calendar.year,calendar.month+month,day).toLocaleDateString(lang,format).replace(/ г\.$/,'')
  const price=row=><bdi dir="ltr">{row.price} ₽</bdi>
  useLayoutEffect(()=>{
    setAccess(old=>({...old,[bank]:'started'}))
    show(old=>old?.id===bank?null:old)
  },[bank])
  useLayoutEffect(()=>{page.current?.scrollTo(0,0)},[sample,month,page])
  function unlock(row){
    setAccess(old=>({...old,[row.id]:'opened'}))
    show(null)
  }
  function select(row){
    if(row.owned || access[row.id]==='started')return study(row.id)
    if(expanded===row.id && row.slide && !access[row.id])return show(row)
    open(expanded===row.id?null:row.id)
  }
  if(sample)return <article key="preview" className="reader-card preview">
    <button className="back" type="button" onClick={()=>show(null)}>
      <Chevron direction="previous"/>{date(sample.day,{day:'numeric',month:'long'})}
    </button>
    <h1>{title(sample.id)}</h1>
    <h2>{lesson.cells}</h2>
    <Artwork src={cells}/>
    <p className="explanation">{lesson.cellsAnswer}</p>
    <button type="button" className="action" onClick={()=>unlock(sample)}><span>{t[2]} {price(sample)}</span></button>
  </article>
  return <article key={month} className="reader-card agenda">
    <div className="month">
      <h1 aria-live="polite">{date(1,{month:'long',year:'numeric'})}</h1>
      <button type="button" aria-label={t[4]} onClick={()=>move(month-1)}><Chevron direction="previous"/></button>
      <button type="button" aria-label={t[5]} onClick={()=>move(month+1)}><Chevron/></button>
    </div>
    {month!==0?<p className="explanation">{t[6]}</p>:calendar.events.map(row=>{
      const {id,day}=row
      const opened=id===expanded
      const ready=access[id]==='opened'
      const canContinue=row.owned||access[id]==='started'
      const preview=opened && row.slide && !canContinue && !ready
      return <section key={id} className="exam-date" data-day={day}>
        <div className="subject-line">
        <button type="button" className="date-line" aria-expanded={canContinue||preview?undefined:opened}
          disabled={busy&&canContinue} onClick={()=>select(row)}>
          <span className="day"><Artwork src={row.art} alt={String(day)}/></span>
          <span className="subject"><bdi>{title(id)}</bdi>
            {canContinue&&<small>{t[0]} <span aria-hidden="true">{lang==='ar'?'↖':'↗'}</span></small>}</span>
          {!preview&&<Chevron direction={opened&&!canContinue?'down':'next'}/>}
        </button>
        {preview&&<button type="button" className="date-toggle" aria-label={title(id)} aria-expanded="true"
          onClick={()=>open(null)}><Chevron direction="down"/></button>}
        </div>
        {opened&&!canContinue&&<div className="offer" data-ready={ready}>
          {row.slide&&(ready?<div className="slide"><Artwork src={row.slide}/></div>
            :<button className="slide" type="button" aria-label={t[3]} onClick={()=>show(row)}><Artwork src={row.slide}/></button>)}
          <button type="button" className="action" disabled={ready&&busy} onClick={()=>ready?study(id):unlock(row)}>
            {ready?t[1]:price(row)}
          </button>
        </div>}
      </section>
    })}
  </article>
}

export default function Schedule({state,active,calendar,study}){
  const page=useRef(null)
  const screen=useScreen(page,active)
  const [visited,setVisited]=useState(false)
  useLayoutEffect(()=>{
    if(!active || calendar)return
    const node=page.current
    node.scrollTop=savedPage(state).scheduleTop??0
    const save=()=>rememberPage(state,{scheduleTop:node.scrollTop})
    window.addEventListener('pagehide',save)
    document.addEventListener('visibilitychange',save)
    return ()=>{
      window.removeEventListener('pagehide',save)
      document.removeEventListener('visibilitychange',save)
    }
  },[active,calendar,state.bank,state.lang])
  useLayoutEffect(()=>{if(active)setVisited(true)},[active])
  return <section className="pages schedule" aria-label={state.t[4]} {...screen}>
    {(visited||active)&&(calendar?<Calendar state={state} calendar={calendar} study={study} page={page}/>
      :<article className="reader-card agenda">
        {state.banks?.length ? <div className="schedule-bar">
          <h1>
            <BankChooser banks={state.banks} bank={state.bank} lang={state.lang} busy={state.busy} onSelect={study}/>
          </h1>
          {state.canChangeLanguage && <Globe size={25} className="schedule-language" selected={state.lang}
            available={Object.keys(languageNames).filter(code=>state.availableLanguages.includes(code))} disabled={state.busy} onChange={changeLanguage}/>}
        </div> : null}
        {state.dates?.map((date,i)=><section className="exam-date" key={date}>
          <h2>{state.t[i+6]}</h2><bdi dir="ltr">{date}</bdi>
        </section>)}
        {[...new Set(state.banks?.map(bank=>bank.program))].map(program=>
          <section key={program} className="course-list">
            <h2>{programTitle(program,state.lang)}</h2>
            {state.banks.filter(bank=>bank.program===program).map(bank=>
              <button type="button" key={bank.id} disabled={state.busy} onClick={()=>study(bank.id)}>
                <span><bdi>{bank.title}</bdi><small>{state.t[2]} {bank.year} · {state.t[3]} {bank.semester}</small></span>
                <Chevron/>
              </button>)}
          </section>)}
      </article>)}
  </section>
}
