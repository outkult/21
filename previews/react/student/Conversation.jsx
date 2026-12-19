import ReaderCard from '../ReaderCard'
import {CardButton} from '../CardActions'
import useScreen from './useScreen'
import React,{useCallback,useEffect,useLayoutEffect,useRef,useState} from 'react'
import {motion,useIsPresent} from 'motion/react'
import {ask,search} from '../../shared/reader'
import ComposerField,{Matches} from './ComposerField'
import IllustratedAnswer from '../expert/IllustratedAnswer'
import Breathing from './Breathing'
import Forearm from './Forearm'
import Artwork from './Artwork'
import Model from './Model'
import {prepareReply} from './modelAssets'
import Diagram from './Diagram'
import {threeLessons} from './models'
import {lessonCopy,lessonEntries,lessonOf,isArm,recallMode,anatomySuggestions,relatedLesson} from './lessons'
import recall from './art/recall.webp'
import cells from './art/cells.webp'

const thinkingLabel={fa:'در حال فکر کردن',en:'Thinking',ru:'Думаю',fr:'Réflexion',ar:'أفكر'}


function Reply({message,bank,lang,onAsk,mode,reveal,active,armPose}){
  const lesson=lessonOf(message)
  const t=lessonCopy(lang)
  const [angle,setAngle]=useState(()=>lesson==='arm'?2:armPose.current)
  if(threeLessons.includes(lesson)||lesson==='pupil')return <Model lesson={lesson} lang={lang} active={active}/>
  if(lesson==='breathing')return <Breathing lang={lang} active={active} onRecall={()=>onAsk(t.recall)}/>
  if(isArm(lesson))return <Forearm lang={lang} muscles={lesson==='muscles'} position={angle}
    active={active} rotate={value=>{armPose.current=value;setAngle(value)}}/>
  if(lesson==='recall')return <>
    <h2>{t.arrow}</h2>
    <Artwork className="recall" alt={t.diagram} src={recall} width="317" height="315"/>
    {mode==='question'&&<CardButton secondary onClick={reveal}>{t.reveal}</CardButton>}
    {mode==='revealed'&&<p className="explanation">{t.diaphragmAnswer}</p>}
  </>
  if(lesson==='cells')return <>
    <Artwork src={cells} width="332" height="185"/>
    <p className="explanation">{t.cellsAnswer}</p>
  </>
  if(lesson==='diaphragm')return <p className="explanation">{message.a}</p>
  const related=relatedLesson(bank,message.cardId)
  return <>
    {message.title!==message.q&&<h2 className={message.title?.length>90?'long-topic':undefined}>{message.title}</h2>}
    {related&&<button type="button" className="related-lesson" onClick={()=>onAsk(t[related])}>{t[related]} <span aria-hidden="true">↗</span></button>}
    <IllustratedAnswer Diagram={Diagram} bank={bank} active={active} card={{id:message.cardId??message.id,a:{[lang]:message.a}}} lang={lang}/>
  </>
}

const StudyReply=React.memo(function StudyReply({message,lang,onAsk,busy,fresh,...props}){
  const lesson=lessonOf(message)
  const card=lesson && lesson!=='diaphragm'
  const ReplySurface=card?ReaderCard:'div'
  return <article className="turn" id={'turn-'+message.id} data-fresh={fresh || undefined}>
    <p className="asked" dir="auto">{message.q}</p>
    <div className="chat-response" data-phase={message.pending?'thinking':'reply'}>
      {message.pending ? <p className="chat-thinking" role="status" aria-label={thinkingLabel[lang]}>
        <span className="chat-thinking-dots" aria-hidden="true"><i/><i/><i/></span>
      </p>
      : message.choices?.length ? <Matches questions={message.choices} onAsk={onAsk} busy={busy}/>
      : message.title===null ? <p>{message.a}</p>
      : <ReplySurface as={card?"div":undefined} className={card?"reply-card":"reply-text"} data-lesson={lesson}>
        <Reply message={message} lang={lang} onAsk={onAsk} {...props}/>
      </ReplySurface>}
    </div>
  </article>
})

function ChatHistory({history,active:visible,quiz,reveal,inline,...props}){
  const present=useIsPresent()
  const active=visible&&present
  const [count,setCount]=useState(4)
  const scroll=useRef(null)
  const thread=useRef(null)
  const following=useRef(!inline || !!history.at(-1)?.pending)
  const sentinel=useRef(null)
  const anchor=useRef(null)
  const armPose=useRef(2)
  const latest=history.at(-1)
  const shown=useRef(inline&&!latest?.pending?latest?.id:null)
  const seen=useRef(null)
  const older=history.length>count
  useLayoutEffect(()=>{
    if(inline)scroll.current=thread.current.closest('.pages')
  },[inline])
  useLayoutEffect(()=>{
    if(!anchor.current)return
    const {node,top}=anchor.current
    anchor.current=null
    if(node.isConnected)scroll.current.scrollTop+=node.getBoundingClientRect().top-top
  },[count])
  useLayoutEffect(()=>{
    if(!active){seen.current=latest?.id;return}
    if(!latest)return
    const box=scroll.current
    if(shown.current!==latest.id)following.current=!inline || !!latest.fresh || !!latest.pending
    shown.current=latest.id
    let lastTop=box.scrollTop
    function follow(){
      if(!following.current)return
      box.scrollTop=box.scrollHeight
      lastTop=box.scrollTop
    }
    function onScroll(){
      // Content can grow between a programmatic scroll and its event.
      // Only scrolling up should release the bottom anchor.
      const top=box.scrollTop
      if(box.scrollHeight-box.clientHeight-top<=8)following.current=true
      else if(top<lastTop)following.current=false
      lastTop=top
    }
    follow()
    // The keyboard, illustrations and pending replies can resize independently.
    const sizes=new ResizeObserver(follow)
    sizes.observe(box)
    sizes.observe(thread.current)
    box.addEventListener('scroll',onScroll,{passive:true})
    return ()=>{
      sizes.disconnect()
      box.removeEventListener('scroll',onScroll)
    }
  },[active,latest?.id,latest?.pending,inline])
  useEffect(()=>{
    if(!older || !active)return
    const node=sentinel.current
    function prepend(){
      const first=node.nextElementSibling
      if(!first || anchor.current)return
      anchor.current={node:first,top:first.getBoundingClientRect().top}
      setCount(n=>n+4)
    }
    if(!('IntersectionObserver' in window)){setCount(history.length);return}
    const observer=new IntersectionObserver(([entry])=>{
      if(entry.isIntersecting){observer.disconnect();prepend()}
    },{root:scroll.current,rootMargin:'160px 0px 0px'})
    observer.observe(node)
    return ()=>observer.disconnect()
  },[older,count,history.length,active])
  const turns=<div className="conversation" ref={thread} aria-live="polite">
      {older && <div ref={sentinel} aria-hidden="true" className="history-edge"/>}
      {history.slice(-count).map((message,i,turns)=><StudyReply key={message.id} message={message} {...props}
        fresh={message===latest && message.fresh && seen.current!==message.id}
        mode={recallMode(message,turns[i+1],quiz)} reveal={reveal} armPose={armPose} active={active}/>)}
    </div>
  return inline?turns:<section ref={scroll} className="turns">{turns}</section>
}

// Layout adapted from assistant-ui's Grok example (MIT, see assistant-ui.LICENSE).
// One composer stays mounted as the empty view turns into a conversation.
function Composer({state:s,active,expanded,fold,input,quiz,send,inline}){
  const [focused,setFocused]=useState(false)
  const latest=s.history.at(-1)
  const welcome=!inline&&!latest
  const subject=s.banks?.find(row=>row.id===s.bank)?.title
  const t=lessonCopy(s.lang)
  const [first]=lessonEntries(s)
  const prompt=quiz?t.attempt:s.t[0]
  const shortcuts=first?.id==='illustration/breathing'
    ? anatomySuggestions(latest,s.lang)
    : first?[first.q,t.osteon]:[]
  const choices=quiz||!focused?[]:s.query.trim()?s.choices:shortcuts.filter(q=>q!==latest?.title)
  useLayoutEffect(()=>{setFocused(false)},[active,latest?.id])
  useLayoutEffect(()=>{
    if(!active)return
    const node=input.current
    const reader=node.closest('.student')
    function fit(){
      node.style.height='0px'
      node.style.height=node.scrollHeight+'px'
      reader.style.setProperty('--composer-growth',Math.max(0,node.offsetHeight-44)+'px')
    }
    fit()
    const observer=new ResizeObserver(([entry])=>{
      if(entry.contentRect.width>0)fit()
    })
    observer.observe(node.parentElement)
    return ()=>{
      observer.disconnect()
      reader.style.removeProperty('--composer-growth')
    }
  },[active,input,s.query,prompt])
  return (
    <motion.form className="dock" data-empty={!s.query.trim()} hidden={!active} style={{'--fold':fold}} inert={expanded} onSubmit={event=>{event.preventDefault();send(s.query,quiz?'illustration/diaphragm':undefined)}}
      onBlur={e=>{if(!e.currentTarget.contains(e.relatedTarget))setFocused(false)}}>
      {welcome && <h1 className="welcome-title" dir="auto">{subject || '21'}</h1>}
      {choices.length>0&&<div className="suggestions" onMouseDown={e=>e.preventDefault()}>
        <Matches questions={choices} onAsk={send} busy={s.busy}/>
      </div>}
      <ComposerField input={input} value={s.query} disabled={s.busy||!s.query.trim()} submitLabel={s.t[0]}
        onChange={event=>{search(event.target.value);setFocused(true)}}
        onFocus={()=>setFocused(true)} onClick={()=>setFocused(true)} onEscape={()=>setFocused(false)}
        aria-label={prompt} placeholder={inline&&!quiz&&s.lang==='fr'?'Question':prompt} maxLength={500}/>
    </motion.form>
  )
}

export function useConversation({state:s,active,expanded,fold},inline=false){
  const input=useRef(null)
  const [revealed,setRevealed]=useState(null)
  const history=s.history
  const latest=history.at(-1)
  const quiz=lessonOf(latest)==='recall' && latest.id!==revealed ? latest.id : null
  const send=useCallback((q,answerId)=>{
    if(s.busy || !q.trim())return
    if(!matchMedia('(pointer:coarse)').matches)input.current?.focus({preventScroll:true})
    else input.current?.blur()
    ask(q,answerId,prepareReply)
  },[s.busy])
  const reveal=useCallback(()=>setRevealed(quiz),[quiz])
  return {
    turns:(!inline||history.length>0)&&<ChatHistory key={s.bank+'-'+s.lang} inline={inline}
      bank={s.bank} history={history} lang={s.lang} onAsk={send} busy={s.busy}
      active={active} quiz={quiz} reveal={reveal}/>,
    composer:<Composer inline={inline} state={s} active={active} expanded={expanded} fold={fold}
      input={input} quiz={quiz} send={send}/>,
  }
}

export default function Conversation(props){
  const chat=useRef(null)
  const screen=useScreen(chat,props.active)
  const {turns,composer}=useConversation(props)
  return <div className="chat" {...screen}>{turns}{composer}</div>
}
