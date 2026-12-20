import ReaderCard from '../ReaderCard'
import {haptic} from './haptics'
import CardActions from '../CardActions'
import {trackScroll} from '../../shared/resume.js'
import useScreen from './useScreen'
import React,{useLayoutEffect,useRef,useState} from 'react'
import {practiceTicket} from '../../shared/reader'
import {Question,Rating} from './Question'
import {Envelope,TicketNumber} from './TicketArt'
import {draw,check,remaining,clock,duration,rate,result,retry,restoreTicket,ticketBookmark} from './practice'
import {savedPage,rememberPage} from './page'
import './exam.css'

const copy={
  ru:['Тяните билет','3 вопроса за 20 минут','Вытянуть билет','Билет','Проверить себя','из'],
  en:['Draw a ticket','3 questions in 20 minutes','Draw ticket','Ticket','Check myself','of'],
  fr:['Tirez un sujet','3 questions en 20 minutes','Tirer un sujet','Sujet','Me corriger','sur'],
  fa:['یک برگه بردارید','۳ سوال در ۲۰ دقیقه','یک برگه بردارید','برگه','مرور پاسخ‌ها','از'],
  ar:['اسحب بطاقة','٣ أسئلة في ٢٠ دقيقة','اسحب بطاقة','بطاقة','راجع إجاباتي','من'],
}


const resultCopy={
  ru:['знаю','повторить','новый билет'],
  en:['known','retry','new ticket'],
  fr:['acquis','revoir','nouveau sujet'],
  ar:['أعرفها','مراجعة','بطاقة جديدة'],
  fa:['بلدم','مرور','برگه جدید'],
}

function Results({lang,number,score,onRetry,onDraw}){
  const [known,repeat,another]=resultCopy[lang]
  const t=copy[lang]
  const missed=score.total-score.known
  return <ReaderCard className="results">
    <h1 tabIndex={-1}>{t[3]} {number.toLocaleString(lang)}</h1>
    <div className="score" role="status">
      <span>{known}</span>
      <strong>{score.known.toLocaleString(lang)} {t[5]} {score.total.toLocaleString(lang)}</strong>
      <svg viewBox="0 0 170 12" aria-hidden="true">
        <path d="M2 9Q73 -3 168 5Q91 2 4 12Z" fill="var(--pencil)"/>
      </svg>
    </div>
    <CardActions onClick={onDraw} secondary={missed>0&&{
      label:repeat+' ('+missed.toLocaleString(lang)+')',onClick:onRetry,
    }}>{another}</CardActions>
  </ReaderCard>
}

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
  const score=result(ticket)
  const studying=ticket && !score && !ticket.review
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
    haptic('ticket')
  }
  const heading=ticket&&<div className="ticket-heading">
    <h1 tabIndex={-1}>{t[3]} {ticket.number}</h1>
    {studying?until?<Countdown seconds={seconds}/>:<span>{resultCopy[lang][1]}</span>:<span>{review+1} {t[5]} {ticket.questions.length}</span>}
  </div>
  return <section className="pages exam" {...screen}>
    {!screen.hidden&&!ticket?<ReaderCard key="draw" className="draw">
      <h1 tabIndex={-1}>{t[0]}</h1>
      <div className="draw-ticket">
        <span className="envelope"><Envelope/></span>
        <span className="duration">{t[1]}</span>
        <CardActions onClick={start}>{t[2]}</CardActions>
      </div>
    </ReaderCard>:score?<Results lang={lang} number={ticket.number} score={score}
      onRetry={()=>setTicket(retry(ticket))} onDraw={start}/>:ticket&&<ReaderCard key={studying?'ticket':review} className={studying?'ticket':'review'}>
      {studying?<>{heading}<ol className={ticket.queue.some(i=>ticket.questions[i].q.length>65)?'long-questions':''}>
        {ticket.queue.map(i=>{
          const {q}=ticket.questions[i]
          return <li key={i}>
          <button className="ticket-question" type="button" onClick={()=>setTicket(check(ticket,i))}>
            <TicketNumber number={i+1}/>
            <span>{lang==='ru'?q.replace(/ ([ив]) /gu,' $1\u00a0'):q}</span>
          </button>
          </li>
        })}
      </ol>
      <CardActions onClick={()=>setTicket(check(ticket))}>{t[4]}</CardActions></>
      :<><section aria-live="polite"><Question heading={heading} bank={state.bank} active={active} question={ticket.questions[review]} lang={lang}/></section>
        <Rating lang={lang} onRate={again=>setTicket(rate(ticket,again))}/></>}
    </ReaderCard>}
  </section>
}
