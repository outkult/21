import React,{useLayoutEffect,useState} from 'react'
import {useReducedMotion,useSpring} from 'motion/react'
import {chooseBank,snapshot} from '../../shared/reader'
import Study from './Study'
import {savedPage,rememberPage} from './page'
import Exam from './Exam'
import Schedule from './Schedule'
import Navigation from './Navigation'
import {artworkEvents} from './Artwork'

export default function Student({state,session,status}){
  const [tab,setTab]=useState(()=>[1,2].includes(savedPage(state).tab)?savedPage(state).tab:0)
  useLayoutEffect(()=>{
    rememberPage(state,{tab})
  },[tab,state.bank,state.lang])
  const [expanded,setExpanded]=useState(false)
  const reduced=useReducedMotion()
  const compact=tab===0&&!expanded
  // Both halves of the control follow one interruptible spring.
  const fold=useSpring(1,{stiffness:210,damping:29,restDelta:.001,restSpeed:.01})
  useLayoutEffect(()=>{
    const target=compact?1:0
    if(reduced)fold.jump(target)
    else fold.set(target)
  },[compact,fold,reduced])
  function select(next){
    setExpanded(false)
    setTab(next)
  }
  async function study(bank){
    if(bank!==state.bank)await chooseBank(bank)
    if(snapshot().bank===bank)select(0)
  }
  return <main className="student" data-compact={compact||undefined} data-welcome={tab===0 && !state.history.length || undefined} {...artworkEvents}
    onKeyDown={event=>{if(expanded && event.key==='Escape')setExpanded(false)}}
    onPointerDownCapture={event=>{if(expanded && !event.target.closest('.reader-nav'))setExpanded(false)}}>
    <div className="student-status">{status}</div>
    <Study fold={fold} expanded={expanded} key={state.bank+'-'+state.lang} state={state} active={tab===0}/>
    <Exam key={[state.bank,state.lang,state.edition].join('-')} state={state} sample={session?.sample} active={tab===1}/>
    <Schedule state={state} calendar={session?.schedule} active={tab===2} study={study}/>
    <Navigation fold={fold} compact={compact} expand={()=>setExpanded(true)} lang={state.lang} tab={tab} onSelect={select}/>
  </main>
}
