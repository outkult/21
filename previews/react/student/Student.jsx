import {ReaderScreen} from '../ReaderCard'
import {haptic} from './haptics'
import React,{useCallback,useLayoutEffect,useState,useSyncExternalStore} from 'react'
import {useReducedMotion,useSpring} from 'motion/react'
import {chooseBank,snapshot} from '../../shared/reader'
import Study from './Study'
import CardPager from './CardPager'
import {savedPage,rememberPage} from './page'
import Exam from './Exam'
import Schedule from './Schedule'
import Navigation from './Navigation'
import {artworkEvents} from './Artwork'

const wide=globalThis.matchMedia?.('(min-width:1024px) and (min-height:400px)')
function subscribeWide(update){
  wide?.addEventListener('change',update)
  return ()=>wide?.removeEventListener('change',update)
}
const isWide=()=>wide?.matches??false

export default function Student({state,session,status}){
  const [tab,setTab]=useState(()=>session?.openSchedule?2:[1,2].includes(savedPage(state).tab)?savedPage(state).tab:0)
  useLayoutEffect(()=>{
    rememberPage(state,{tab})
  },[tab,state.bank,state.lang])
  const Conversation=session?.Conversation
  const [expanded,setExpanded]=useState(false)
  const reduced=useReducedMotion()
  const wideScreen=useSyncExternalStore(subscribeWide,isWide,()=>false)
  const vertical=wideScreen&&!Conversation
  const compact=!vertical&&!expanded&&(!Conversation||tab===0)
  // The floating book expands into the same tab bar on every page.
  const fold=useSpring(compact?1:0,{stiffness:210,damping:29,restDelta:.001,restSpeed:.01})
  useLayoutEffect(()=>{
    const target=compact?1:0
    if(reduced||vertical)fold.jump(target)
    else fold.set(target)
  },[compact,fold,reduced,vertical])
  const swipe=useCallback(next=>{
    setExpanded(!Conversation&&next===0)
    setTab(next)
  },[Conversation])
  function select(next){
    setExpanded(!Conversation && (next===0 || next!==tab))
    if(next===tab)return
    setTab(next)
    haptic('tab')
  }
  async function study(bank){
    if(bank!==state.bank)await chooseBank(bank)
    if(snapshot().bank===bank)swipe(0)
  }
  const studying=!Conversation&&tab===0
  const pages=<>
    {Conversation
      ? <Conversation fold={fold} expanded={expanded} key={state.bank+'-'+state.lang} state={state} active={tab===0}/>
      : <Study key={state.bank} state={state} active={tab===0}/>}
    <Exam key={[state.bank,state.lang,state.edition].join('-')} state={state} sample={session?.sample} active={tab===1}/>
    <Schedule state={state} calendar={session?.schedule} active={tab===2} study={study} onExpert={session?.returnToExpert}/>
  </>
  return <ReaderScreen className="student" data-compact={compact||undefined} data-rail={vertical||undefined} data-deck={!Conversation||undefined} data-welcome={Conversation && tab===0 && !state.history.length || undefined} {...artworkEvents}
    onKeyDown={event=>{if(expanded && event.key==='Escape')setExpanded(false)}}
    onPointerDownCapture={event=>{if(expanded&&!studying&&!event.target.closest('.reader-nav'))setExpanded(false)}}
    onScrollCapture={event=>{
      if(studying&&expanded&&event.target.matches('.topic-map,.topic-rail,.study-round'))setExpanded(false)
    }}
    onClickCapture={event=>{
      if(studying&&expanded&&event.target.closest('.topic-cover,.card-side'))setExpanded(false)
    }}>
    <div className="student-status">{status}</div>
    {Conversation?pages:<CardPager tab={tab} rtl={['ar','fa'].includes(state.lang)} onSelect={swipe}>
      {pages}
    </CardPager>}
    <Navigation vertical={vertical} floating={!Conversation} fold={fold} compact={compact} expand={()=>setExpanded(true)} lang={state.lang} tab={tab} onSelect={select}/>
  </ReaderScreen>
}
