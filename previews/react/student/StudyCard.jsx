import React,{useCallback,useLayoutEffect,useRef,useState} from 'react'
import {motion} from 'motion/react'
import CardStack,{CardDeck,useCardHeight} from '../CardStack'
import CardPage from './CardPage'
import {ReviewHeader,ReviewTitle,sectionTitles} from '../expert/ReviewHeader'
import {studyQuestion} from '../../shared/reader'
import {isRTL} from '../expert/languages'
import {studyGestures} from './studyMotion'
import {Question,Rating} from './Question'
import ReaderCard from '../ReaderCard'

const interactive='canvas,input,textarea,select,dialog,.diagram,.forearm,.breath-figure,[role="slider"]'

// Topic navigation and pinch are specific to Study. The shared stack
// owns all card travel, including cancellation, touch release and reversal.
export function StudyDeck({state,active,screen,layer,current,move,close,rate,busy,subject,motion:settings}){
  const {lang,bank,sections}=state
  const {row,number}=current
  const section=studyQuestion(current.id)?.section??current.anatomySection
  const heading=section ? sectionTitles(bank,sections,lang,section)[section-1] : subject
  const direction=isRTL(lang)?-1:1
  const latest=useRef(null)
  latest.current={move,close}
  const canStart=useCallback(target=>!busy.current&&!target.closest(interactive),[busy])
  useLayoutEffect(()=>{
    const node=layer.current
    if(!node||!active)return
    function onKey(e){
      if(e.defaultPrevented||e.metaKey||e.ctrlKey||e.altKey||e.target.closest('input,textarea,select,dialog,[role="slider"]'))return
      if(e.key==='Escape')latest.current.close()
      else if(e.key==='ArrowRight'||e.key==='ArrowLeft')latest.current.move(e.key==='ArrowRight'?direction:-direction)
      else return
      e.preventDefault()
    }
    const stop=studyGestures(node,target=>{if(canStart(target))latest.current.close()})
    window.addEventListener('keydown',onKey)
    return ()=>{stop();window.removeEventListener('keydown',onKey)}
  },[active,direction,layer,canStart])

  const [height,setHeight]=useState(null)
  const Layer=settings.reduced?'div':motion.div
  function outside(event){
    if(event.target===event.currentTarget)close()
  }
  return <div className="study-focus" ref={layer} onClick={outside}>
    <ReviewHeader lang={lang} onBack={close}>
      <ReviewTitle heading={heading} section={section||bank} reducedMotion={settings.reduced}/>
    </ReviewHeader>
    <div className="study-viewport" onClick={outside}>
      <CardDeck className="study-deck" height={height}>
        <CardStack key={settings.reduced?'static':'moving'} className="study-stack" {...settings}
          card={current} cards={row.cards} index={number-1} direction={direction} disabled={!active}
          canStart={canStart} move={move} onBoundary={move}
          onTap={target=>{
            if(!target.closest('.card-side'))close()
          }}>
          {(card,face)=>card&&<Layer className="study-layer" ref={face.element} {...face.props}
            data-behind={face.behind||undefined} data-returning={face.returning||undefined}>
            <StudyCard {...{state,screen,row,rate}} active={active&&face.active}
              setHeight={setHeight} front={face.active} parked={face.parked} question={studyQuestion(card.id)}/>
          </Layer>}
        </CardStack>
      </CardDeck>
    </div>
  </div>
}

export default function StudyCard({state,screen,active,front,parked,setHeight,question,row,rate}){
  const {bank,lang}=state
  const content=useRef(null)
  useCardHeight(content,setHeight,front,question.id,'.study-round')
  return <CardPage screen={screen} live={front} parked={parked}>
    <ReaderCard className="card-side" data-tone={row.color}>
      <div className={front?undefined:'card-clip'}>
        <div className="study-body" ref={content}>
          <Question question={question} lang={lang} bank={bank} active={active}/>
          <Rating study lang={lang} onRate={rate}/>
        </div>
      </div>
    </ReaderCard>
  </CardPage>
}
