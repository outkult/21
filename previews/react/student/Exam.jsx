import {trackScroll} from '../../shared/resume.js'
import useScreen from './useScreen'
import React,{useLayoutEffect,useRef,useState} from 'react'
import {practiceTicket} from '../../shared/reader'
import IllustratedAnswer from '../expert/IllustratedAnswer'
import Artwork from './Artwork'
import Diagram from './Diagram'
import {draw,check,remaining,clock,duration,rate,restoreTicket,ticketBookmark} from './practice'
import {savedPage,rememberPage} from './page'
import envelope from './art/envelope.webp'
import first from './art/1.webp?no-inline'
import second from './art/2.webp?no-inline'
import third from './art/3.webp?no-inline'
import './exam.css'

const copy={
  ru:['Тяните билет','3 вопроса · 20 минут','Вытянуть билет','Билет','Проверить себя','из','Повторить','Знаю'],
  en:['Draw a ticket','3 questions · 20 minutes','Draw ticket','Ticket','Check myself','of','Review again','Got it'],
  fr:['Tirez un sujet','3 questions · 20 minutes','Tirer un sujet','Sujet','Me corriger','sur','À revoir','Acquis'],
  fa:['یک برگه بردارید','۳ سوال · ۲۰ دقیقه','یک برگه بردارید','برگه','مرور پاسخ‌ها','از','نیاز به مرور','بلدم'],
  ar:['اسحب بطاقة','٣ أسئلة · ٢٠ دقيقة','اسحب بطاقة','بطاقة','راجع إجاباتي','من','أراجعها','أعرفها'],
}
const numerals=[first,second,third]

function Countdown({seconds}){
  return <div role="timer" className="countdown">
    <bdi dir="ltr">{clock(seconds)}</bdi>
    <svg viewBox="0 0 30 30" fill="none" strokeWidth="2.5" aria-hidden="true">
      <circle cx="15" cy="15" r="12.5" stroke="var(--line)"/>
      <circle cx="15" cy="15" r="12.5" pathLength="1" stroke="var(--pencil)" strokeLinecap="round"
        strokeDasharray="1" strokeDashoffset={1-seconds/duration} transform="rotate(-90 15 15)"/>
    </svg>
  </div>
}

function Review({question,lang,bank,active}){
  return <>
    <h2 tabIndex={-1}>{question.q}</h2>
    {question.drawing&&<Artwork src={question.drawing}/>}
    <IllustratedAnswer Diagram={Diagram} bank={bank} active={active} card={{id:question.id,a:{[lang]:question.a}}} lang={lang}/>
  </>
}

export default function Exam({state,active,sample}){
  const {lang}=state
  const t=copy[lang]
  const [ticket,setTicket]=useState(()=>sample?null:restoreTicket(savedPage(state).ticket,practiceTicket))
  useLayoutEffect(()=>{
    if(!sample)rememberPage(state,{ticket:ticketBookmark(ticket)})
  },[ticket,sample,state.bank,state.lang])
  const resumeTop=useRef(savedPage(state).examTop)
  const [seconds,setSeconds]=useState(duration)
  const page=useRef(null), count=useRef(ticket?.number??0)
  const screen=useScreen(page,active,ticket)
  const review=ticket?.queue[0]
  const studying=ticket && !ticket.review
  const until=studying?ticket.until:null
  useLayoutEffect(()=>{
    if(!active || !until)return
    let timer
    function update(){
      clearTimeout(timer)
      if(document.hidden)return
      const left=remaining(ticket,Date.now())
      setSeconds(left)
      if(!left)setTicket(check(ticket))
      else timer=setTimeout(update,Math.max(10,until-(left-1)*1000-Date.now()))
    }
    update()
    document.addEventListener('visibilitychange',update)
    return ()=>{clearTimeout(timer);document.removeEventListener('visibilitychange',update)}
  },[active,until,ticket])
  useLayoutEffect(()=>{
    page.current.scrollTop=resumeTop.current??0
    resumeTop.current=undefined
    if(active && !page.current.contains(document.activeElement)){
      page.current.querySelector(ticket?.review?'h2':'h1')?.focus({preventScroll:true})
    }
  },[ticket])
  useLayoutEffect(()=>{
    if(!active || sample)return
    const node=page.current
    const save=top=>rememberPage(state,{examTop:top})
    save(node.scrollTop)
    return trackScroll(node,save)
  },[active,ticket,sample,state.bank,state.lang])
  function start(){
    const preview=sample?.bank===state.bank ? sample : null
    const useSample=preview && count.current===0
    const cards=practiceTicket(useSample?sample.ids:undefined)
    if(!cards.length)return
    const questions=useSample?sample.prepare(cards,lang):cards
    const number=(preview?.number??1)+count.current++
    setSeconds(duration)
    setTicket(draw(number,questions,Date.now()))
  }
  return <section className="pages exam" {...screen}>
    {!screen.hidden&&!ticket?<article className="reader-card draw">
      <h1 tabIndex={-1}>{t[0]}</h1>
      <button type="button" className="draw-ticket" onClick={start} aria-label={t[2]}>
        <span className="envelope"><Artwork src={envelope}/></span>
        <span className="duration">{t[1]}</span>
        <span className="action">{t[2]}</span>
      </button>
    </article>:ticket&&<article className={'reader-card '+(studying?'ticket':'review')}>
      <div className="ticket-heading">
        <h1 tabIndex={-1}>{t[3]} {ticket.number}</h1>
        {studying?<Countdown seconds={until?seconds:0}/>:<span>{review+1} {t[5]} {ticket.questions.length}</span>}
      </div>
      {studying?<><ol className={ticket.questions.some(({q})=>q.length>65)?'long-questions':''}>
        {ticket.questions.map(({q},i)=><li key={i}>
          <button type="button" onClick={()=>setTicket(check(ticket,i))}>
            <Artwork src={numerals[i]} alt={String(i+1)}/>
            <span>{lang==='ru'?q.replace(/ ([ив]) /gu,' $1\u00a0'):q}</span>
          </button>
        </li>)}
      </ol>
      <button type="button" className="action" onClick={()=>setTicket(check(ticket))}>{t[4]}</button></>
      :<><section key={review} aria-live="polite" tabIndex={0}><Review bank={state.bank} active={active} question={ticket.questions[review]} lang={lang}/></section>
        <div className="rating">
          <button className="action secondary" type="button" onClick={()=>setTicket(rate(ticket,true,Date.now()))}>{t[6]}</button>
          <button className="action" type="button" onClick={()=>setTicket(rate(ticket,false,Date.now()))}>{t[7]}</button>
        </div></>}
    </article>}
  </section>
}
