import ReaderCard from '../ReaderCard'
import {introCopy,finishIntro,needsIntro} from './intro'
import {TabIcon,tabLabels} from './Navigation'
import CardPage from './CardPage'
import CardActions from '../CardActions'
import React,{useLayoutEffect,useRef,useState,useMemo,useCallback} from 'react'
import {studyIndex,studyQuestion} from '../../shared/reader'
import {flushSync} from 'react-dom'
import {useDeckMotion} from '../CardStack'
import {topicRows,ratedCard} from './topics'
import {coverAt,locateCover,travel,zoomCard} from './studyMotion'
import TopicMap from './TopicMap'
import {StudyDeck} from './StudyCard'
import {restoreStudy,studyBookmark} from '../../shared/studyRound'
import {openStudyEntry,trackStudyEntry,trackScroll} from '../../shared/resume'
import {rememberPage,savedPage} from './page'
import useScreen from './useScreen'
import './study.css'

const copy={
  ru:['Сегодня','Нет доступных вопросов'],
  en:['Today','No questions available'],
  fr:['Aujourd’hui','Aucune question disponible'],
  ar:['اليوم','لا توجد أسئلة متاحة'],
  fa:['امروز','سوالی در دسترس نیست'],
}

function Intro({lang,onStart}){
  const [title,study,exam,schedule,start]=introCopy[lang]
  const descriptions=[study,exam,schedule]
  return <ReaderCard className="study-intro">
    <h1>{title}</h1>
    <dl>{tabLabels(lang).map((label,i)=><div key={label}>
      <dt><TabIcon index={i}/>{label}</dt>
      <dd>{descriptions[i]}</dd>
    </div>)}</dl>
    <CardActions onClick={onStart}>{start}</CardActions>
  </ReaderCard>
}

export default function Study({state,active}){
  const [intro,setIntro]=useState(needsIntro)
  const page=useRef(null)
  const screen=useScreen(page,active)
  if(intro)return <CardPage screen={screen}>
    <Intro lang={state.lang} onStart={()=>{finishIntro();setIntro(false)}}/>
  </CardPage>
  return <Topics state={state} active={active} screen={screen}/>
}

function Topics({state,active,screen}){
  const {bank,lang}=state
  const subject=state.banks?.find(row=>row.id===bank)?.title || state.term
  const [today,empty]=copy[lang]
  const [saved]=useState(()=>savedPage(state))
  const [resume]=useState(()=>restoreStudy(saved.studyCard,studyQuestion))
  const [id,select]=useState(resume?.round.question.id??null)
  const [revealed,reveal]=useState(resume?.revealed??false)
  const [progress,setProgress]=useState(saved.study)
  const map=useRef(null),layer=useRef(null)
  const motion=useDeckMotion()
  const {reduced}=motion
  const busy=useRef(false)
  const pendingHistory=useRef(null)
  const focusPage=useRef(false)
  const bookmark=useRef({queue:resume?.round.queue??[],resumeId:saved.studyCard?.resumeId,top:resume?.top??0})
  const {rows,cards}=useMemo(()=>{
    const rows=topicRows(studyIndex(),bank,lang,subject)
    const cards=[]
    for(const row of rows)for(const card of row.cards){
      card.index=cards.length
      cards.push({...card,row})
    }
    return {rows,cards}
  },[bank,lang,state.edition,subject])
  const index=cards.findIndex(c=>c.id===id)
  const current=cards[index]
  const question=current&&studyQuestion(id)
  const day=new Date().toDateString()
  const count=progress?.day===day?progress.count:0
  function save(top){
    bookmark.current.top=top
    const {queue,resumeId}=bookmark.current
    const studyCard=question?{...studyBookmark({question,queue},revealed,top),resumeId}:null
    rememberPage(state,{study:progress,studyCard})
  }
  useLayoutEffect(()=>{
    if(!question){save(0);return}
    const node=screen.ref.current
    node.scrollTop=bookmark.current.top
    if(focusPage.current&&active)node.focus({preventScroll:true})
    focusPage.current=false
    save(node.scrollTop)
    return trackScroll(node,save)
  },[id,lang,revealed,progress,index,screen.ref,reduced])
  function flip(){
    if(busy.current)return
    focusPage.current=true
    bookmark.current.top=0
    reveal(value=>!value)
  }
  // Zooming across a row boundary briefly exposes the actual scrollable overview.
  const navigate=useCallback(async (next,rating=null,restored=null)=>{
    if(busy.current||!map.current)return
    const source=map.current,from=index
    const target=cards[next]
    const across=current&&target&&current.row!==target.row
    busy.current=true
    try{
      if(current&&(!target||across)){
        // Keep the overview exactly where it was tapped, even if the user
        // swipes away and back. Only reveal an offscreen destination on exit.
        locateCover(source,from)
        await zoomCard(source,layer.current,from,false,reduced)
        if(!source.isConnected)return
        flushSync(()=>select(null))
        if(!target){
          coverAt(source,from)?.focus({preventScroll:true})
          return
        }
        await travel(source,next,reduced)
        if(!source.isConnected)return
      }
      if(!target)return
      if(!current)openStudyEntry()
      bookmark.current={queue:restored?.round.queue??rating?.queue??bookmark.current.queue,
        resumeId:restored?.resumeId??rating?.resumeId,top:restored?.top??0}
      function show(){
        focusPage.current=true
        if(rating)setProgress(old=>({day,count:old?.day===day?old.count+1:1}))
        reveal(restored?.revealed??false)
        select(target.id)
      }
      if(!current||across){
        flushSync(show)
        await zoomCard(source,layer.current,next,true,reduced)
      }else show()
      return true
    }finally{
      busy.current=false
      pendingHistory.current?.()
    }
  },[cards,current,index,reduced,day])
  useLayoutEffect(()=>{
    if(!active)return
    if(current&&!busy.current)openStudyEntry()
    return trackStudyEntry(saved=>{
      function apply(){
        pendingHistory.current=null
        if(!saved)return navigate(-1)
        const restored=restoreStudy(saved,studyQuestion)
        const target=cards.findIndex(card=>card.id===saved.id)
        if(restored&&target>=0)navigate(target,null,{...restored,resumeId:saved.resumeId})
      }
      if(busy.current)pendingHistory.current=apply
      else apply()
    })
  },[active,current,cards,navigate])
  const close=()=>{
    if(busy.current)return
    if(history.state?.studyDeck)history.back()
    else navigate(-1)
  }
  function move(delta,fromPan=false){
    if(busy.current||!cards[index+delta])return false
    if(!fromPan)motion.beginMotion()
    return navigate(index+delta)
  }
  function rate(again){
    const {queue,resumeId}=bookmark.current
    const result=ratedCard(cards,index,again,queue,resumeId)
    motion.beginMotion()
    navigate(result.index,result)
  }
  if(!cards.length)return <CardPage screen={screen}><ReaderCard><h2 role="status">{empty}</h2></ReaderCard></CardPage>
  return <div className="study-stack topic-study" inert={!active} aria-hidden={!active||undefined}>
    <TopicMap state={state} rows={rows} subject={subject} today={today} count={count} open={navigate} map={map} hidden={!!question}/>
    {question&&<StudyDeck {...{state,active,screen,layer,current,move,close,flip,rate,revealed,busy,motion}}/>}
  </div>
}
