import React,{useCallback,useLayoutEffect,useRef,useState} from 'react'
import {motion} from 'motion/react'
import CardStack,{CardDeck,useCardHeight} from '../CardStack'
import CardPage from './CardPage'
import {studyQuestion} from '../../shared/reader'
import {isRTL} from '../expert/languages'
import {studyGestures} from './studyMotion'
import {Question,Rating} from './Question'
import ReaderCard from '../ReaderCard'

const interactive='canvas,input,textarea,select,dialog,.diagram,.forearm,.breath-figure,[role="slider"]'
const navigation={
  ru:['Все темы','Вопрос','Ответ'],
  en:['All topics','Question','Answer'],
  fr:['Tous les thèmes','Question','Réponse'],
  ar:['كل المواضيع','سؤال','إجابة'],
  fa:['همه موضوعات','سوال','پاسخ']
}

// Topic navigation, pinch and flip are specific to Study. The shared stack
// owns all card travel, including cancellation, touch release and reversal.
export function StudyDeck({state,active,screen,layer,current,move,close,flip,rate,revealed,busy,motion:settings}){
  const {lang}=state
  const {row,number}=current
  const direction=isRTL(lang)?-1:1
  const latest=useRef(null)
  latest.current={move,close,flip}
  const canStart=useCallback(target=>!busy.current&&!target.closest(interactive),[busy])
  useLayoutEffect(()=>{
    const node=layer.current
    if(!node||!active)return
    function onKey(e){
      if(e.defaultPrevented||e.metaKey||e.ctrlKey||e.altKey||e.target.closest('input,textarea,select,dialog,[role="slider"]'))return
      if(e.key==='Escape')latest.current.close()
      else if(e.key==='ArrowRight'||e.key==='ArrowLeft')latest.current.move(e.key==='ArrowRight'?direction:-direction)
      else if((e.key===' '||e.key==='Enter')&&!e.target.closest('button,[role=button]'))latest.current.flip()
      else return
      e.preventDefault()
    }
    const stop=studyGestures(node,target=>{if(canStart(target))latest.current.close()})
    window.addEventListener('keydown',onKey)
    return ()=>{stop();window.removeEventListener('keydown',onKey)}
  },[active,direction,layer,canStart])

  const [height,setHeight]=useState(null)
  const Layer=settings.reduced?'div':motion.div
  return <div className="study-focus" ref={layer}>
    <CardDeck className="study-deck" height={height}>
      <CardStack key={settings.reduced?'static':'moving'} className="study-stack" {...settings}
        card={current} cards={row.cards} index={number-1} direction={direction} disabled={!active}
        canStart={canStart} move={move} onBoundary={move}
        onTap={target=>{
          if(target.closest('button,[role=button]'))return
          if(target.closest('.card-side'))flip()
          else close()
        }}>
        {(card,face)=>card&&<Layer className="study-layer" ref={face.element} {...face.props}
          data-behind={face.behind||undefined} data-returning={face.returning||undefined}>
          <StudyCard {...{state,screen,row,close,rate,revealed}} active={active&&face.active}
            setHeight={setHeight} front={face.active} parked={face.parked} question={studyQuestion(card.id)}/>
        </Layer>}
      </CardStack>
    </CardDeck>
  </div>
}

export default function StudyCard({state,screen,active,front,parked,setHeight,question,row,revealed,close,rate}){
  const {bank,lang}=state
  const [topics,questionLabel,answerLabel]=navigation[lang]
  // Keep the side that was showing through a departure or an interrupted return.
  const showing=useRef(false)
  if(front||parked)showing.current=front&&revealed
  const flipped=showing.current
  const content=useRef(null)
  useCardHeight(content,setHeight,front,flipped,'.study-round')
  function side(answer){
    const live=front && answer===flipped
    return <CardPage screen={screen} live={live} answer={answer} parked={parked}>
      <ReaderCard className={answer?'card-side answer-side':'card-side question-side'} aria-label={answer?answerLabel:questionLabel}>
        <div className={front?undefined:'card-clip'}>
          <div className="study-body" ref={live?content:null}>
            <div className="study-heading">
              <button type="button" className="topic-back" onClick={close} aria-label={topics}>
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
                  {[3,13].flatMap(x=>[3,13].map(y=><rect key={x+'-'+y} x={x} y={y} width="7" height="7" rx="2"/>))}
                </svg>
                <bdi>{row.name}</bdi>
              </button>
            </div>
            <section className="study-content">
              {(!answer||front||flipped)&&<Question question={question} lang={lang} bank={bank} active={active&&live} revealed={answer} answerOnly={answer}/>}
            </section>
            {answer&&<Rating lang={lang} onRate={rate}/>}
          </div>
        </div>
      </ReaderCard>
    </CardPage>
  }
  return <div className="study-leaf" data-tone={row.color} data-revealed={flipped||undefined}>
    {side(false)}{side(true)}
  </div>
}
