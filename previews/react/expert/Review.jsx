import {restorePosition,rememberPosition,trackScroll} from '../../shared/resume.js'
import Globe from '../Globe'
import {isRTL, languageNames} from './languages'
import React,{useCallback,useMemo,useEffect,useLayoutEffect,useRef,useState,useSyncExternalStore} from 'react'
import {AnimatePresence,motion,animate,useMotionValue,useTransform,useIsPresent} from 'motion/react'
import {flushSync} from 'react-dom'
const {FollowupCard,labels:roundLabels}=import.meta.env.VITE_READER_API_ORIGIN
  ? {} : await import('../iteration/FollowupCard')
import Subjects,{SubjectChevron} from './Subjects'
import {Reader,root} from '../main'
import {translations} from '../../../assets/session'
import HeaderStatus from '../HeaderStatus'
import SmoothButton from '../smoothui/SmoothButton'
import {offlineStore} from '../../shared/offline.js'
import {rememberExpertMode} from './mode.js'
import {clearExpertKey,expertDevice,saveExpertKey} from './device'
import {openExpertReview} from './entry'
import {reviewSession} from './session'
import {motionBudget,retainedFaces} from './motion-budget'
import {panOrigin,panPose,touchReleaseSpeed} from './pan.js'
import {wheelGesture} from './wheel'
import '../style.css'
import '../../../assets/viewport.js'
import IllustratedAnswer from './IllustratedAnswer'
import {CardGlossary, plainEnglish, termText} from './Terms'
import {keepCountsTogether} from './counts.js'
import './review.css'

const motionPreference=matchMedia('(prefers-reduced-motion: reduce)')
function subscribeMotionPreference(notify){
  motionPreference.addEventListener('change',notify)
  return ()=>motionPreference.removeEventListener('change',notify)
}
function useReducedMotion(){
  return useSyncExternalStore(subscribeMotionPreference,()=>motionPreference.matches)
}
const copy={
  ru:{sticker:{ok:'одобрено',fix:'правка'},question:'вопрос',unread:'не прочитано',answer:'ответ',list:'все вопросы',ok:'все верно',fix:'нужна правка',pending:'без оценки',done:'проверено',comment:'комментарий',save:'сохранить',prev:'назад',next:'далее',locked:'доступ закрыт',network:'не удалось связаться с сервером',retry:'повторить',conflict:'отзыв изменен на другом устройстве',remote:'принять сохраненный отзыв',mine:'сохранить мой комментарий',sections:['Общие вопросы','Опорно-двигательный аппарат','Внутренние органы','Эндокринная и иммунная системы','Сердечно-сосудистая система','Нервная система и органы чувств']},
  en:{sticker:{ok:'approved',fix:'revision'},question:'question',unread:'unread',answer:'answer',list:'all questions',ok:'correct',fix:'needs revision',pending:'unreviewed',done:'reviewed',comment:'comment',save:'save',prev:'previous',next:'next',locked:'access closed',network:'could not reach the server',retry:'retry',conflict:'feedback changed on another device',remote:'use saved feedback',mine:'save my comment',sections:['General','Locomotor system','Internal organs','Endocrine and immune systems','Cardiovascular system','Nervous system and senses']},
  fr:{sticker:{ok:'approuvé',fix:'à corriger'},question:'question',unread:'non lu',answer:'réponse',list:'toutes les questions',ok:'correct',fix:'à corriger',pending:'sans avis',done:'vérifiées',comment:'commentaire',save:'enregistrer',prev:'précédente',next:'suivante',locked:'accès fermé',network:'connexion au serveur impossible',retry:'réessayer',conflict:'avis modifié sur un autre appareil',remote:'utiliser l’avis enregistré',mine:'garder mon commentaire',sections:['Généralités','Appareil locomoteur','Organes internes','Systèmes endocrinien et immunitaire','Système cardiovasculaire','Système nerveux et organes des sens']},
  fa:{sticker:{ok:'تأیید شد',fix:'نیاز به اصلاح'},question:'پرسش',unread:'خوانده‌نشده',answer:'پاسخ',list:'همهٔ پرسش‌ها',ok:'درست است',fix:'نیاز به اصلاح',pending:'بررسی‌نشده',done:'بررسی‌شده',comment:'نظر',save:'ذخیره',prev:'قبلی',next:'بعدی',locked:'دسترسی بسته است',network:'ارتباط با سرور برقرار نشد',retry:'تلاش دوباره',conflict:'نظر در دستگاه دیگری تغییر کرده است',remote:'استفاده از نظر ذخیره‌شده',mine:'ذخیرهٔ نظر من',sections:['کلیات','دستگاه حرکتی','اندام‌های داخلی','دستگاه‌های درون‌ریز و ایمنی','دستگاه قلبی‌عروقی','دستگاه عصبی و اندام‌های حسی']},
  ar:{sticker:{ok:'معتمد',fix:'للتعديل'},question:'السؤال',unread:'غير مقروء',answer:'الإجابة',list:'كل الأسئلة',ok:'صحيح',fix:'يحتاج إلى تعديل',pending:'لم يراجع بعد',done:'تمت مراجعة',comment:'تعليق',save:'حفظ',prev:'السابق',next:'التالي',locked:'انتهى الوصول',network:'تعذر الاتصال بالخادم',retry:'إعادة المحاولة',conflict:'تم تعديل المراجعة على جهاز آخر',remote:'استخدام المراجعة المحفوظة',mine:'الاحتفاظ بتعليقي',sections:['أسئلة عامة','الجهاز الحركي','الأعضاء الداخلية','جهاز الغدد الصماء والجهاز المناعي','الجهاز القلبي الوعائي','الجهاز العصبي وأعضاء الحس']},
}

const CardText=React.memo(function CardText({card,lang,label}){
  return <CardGlossary key={card.id + lang}>
    <h1 lang={lang} dir={isRTL(lang) ? 'rtl' : 'ltr'}><span><span className="translated-copy">{lang === 'ru' ? keepCountsTogether(card.q.ru,lang) : termText(lang === 'en' ? plainEnglish(card.q.en) : card.q[lang], card.terms?.[lang] ?? [], lang)}</span></span></h1>
    {card.a?.[lang] && <><h2 className="review-answer-label"><span className="translated-copy">{label}</span></h2><div className="translated-copy" lang={lang} dir={isRTL(lang)?'rtl':'ltr'}><IllustratedAnswer card={card} lang={lang}/></div></>}
  </CardGlossary>
},(a,b)=>a.lang===b.lang && a.label===b.label && a.card.id===b.card.id &&
  a.card.q===b.card.q && a.card.a===b.card.a && a.card.terms===b.card.terms)
function TranslationLayer({card,lang,label,reduced}){
  const present=useIsPresent()
  const layer=useRef(null)
  useLayoutEffect(()=>{
    if(!present || reduced)return
    const node=layer.current
    const heading=node.querySelector('h1')
    const previous=[...node.parentElement.children].filter(other=>other!==node)
    if(!previous.length)return
    const from=previous.at(-1).querySelector('h1').offsetHeight
    const to=heading.offsetHeight
    if(from===to)return
    for(const copy of [node,...previous]){
      const band=copy.querySelector('h1')
      band.getAnimations().filter(animation=>animation.id==='question-height').forEach(animation=>animation.cancel())
      band.animate([{height:from+'px'},{height:to+'px'}],
        {id:'question-height',duration:540,easing:'cubic-bezier(.22,.61,.36,1)'})
    }
  },[lang,present,reduced])
  return <motion.div ref={layer} dir={isRTL(lang) ? 'rtl' : 'ltr'} inert={!present} aria-hidden={!present || undefined}
    style={present ? undefined : {position:'absolute',inset:'0 0 auto'}}
    initial={{opacity:0}} animate={{opacity:1}} exit={{opacity:0}}
    transition={{duration:reduced ? 0 : .42,delay:reduced ? 0 : .08,ease:'easeInOut'}}>
    <CardText card={card} lang={lang} label={label}/>
  </motion.div>
}
const touchSpring={type:'spring',stiffness:320,damping:36,mass:1,restDelta:.5}
const lightSlide={duration:.64,ease:[.22,.61,.3,1]}
const deckSpring={type:'spring',stiffness:68,damping:17,mass:1.16,restDelta:.15}
const cardTransition={...deckSpring,rotate:{...deckSpring,restDelta:.002,restSpeed:.02}}
function cardPose(index,front,direction){
  if(index<front) return {x:-direction*(window.innerWidth+64),y:0,rotate:-direction*.85}
  if(index>front) return {x:0,y:5,rotate:0}
  return {x:0,y:0,rotate:0}
}
function ReviewStage({children,reduced,bounds,direction}){
  const present=useIsPresent()
  const box=bounds.current
  const fixed=!present && box ? {position:'fixed',top:box.top,left:box.left,width:box.width,
    height:box.height,minHeight:box.height,pointerEvents:'none'} : undefined
  return <motion.div className="review-stage" style={fixed} inert={!present}
    initial={reduced ? false : {x:direction*100+'vw'}} animate={{x:0}}
    exit={{x:box?.exitX ?? direction*101+'vw',transition:{duration:reduced ? 0 : .52,ease:[.45,.03,.7,1]}}}
    transition={{duration:reduced ? 0 : .78,ease:[.2,.65,.25,1]}}>{children}</motion.div>
}
function QuestionList({scroll,restored,children}){
  const present=useIsPresent()
  const reduced=useReducedMotion()
  return <motion.div className="review-list" data-restored={restored || undefined} initial={false} animate={{opacity:1}} inert={!present} aria-hidden={!present || undefined}
    style={present ? undefined : {position:'absolute',insetInline:'var(--review-gutter)',top:22-scroll.current}}
    exit={{opacity:0,transition:{duration:reduced ? 0 : .56,ease:'easeIn'}}}>
    {children}
  </motion.div>
}
function SubjectQuestions({lang,reduced,previousScroll,children}){
  const present=useIsPresent()
  return <motion.div className="subject-questions" lang={lang} dir={isRTL(lang)?'rtl':'ltr'}
    inert={!present} aria-hidden={!present || undefined}
    style={present ? undefined : {insetBlockStart:-previousScroll.current,maxHeight:`calc(100dvh + ${previousScroll.current}px)`}}
    initial={{opacity:reduced ? 1 : 0}} animate={{opacity:1}} exit={{opacity:0}}
    transition={{duration:reduced ? 0 : .42,ease:'easeInOut'}}>
    {children}
  </motion.div>
}
let stickerSeed
function stickerPlacement(cardId,verdict,rtl){
  if(stickerSeed===undefined){
    const storageKey='21.sticker-seed'
    try{stickerSeed=localStorage.getItem(storageKey) ?? undefined}catch{}
    if(!stickerSeed){
      stickerSeed=crypto.getRandomValues(new Uint32Array(1))[0].toString(36)
      try{localStorage.setItem(storageKey,stickerSeed)}catch{}
    }
  }
  let hash=2166136261
  for(const char of stickerSeed+'|'+cardId+'|'+verdict) hash=Math.imul(hash^char.charCodeAt(0),16777619)
  hash=Math.imul(hash^(hash>>>16),0x85ebca6b)
  hash^=hash>>>13
  return {
    '--stamp-angle':((rtl ? -1 : 1)*(hash<0 ? -1 : 1)*(3+((hash>>>16)%10)))+'deg',
    '--stamp-top':(12+((hash>>>8)&7))+'px',
    '--stamp-end':(12+(hash&15))+'px',
  }
}
const sealPreview = new URLSearchParams(location.search).get('stamp')==='seal'
function CardSticker({card,lang}){
  const verdict=card.review.verdict
  const label=verdict && copy[lang].sticker[verdict]
  const tag=useRef(null)
  const previousWidth=useRef(null)
  const motionRef=useRef(null)
  useLayoutEffect(()=>{
    const node=tag.current
    if(!node){previousWidth.current=null;return}
    const from=motionRef.current?.playState==='running' ? node.offsetWidth : previousWidth.current
    motionRef.current?.cancel()
    const to=node.offsetWidth
    previousWidth.current=to
    if(from && from!==to && !matchMedia('(prefers-reduced-motion: reduce)').matches)
      motionRef.current=node.animate([{width:from+'px'},{width:to+'px'}],{duration:420,easing:'cubic-bezier(.22,.61,.36,1)'})
  },[label])
  if(!verdict) return null
  return <div className="stamp-anchor"><span ref={tag} className="verdict-sticker" data-seal={sealPreview || undefined}
    style={stickerPlacement(card.id,verdict,isRTL(lang))} data-verdict={verdict}>
    {sealPreview && <span className="seal-icon" aria-hidden="true"><VerdictIcon verdict={verdict}/></span>}
    <span key={lang} className="sticker-label">{label}</span>
  </span></div>
}
function ReviewCard({item,section,front,onHeight,onPark,lang,label,reduced,drag}){
  const element=useRef(null)
  const active=item.index===front
  const present=useIsPresent()
  const {direction}=drag
  const initialPose=item.entryPose ?? cardPose(item.index,item.from,direction)
  const x=useMotionValue(reduced ? 0 : initialPose.x)
  const pointer=useRef(null)
  const poseDirection=useRef(direction)
  useLayoutEffect(()=>{
    if(!active || !drag.previewing) return
    const reveal=distance=>{
      const fraction=Math.min(1,Math.max(0,(Math.abs(distance)-12)/84))
      drag.previewOpacity.set(fraction*fraction*(3-2*fraction))
    }
    reveal(x.get())
    return x.on('change',reveal)
  },[active,x,drag.previewing,drag.previewOpacity])
  const releaseSpeed=useRef(null)
  function resetDrag(speed=null){
    pointer.current=null
    if(reduced)return
    const release=drag.light ? lightSlide : deckSpring
    const frontRelease=speed===null ? release : {...touchSpring,velocity:speed*direction}
    if(drag.backTravel.get()>0){
      const backRelease=speed===null ? release : {...touchSpring,velocity:speed}
      animate(drag.backTravel,0,{...backRelease,onComplete:()=>drag.preview(0)})
      animate(x,0,frontRelease)
    }else animate(x,0,{...frontRelease,onComplete:()=>drag.preview(0)})
  }
  function beginPan(){
    drag.beginMotion()
    const time=performance.now()
    const width=element.current.offsetWidth
    return {width,threshold:Math.min(76,width*.16),origin:0,
      time,lastMove:time,dx:0,moved:false}
  }
  function pan(g,physicalDx){
    const dx=physicalDx*direction
    const now=performance.now()
    if(g.touch && now-g.sampleTime>=40){
      g.sampleX=g.dx
      g.sampleTime=g.lastMove
    }
    g.dx=dx
    g.lastMove=now
    if(!g.moved){
      if(Math.abs(dx)<4) return
      g.moved=true
      x.stop()
      drag.backTravel.stop()
      g.origin=panOrigin(x.get()*direction,drag.backTravel.get(),drag.available)
    }
    if(reduced)return
    const distance=g.origin+dx
    const pose=panPose(distance,g.width,drag.available)
    drag.backTravel.set(pose.back)
    x.set(pose.front*direction)
    drag.preview(Math.abs(distance)>3 ? pose.step : 0)
  }
  function endPan(g){
    if(!g.moved) return
    const dx=g.origin+g.dx, distance=Math.abs(dx)
    const threshold=g.threshold
    const speed=g.touch ? touchReleaseSpeed(g,performance.now()) : null
    const flick=Math.abs(g.dx)>24 && (g.touch ? Math.sign(speed)===Math.sign(dx) && Math.abs(speed)>500 :
      Math.abs(g.dx)/Math.max(1,g.lastMove-g.time)>.5)
    const step=dx<0 ? 1 : -1
    if(Math.sign(dx)===Math.sign(g.dx) && (distance>threshold || flick) &&
       drag.commit(step,resetDrag,speed)){
      if(step===1)releaseSpeed.current=speed
      return
    }
    resetDrag(speed)
  }
  useLayoutEffect(()=>{
    if(!active || !present) return
    const node=element.current
    const measure=()=>{
      const frame=getComputedStyle(node.closest('article'))
      onHeight(node.offsetHeight+parseFloat(frame.borderTopWidth)+parseFloat(frame.borderBottomWidth))
    }
    measure()
    const observer=new ResizeObserver(measure)
    observer.observe(node)
    return ()=>observer.disconnect()
  },[active,onHeight,present])
  const pose=cardPose(item.index,front,direction)
  const departing=item.index<front
  useLayoutEffect(()=>{
    // A drag can stop x between targets. Reacquire it on every role change,
    // even when the front and parked poses both request zero.
    if(reduced || !present)return
    if(poseDirection.current!==direction){
      poseDirection.current=direction
      pointer.current=null
      x.jump(pose.x)
    }
    const speed=releaseSpeed.current ?? (active ? item.entrySpeed : null)
    releaseSpeed.current=null
    const transition=speed!=null ? {...touchSpring,velocity:speed*direction} : drag.light ? lightSlide : deckSpring
    // A spring can spend many frames settling beyond the viewport. Release
    // the layer once even its tilted right edge and border are out of sight.
    const node=element.current
    const clearEdge=-(window.innerWidth+node.offsetWidth)/2-node.offsetHeight*.016-4
    let unsubscribe
    if(departing) unsubscribe=x.on('change',value=>{
      if(value*direction>clearEdge)return
      unsubscribe()
      onPark(item.index,item.layer,false,true)
    })
    const travel=animate(x,pose.x,{
      ...transition,
      onComplete:()=>onPark(item.index,item.layer,active,departing),
    })
    return ()=>{unsubscribe?.();travel.stop()}
  },[active,item.index,item.layer,departing,pose.x,direction,reduced,present,drag.light,x,onPark])
  // The stationary stack owns pointer capture even while faces move through it.
  useLayoutEffect(()=>{
    if(!active || !present) return
    const handlers={
      id:item.card.id,disabled:drag.disabled || drag.pending(),
      beginPan,pan,endPan,
      down(event){
        event.currentTarget.toggleAttribute('data-selecting',event.altKey || event.shiftKey)
        if(event.shiftKey || drag.disabled || event.button!==0 || !event.isPrimary || event.altKey || drag.pending()) return
        if(!event.target.closest('button,[role=button]')) event.currentTarget.setPointerCapture(event.pointerId)
        drag.wheel.clear()
        const g=beginPan()
        pointer.current={id:event.pointerId,...g,touch:event.pointerType==='touch',sampleX:0,sampleTime:g.time,originX:event.clientX,originY:event.clientY}

      },
      move(event){
        const g=pointer.current
        if(!g || g.id!==event.pointerId) return
        const dx=event.clientX-g.originX,dy=event.clientY-g.originY
        if(!g.moved && Math.abs(dy)>=4 && Math.abs(dx)<Math.abs(dy)*1.4){
          pointer.current=null
          return
        }
        if(!g.moved && Math.abs(dx)>=4){
          drag.heldPointer.current=event.pointerId
          event.currentTarget.setPointerCapture(event.pointerId)
        }
        pan(g,dx)
      },
      up(event){
        const g=pointer.current
        if(!g || g.id!==event.pointerId) return
        pointer.current=null
        endPan(g)
      },
      cancel(){
        if(pointer.current?.moved) resetDrag()
        pointer.current=null
      },
    }
    drag.handlers.current=handlers
    return ()=>{if(drag.handlers.current===handlers) drag.handlers.current=null}
  })
  const Face=reduced ? 'article' : motion.article
  const movement=reduced ? {} : {
    initial:drag.light || item.from===item.index ? false : {y:initialPose.y,rotate:initialPose.rotate},
    animate:{y:drag.light ? 0 : pose.y,rotate:drag.light ? 0 : pose.rotate},transition:cardTransition,
  }
  return <Face {...movement} className="study-card review-card" data-exam-section={section} data-behind={item.index>front || undefined}
    inert={!active} aria-hidden={!active || undefined} style={reduced ? undefined : {zIndex:-item.index,x,'--preview-opacity':drag.previewing && item.index===front+1 ? drag.previewOpacity : undefined}}>
    <div className="card-clip"><CardSticker card={item.card} lang={lang}/>
    <div className="review-card-content" ref={element} data-previewing={drag.previewing && item.index===front+1 || undefined}>
      <div className="card-translation">{reduced ? <CardText card={item.card} lang={lang} label={label}/> : <AnimatePresence initial={false}>
        <TranslationLayer key={lang} card={item.card} lang={lang} label={label} reduced={reduced}/>
      </AnimatePresence>}</div>
    </div></div>
  </Face>
}
function CardStack({card,cards,index,onHeight,lang,label,reduced,disabled,move,light,beginMotion,direction}){
  const [preview,setPreview]=useState(0)
  const previewOpacity=useMotionValue(0)
  const swipe=useRef(null)
  const handlers=useRef(null)
  const heldPointer=useRef(null)
  const [wheel]=useState(()=>wheelGesture(()=>heldPointer.current===null ? handlers.current : null))
  useEffect(()=>{
    window.addEventListener('wheel',wheel.wheel,{passive:false})
    return ()=>{window.removeEventListener('wheel',wheel.wheel);wheel.clear()}
  },[wheel])
  const stackNode=useRef(null)
  const backTravel=useMotionValue(0)
  const stackWidth=useMotionValue(0)
  useLayoutEffect(()=>{
    const node=stackNode.current
    stackWidth.set(node.offsetWidth)
    const observer=new ResizeObserver(([entry])=>{stackWidth.set(entry.contentRect.width)})
    observer.observe(node)
    return ()=>observer.disconnect()
  },[stackWidth])
  const returnPosition=distance=>{
    const span=stackWidth.get()+8
    const gutter=Math.max(0,(window.innerWidth-stackWidth.get())/2)
    return direction*Math.min(0,(distance/span-1)*(span+gutter))
  }
  const backX=useTransform(()=>returnPosition(backTravel.get()))
  const returning=preview===-1 && index>0
  useLayoutEffect(()=>{backTravel.jump(0)},[index,backTravel])
  useLayoutEffect(()=>{
    wheel.clear()
    heldPointer.current=null
    backTravel.jump(0)
    setPreview(0)
  },[direction,wheel,backTravel])
  const [stack,setStack]=useState(()=>({front:index,settled:true,turn:0,items:[{index,card,from:index,layer:0}]}))
  if(stack.front!==index){
    const step=swipe.current?.target===index ? swipe.current.step : 0
    const entryPose=step===-1 ? {x:returnPosition(backTravel.get()),y:0,rotate:0} : undefined
    const entrySpeed=step===-1 ? swipe.current.speed : null
    swipe.current=null
    setPreview(0)
    const kept=reduced ? [] : retainedFaces(stack.items,index,light ? 2 : 5)
    // Promote the mounted next face. Only a backward drag uses a separate
    // incoming preview and needs to start a layer at its release position.
    const turn=stack.turn+1
    const returning=stack.items.find(item=>item.index===index)
    const layer=step===-1 ? turn : (returning?.layer ?? (index===stack.front+1 ? 0 : turn))
    setStack({front:index,settled:false,turn,items:[...kept,{index,card,layer,entryPose,entrySpeed,from:step ? index-1 : stack.front}]})
  }
  const park=useCallback((index,layer,wasActive,offscreen)=>{
    setStack(current=>{
      if(!current.items.some(item=>item.index===index && item.layer===layer)) return current
      if(wasActive && index===current.front){
        // The incoming face now covers every higher-index card. Until then
        // their rendered answers are the visible backdrop during a reversal.
        return {...current,settled:true,items:current.items.filter(item=>item.index<=index+1)}
      }
      if(!wasActive && !offscreen && index>current.front && current.items.some(item=>item.index>index)){
        // This backing face reached the center while the user was still turning.
        // Every deeper face is now covered, even if the front is moving again.
        return {...current,items:current.items.filter(item=>item.index<=index)}
      }
      if(offscreen && index<current.front)
        return {...current,items:current.items.filter(item=>item.index!==index)}
      return current
    })
  },[])
  const drag={
    light,direction,beginMotion,disabled,handlers,wheel,backTravel,heldPointer,pending:()=>!!swipe.current,
    available:step=>!!cards[index+step],
    preview:setPreview,previewOpacity,
    previewing:!!preview && !returning,
    commit(step,reset,speed){
      if(disabled || !cards[index+step]) return false
      const request={step,target:index+step,speed}
      swipe.current=request
      const result=move(step,true)
      if(!result){swipe.current=null;return false}
      Promise.resolve(result).then(arrived=>{
        if(swipe.current===request && !arrived){
          swipe.current=null
          reset()
        }
      })
      return true
    },
  }
  const neighbor=cards[index+(preview || 1)]
  const next=cards[index+1]
  const faces=!reduced && next && (stack.settled || preview===1) && !stack.items.some(item=>item.index===index+1)
    ? [...stack.items,{index:index+1,card:next,layer:0,from:index}]
    : stack.items
  return <motion.div ref={stackNode} className="review-moving-stack"
    onPointerDown={event=>{
      handlers.current?.down(event)
    }}
    onPointerMove={event=>handlers.current?.move(event)}
    onPointerUp={event=>{if(heldPointer.current===event.pointerId) heldPointer.current=null;handlers.current?.up(event)}}
    onPointerCancel={event=>{if(heldPointer.current===event.pointerId) heldPointer.current=null;handlers.current?.cancel()}}
    onLostPointerCapture={event=>{
      if(event.target!==event.currentTarget) return
      if(heldPointer.current===event.pointerId) heldPointer.current=null
      handlers.current?.cancel()
    }}>
    {!reduced && (returning || !next) && <motion.article aria-hidden="true" inert className="study-card review-card drag-preview" data-exam-section={neighbor?.section ?? cards[index]?.section} data-returning={returning || undefined} style={returning ? {x:backX,y:0} : {x:0,y:5}} data-revealed={returning || undefined} data-blank={!neighbor || undefined}>
    <div className="card-clip">{neighbor && <CardSticker card={neighbor} lang={lang}/>}
    <div className="review-card-content"><CardText card={neighbor ?? {q:card.q}} lang={lang} label={label}/></div></div>
  </motion.article>}{faces.map(item=><ReviewCard key={item.index+':'+item.layer} section={cards[item.index]?.section}
    item={{...item,card:item.index===index ? card : {...item.card,review:cards[item.index]?.review ?? item.card.review}}} front={index} onHeight={onHeight}
    onPark={park} lang={lang} label={label} reduced={reduced} drag={drag}/>)}</motion.div>
}
function SwipeSurface({disabled,move,approve,flagCard,goBack,clearVerdict,children,direction}){
  const present=useIsPresent()
  useEffect(()=>{
    if(!present) return
    function keydown(event){
      if(disabled || event.defaultPrevented || event.isComposing ||
         event.altKey || event.ctrlKey || event.metaKey)return
      if(event.key==='Escape'){
        event.preventDefault()
        if(!event.repeat)goBack()
        return
      }
      if(event.target.closest?.('input,textarea,select,[contenteditable]:not([contenteditable="false"])') ||
         !window.getSelection()?.isCollapsed) return
      if(!event.shiftKey && (event.key==='Delete' || event.key==='Backspace')){
        event.preventDefault()
        if(!event.repeat)clearVerdict()
        return
      }
      if(event.key==='Enter' && !event.shiftKey){
        if(event.repeat){event.preventDefault();return}
        if(event.target.closest?.('button,[role=button],a[href]')) return
        event.preventDefault()
        approve()
        return
      }
      if(!event.repeat && event.key.trim() && Array.from(event.key).length===1){
        event.preventDefault()
        flagCard(event.key)
        return
      }
      if(event.shiftKey) return
      const step = event.key==='ArrowRight' ? direction : event.key==='ArrowLeft' ? -direction : 0
      if(step && move(step))event.preventDefault()
    }
    window.addEventListener('keydown',keydown)
    return ()=>window.removeEventListener('keydown',keydown)
  },[disabled,move,approve,flagCard,goBack,clearVerdict,present,direction])
  return <div className="review-stack-window">{children}</div>
}
function EnterHint(){
  const [keyboard,setKeyboard]=useState(null)
  useEffect(()=>{
    const key=event=>{
      if(['Tab','ArrowLeft','ArrowRight','Escape'].includes(event.key))setKeyboard(true)
    }
    const pointer=event=>setKeyboard(event.pointerType==='mouse' ? null : false)
    window.addEventListener('keydown',key)
    window.addEventListener('pointerdown',pointer)
    return ()=>{
      window.removeEventListener('keydown',key)
      window.removeEventListener('pointerdown',pointer)
    }
  },[])
  return <span className="approval-icon" data-keyboard={keyboard ?? undefined} aria-hidden="true">
    <VerdictIcon verdict="ok"/>
    <svg className="enter-hint" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor"
      strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
      <path d="M19.5 6v5a3 3 0 0 1-3 3h-12m4-4-4 4 4 4"/>
    </svg>
  </span>
}
function VerdictIcon({verdict}){
  return <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    {verdict==='ok' ? <path d="m4 12 5 5L20 6"/> : <path d="m14 6 4 4M4 20l1-5L16 4a2.8 2.8 0 0 1 4 4L9 19l-5 1Z"/>}
  </svg>
}
let labelMetrics
function CenteredLabel({className,children}){
  const ref=useRef(null)
  useLayoutEffect(()=>{
    const label=ref.current
    labelMetrics ??= document.createElement('canvas').getContext('2d')
    if(!labelMetrics)return
    function measure(){
      const style=getComputedStyle(label)
      labelMetrics.font=style.fontWeight+' '+style.fontSize+' '+style.fontFamily
      labelMetrics.direction=style.direction
      const ink=labelMetrics.measureText(children)
      // The zero-height inline element sits on this line's actual alphabetic baseline.
      const box=label.getBoundingClientRect()
      const baseline=label.firstElementChild.getBoundingClientRect().top-box.top
      const center=baseline+(ink.actualBoundingBoxDescent-ink.actualBoundingBoxAscent)/2
      if(box.height && Number.isFinite(center))
        label.style.setProperty('--label-shift',(box.height/2-center).toFixed(2)+'px')
    }
    measure()
    const observer=new ResizeObserver(measure)
    observer.observe(label)
    return ()=>observer.disconnect()
  },[children])
  return <span ref={ref} className={'centered-label '+className}><i aria-hidden="true"/>{children}</span>
}
function SubjectExamLabel({title,reduced}){
  const measure=useRef(null)
  const [width,setWidth]=useState()
  useLayoutEffect(()=>{
    const text=measure.current
    const resize=()=>setWidth(Math.ceil(text.getBoundingClientRect().width))
    resize()
    const observer=new ResizeObserver(resize)
    observer.observe(text)
    return ()=>observer.disconnect()
  },[title])
  return <span className="subject-exam-label" style={{inlineSize:width}}>
    <span ref={measure} className="subject-exam-measure" aria-hidden="true">{title}</span>
    <AnimatePresence initial={false}>
      <motion.span key={title} dir="auto" initial={{opacity:0}} animate={{opacity:1}} exit={{opacity:0}}
        transition={{duration:reduced ? 0 : .36,ease:'easeInOut'}}><CenteredLabel>{title}</CenteredLabel></motion.span>
    </AnimatePresence>
  </span>
}
function ExamHeading({title,sections,section,onSection,exam,lang,onSubject,subjectOpen,setSubjectOpen,catalog}){
  const reducedMotion=useReducedMotion()
  const slot=useRef(null)
  const track=useRef(null)
  const [announced,setAnnounced]=useState(0)
  useLayoutEffect(()=>{
    const rail=track.current
    if(section) return
    const header=slot.current.closest('header')
    const main=header.nextElementSibling
    let starts=[],height=1
    const reduced=matchMedia('(prefers-reduced-motion: reduce)')
    function position(){
      let row=0
      for(const start of starts){
        const fraction=(window.scrollY-start)/height
        if(fraction<=0) break
        row+=Math.min(1,fraction)
        if(fraction<1) break
      }
      const current=Math.round(row)
      rail.style.transform=`translateY(-${(reduced.matches?current:row)*100/(sections.length+1)}%)`
      setAnnounced(current)
      onSection(current)
    }
    function measure(){
      height=slot.current.offsetHeight || 1
      const boundary=slot.current.getBoundingClientRect().bottom
      const headings=main.querySelectorAll('.subject-questions:not([inert]) .review-section h2')
      starts=Array.from(headings,h=>h.getBoundingClientRect().top+window.scrollY-boundary)
      position()
    }
    measure()
    const observer=new ResizeObserver(measure)
    observer.observe(main)
    observer.observe(header)
    window.addEventListener('scroll',position,{passive:true})
    reduced.addEventListener('change',position)
    return ()=>{
      observer.disconnect()
      window.removeEventListener('scroll',position)
      reduced.removeEventListener('change',position)
    }
  },[section,sections,title,onSection])
  const titles=[title,...sections]
  const heading=titles[section || announced]
  const examLabel=<SubjectExamLabel title={title} reduced={reducedMotion}/>
  return <h1 aria-label={heading}>
    <span className="review-back-slot" aria-hidden="true"><span className="review-back-icon">
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m14 5-7 7 7 7"/></svg>
    </span></span>
    {section ? <span ref={slot} className="review-title-slot" aria-hidden="true">
      <span className="review-card-title"><AnimatePresence initial={false}>
        <motion.bdi key={titles[section]} initial={{opacity:0}} animate={{opacity:1}} exit={{opacity:0}}
          transition={{duration:reducedMotion ? 0 : .32,ease:'easeInOut'}}><CenteredLabel className="review-title-label">{titles[section]}</CenteredLabel></motion.bdi>
      </AnimatePresence></span>
    </span> : <Subjects catalog={catalog} exam={exam} lang={lang} onSelect={onSubject} open={subjectOpen} setOpen={setSubjectOpen} label={heading}>
      <span ref={slot} className="review-title-slot subject-title-slot" aria-hidden="true">
        <span ref={track} className="review-title-track">
          {titles.map((text,i)=><bdi className="subject-title-row" dir={isRTL(lang) ? 'rtl' : 'ltr'} key={i}>{i===0 ? examLabel : <CenteredLabel className="review-title-label">{text}</CenteredLabel>}<SubjectChevron/></bdi>)}
        </span>
      </span>
    </Subjects>}
  </h1>
}
function OperatorChat({session,bank,lang}){
  const [adapter]=useState(()=>{
    const saved=history.state?.studentPage
    let current=saved?.lang ?? lang
    return {
      translations,initialBank:saved?.bank ?? bank,
      restoreDevice:async()=>true,
      chatSecret:session.chatSecret,
      returnToExpert:()=>history.back(),
      async api(path,{bank,lang}){
        if(path!=='/state')throw Error('Invalid request')
        const bundle=await session.chat(bank,lang??current)
        current=bundle.lang
        return bundle
      }
    }
  })
  return <Reader session={adapter} requireLicense={false}/>
}

function Review({session,onSubject,retrySubject,previousSubjectScroll}){
  const s=useSyncExternalStore(session.subscribe,session.snapshot)
  const [language,setLanguage]=useState(()=>{
    if(history.state?.expertLanguage)return history.state.expertLanguage
    try{return sessionStorage.getItem('21-expert-language')}catch{return null}
  })
  const available=useMemo(()=>Object.keys(languageNames).filter(code=>s.exam?.title?.[code] &&
    s.exam.cards.every(row=>row.q?.[code] && (!row.a || row.a[code])) &&
    (!s.card || (s.card.q?.[code] && s.card.a?.[code]))),[s.exam,s.card])
  const lang=[language,s.exam?.lang,'ru',...available].find(code=>available.includes(code)) ?? 'ru'
  const direction=isRTL(lang) ? -1 : 1
  const rememberLanguage=useCallback(code=>{
    setLanguage(code)
    rememberPosition({expertLanguage:code})
    try{sessionStorage.setItem('21-expert-language',code)}catch{}
  },[])
  useEffect(()=>{
    if(!language && s.verified && available.includes(lang))rememberLanguage(lang)
  },[language,s.verified,available,lang,rememberLanguage])
  const [cardHeight,setCardHeight]=useState(null)
  const reduced=useReducedMotion()
  const [budget]=useState(()=>motionBudget(navigator.deviceMemory,callback=>requestAnimationFrame(callback),id=>cancelAnimationFrame(id)))
  const [economy,setEconomy]=useState(budget.initial)
  const light=Boolean(reduced || economy)
  const beginMotion=()=>{
    if(!light && !document.hidden && budget.begin(performance.now()))setEconomy(true)
  }
  useEffect(()=>{
    const stopWhenHidden=()=>{if(document.hidden)budget.stop()}
    document.addEventListener('visibilitychange',stopWhenHidden)
    return ()=>{document.removeEventListener('visibilitychange',stopWhenHidden);budget.stop()}
  },[budget])

  const [subjectOpen,setSubjectOpen]=useState(false)
  const [catalog,setCatalog]=useState([])
  const catalogReload=useRef(false)
  useEffect(()=>{
    if(!s.exam?.catalogAvailable || (!subjectOpen && catalogReload.current))return
    catalogReload.current=true
    let current=true
    session.catalog().then(rows=>{if(current)setCatalog(rows)}).catch(()=>{})
    return ()=>{current=false}
  },[subjectOpen,session,s.exam?.catalogAvailable])
  const [pendingLanguage,setPendingLanguage]=useState(null)
  const headerStart=useRef(null)
  const headerAnimations=useRef([])
  const headerRef=useRef(null)
  const headerParts=useCallback(()=>[...headerRef.current.querySelectorAll('.review-back-slot,.review-title-slot,.review-tools,.review-count')],[])
  useLayoutEffect(()=>{
    const before=headerStart.current
    headerStart.current=null
    if(!before || !headerRef.current || reduced)return
    const parts=headerParts()
    const offsets=parts.map(node=>before.get(node)-node.getBoundingClientRect().left)
    headerAnimations.current=parts.flatMap((node,i)=>{
      const x=offsets[i]
      if(!Number.isFinite(x) || Math.abs(x)<1)return []
      // Opposite reading directions exchange physical places in a single motion.
      return [node.animate([{transform:'translateX('+x+'px)'},{transform:'translateX(0px)'}],
        {duration:440,easing:'cubic-bezier(.22,.68,.22,1)'})]
    })
  },[lang,reduced,headerParts])
  const selected=available.includes(pendingLanguage) ? pendingLanguage : lang
  const commitLanguage=useCallback(next=>{
    if(!reduced && headerRef.current && isRTL(next)!==isRTL(lang)){
      headerStart.current=new Map(headerParts().map(node=>[node,node.getBoundingClientRect().left]))
      headerAnimations.current.forEach(animation=>animation.cancel())
    }
    rememberLanguage(next)
    setPendingLanguage(null)
  },[lang,reduced,rememberLanguage,headerParts])
  useEffect(()=>{
    if(!pendingLanguage) return
    if(reduced){commitLanguage(pendingLanguage);return}
    const timer=setTimeout(()=>commitLanguage(pendingLanguage),140)
    return ()=>clearTimeout(timer)
  },[pendingLanguage,reduced,commitLanguage])
  function switchLanguage(next){
    if(s.card || subjectOpen)commitLanguage(next)
    else setPendingLanguage(next===lang ? null : next)
  }
  const renderedExam=useRef(s.exam?.exam)
  useLayoutEffect(()=>{
    const exam=s.exam?.exam
    if(renderedExam.current && exam && renderedExam.current!==exam){
      window.scrollTo({top:0,behavior:'instant'})
    }
    renderedExam.current=exam
  },[s.exam?.exam])
  const [editing,setEditing]=useState(false)
  const lastCard=useRef(null),listScroll=useRef(history.state?.listTop??0),commentBox=useRef(null),page=useRef(null)
  const t=copy[lang], id=s.card?.id
  const sections=useMemo(()=>{
    const exam=s.exam
    if(!exam)return []
    if(exam.exam!=='histology-year2-2026' && !Object.keys(exam.sections??{}).length)return t.sections
    const count=Math.max(0,...exam.cards.map(row=>row.section))
    return Array.from({length:count},(_,i)=>exam.sections?.[i+1]?.[lang] ?? exam.sections?.[i+1]?.en ??
      (exam.exam==='anatomy-year2-2026' ? t.sections[i] : null) ?? String(i+1))
  },[s.exam?.cards,s.exam?.sections,lang,t])
  const [follow,setFollow]=useState(null)
  const [listSection,setListSection]=useState(0)
  const [returnSection,setReturnSection]=useState(null)
  const [chat,setChat]=useState(()=>history.state?.chat===true)
  const chatting=chat && s.verified && s.canChat && !s.locked && !!s.exam
  useEffect(()=>{
    function restoreMode(){
      rememberPosition()
      setChat(history.state?.chat===true)
    }
    window.addEventListener('popstate',restoreMode)
    return ()=>window.removeEventListener('popstate',restoreMode)
  },[])
  function enterChat(){
    if(!s.canChat || s.card || s.busy || follow || subjectOpen)return
    void session.flush()
    rememberPosition({listTop:window.scrollY})
    rememberPosition({chat:true,studentPage:null},true)
    setChat(true)
  }
  const themeSection=!chatting && s.exam && !s.locked ? (id ? s.exam.cards.find(row=>row.id===id)?.section : returnSection ?? listSection) || 1 : null
  useLayoutEffect(()=>{
    const root=document.documentElement
    if(themeSection)root.dataset.examSection=String(themeSection)
    else delete root.dataset.examSection
    window.dispatchEvent(new Event('reader-appearance'))
    return ()=>{delete root.dataset.examSection}
  },[themeSection])
  useEffect(()=>{
    const check=()=>{if(!document.hidden) session.refresh();else session.flush()}
    if(!session.snapshot().exam) session.refresh()
    window.addEventListener('online',check);window.addEventListener('focus',check);window.addEventListener('pageshow',check)
    document.addEventListener('visibilitychange',check)
    return ()=>{window.removeEventListener('online',check);window.removeEventListener('focus',check);window.removeEventListener('pageshow',check);document.removeEventListener('visibilitychange',check);session.dispose()}
  },[session])
  useEffect(()=>{
    if(!chatting){
      document.documentElement.lang=lang
      document.documentElement.dir=isRTL(lang)?'rtl':'ltr'
    }
  },[lang,chatting])
  const actionsRef=useRef(null)
  const returnBounds=useRef(null)
  const dismissing=useRef(false)
  useEffect(()=>{
    if(!editing) return
    const outside=event=>{
      if(event.target.closest('.review-back,.review-language')) return
      if(!actionsRef.current?.contains(event.target)) finishComment()
    }
    document.addEventListener('pointerdown',outside,true)
    document.addEventListener('focusin',outside)
    return ()=>{
      document.removeEventListener('pointerdown',outside,true)
      document.removeEventListener('focusin',outside)
    }
  })

  useLayoutEffect(()=>{
    const actions=actionsRef.current
    if(!actions || !id) return
    const main=page.current
    const stage=main.querySelector('.review-stage')
    const measure=()=>{
      const controlsTop=actions.getBoundingClientRect().top
      const space=controlsTop-(stage.getBoundingClientRect().top+window.scrollY)-18
      const verdictHeight=actions.offsetHeight
      main.style.setProperty('--reading-space',Math.max(0,space)+'px')
      main.style.setProperty('--verdict-height',verdictHeight+'px')
    }
    measure()
    const observer=new ResizeObserver(measure)
    for(const node of [actions,main.previousElementSibling]) observer.observe(node)
    window.addEventListener('resize',measure)
    window.visualViewport?.addEventListener('resize',measure)
    return ()=>{
      observer.disconnect()
      window.removeEventListener('resize',measure)
      window.visualViewport?.removeEventListener('resize',measure)
      main.style.removeProperty('--verdict-height')
      main.style.removeProperty('--reading-space')
    }
  },[id])
  const lastReadingId=useRef(null)
  const resumeCard=useRef(history.state?.expertCard===id ? history.state?.cardTop : 0)
  useLayoutEffect(()=>{
    setEditing(false)
    if (id) {
      lastCard.current=id
      if(!resumeCard.current)window.scrollTo({top:0,behavior:lastReadingId.current && !reduced ? 'smooth' : 'instant'})
      lastReadingId.current=id
      return
    }
    lastReadingId.current=null
  },[id,reduced])
  // The deck has no scrollable height until its first card measurement commits.
  useLayoutEffect(()=>{
    if(!id || !cardHeight || !resumeCard.current)return
    window.scrollTo({top:resumeCard.current,behavior:'instant'})
    resumeCard.current=0
  },[id,cardHeight])
  useLayoutEffect(()=>{
    if (id || s.busy || !lastCard.current) return
    const row=page.current?.querySelector(`.subject-questions:not([inert]) [data-card-id="${CSS.escape(lastCard.current)}"]`)
    if (!row) return
    window.scrollTo({top:listScroll.current,behavior:'instant'})
    lastCard.current=null
    row.focus({preventScroll:true})
    const rect=row.getBoundingClientRect()
    const header=page.current.previousElementSibling.getBoundingClientRect()
    if (rect.top<header.bottom+28 || rect.bottom>window.innerHeight) {
      window.scrollBy({top:rect.top-header.bottom-32,behavior:'instant'})
    }
  },[id,s.busy])
  useLayoutEffect(()=>{
    if(chatting || !s.verified || !s.exam || s.locked)return
    if(!id && !lastCard.current && !returnBounds.current && history.state?.listTop!=null)
      window.scrollTo({top:history.state.listTop,behavior:'instant'})
    return trackScroll(window,top=>{
      if(history.state?.chat || (history.state?.expertCard??null)!==(id??null))return
      rememberPosition(id ? {cardTop:top} : {listTop:top})
    })
  },[chatting,s.verified,s.exam?.exam,s.locked,id])
  const listVisible = !chatting && s.verified && !!s.exam && !id && !s.locked
  useLayoutEffect(()=>{
    if (!listVisible || returnBounds.current) return
    const motion = matchMedia('(prefers-reduced-motion: reduce)')
    if (motion.matches) return
    const animations = []
    const top = document.querySelector('.review-bar').getBoundingClientRect().bottom
    for (const row of page.current.querySelectorAll('.review-row')) {
      const bounds = row.getBoundingClientRect()
      if (bounds.top >= window.innerHeight) break
      if (bounds.bottom <= top) continue
      animations.push(row.animate([{opacity:0},{opacity:1}], {
        duration:620, delay:Math.min(animations.length,6)*70,
        easing:'ease-out', fill:'backwards',
      }))
    }
    const cancel = ()=>animations.forEach(animation=>animation.cancel())
    motion.addEventListener('change',cancel)
    return ()=>{motion.removeEventListener('change',cancel);cancel()}
  },[listVisible])
  if(chatting)return <OperatorChat session={session} bank={s.exam.exam} lang={lang}/>
  if(s.locked)return <main className="review-message" lang={lang} dir={isRTL(lang) ? 'rtl' : 'ltr'}>
    <p role="status">{t.locked}</p>
  </main>

  if(!s.verified || !s.exam)return <main className="review-message" lang={lang} dir={isRTL(lang) ? 'rtl' : 'ltr'}>
    {s.error && <div>
      <p role="alert">{t.network}</p>
      <SmoothButton type="button" onClick={session.refresh}>{t.retry}</SmoothButton>
    </div>}
  </main>
  const syncCopy={ru:'ожидает синхронизации',en:'sync pending',fa:'در انتظار همگام‌سازی',fr:'synchronisation en attente',ar:'بانتظار المزامنة'}
  const status=<HeaderStatus lang={lang} message={retrySubject || s.error ? t.network : s.syncError ? syncCopy[lang] : ''}
    retry={retrySubject ?? (s.error ? session.refresh : s.syncError ? session.flush : undefined)} label={t.retry}/>
  const {cards,title}=s.exam, index=cards.findIndex(row=>row.id===id)
  const followups=import.meta.env.VITE_READER_API_ORIGIN || lang==='fa' ? [] : s.exam.followups ?? []
  const selectedFollow=followups.find(r=>r.id===follow?.id && r.round===follow?.round)
  function leaveFollow(){
    setFollow(null)
    requestAnimationFrame(()=>document.getElementById('follow-'+follow?.round+'-'+follow?.id)?.focus())
  }
  const done=cards.filter(row=>row.review.verdict).length
  const savedOk=s.card?.review.verdict==='ok'
  const savedFix=s.card?.review.verdict==='fix'
  const disabled=s.busy||!!s.conflict
  const navigationDisabled = !!s.conflict || (s.busy && s.destination === undefined)
  function marker(row) {
    const status = row.review.verdict || (row.opened ? null : 'unread')
    if (!status) return null
    return <span className={'verdict '+status} aria-label={t[status]}>{status==='ok'?'✓':status==='fix'?'↺':''}</span>
  }
  function move(step,fromPan=false){
    const current=session.snapshot()
    const base=cards.findIndex(row=>row.id===(current.destination ?? current.card?.id))
    const row=cards[base+step]
    if(navigationDisabled || base<0 || !row) return false
    if(!fromPan)beginMotion()
    return Promise.resolve(session.open(row.id,editing ? 'fix' : undefined)).then(()=>session.snapshot().card?.id===row.id)
  }
  function playStamp(){
    if(reduced) return
    const sticker=page.current?.querySelector('.review-card:not([inert]) .verdict-sticker')
    if(!sticker || session.snapshot().card?.id!==id) return
    const angle=parseFloat(sticker.style.getPropertyValue('--stamp-angle'))
    sticker.animate([
      {opacity:0,transform:`scale(1.18) rotate(${angle-4}deg)`},
      {opacity:1,transform:`rotate(${angle}deg)`},
    ],{duration:240,easing:'cubic-bezier(.18,.72,.24,1)'})
  }
  async function approve(){
    if(session.snapshot().busy || disabled) return
    if(editing)session.edit(s.card.review.comment)
    await session.save('ok',true,playStamp)
  }
  function returnToList(){
    const stage=page.current?.querySelector('.review-stage:not([inert])')
    if(!stage)return
    const box=stage.getBoundingClientRect()
    const transform=getComputedStyle(stage).transform
    const x=transform==='none' ? 0 : new DOMMatrixReadOnly(transform).m41
    const clearance=frame=>direction===1 ? window.innerWidth-frame.left : frame.right
    let distance=clearance(box)
    // A backward swipe can leave two faces moving as the whole deck exits.
    for(const face of stage.querySelectorAll('.review-card')){
      const frame=face.getBoundingClientRect()
      const visible=frame.right>0 && frame.left<window.innerWidth
      if(visible)distance=Math.max(distance,clearance(frame))
      face.style.setProperty('--review-exit-pose',getComputedStyle(face).transform)
      face.style.setProperty('--review-exit-visibility',visible ? 'visible' : 'hidden')
    }
    const exitX=x+direction*Math.ceil(distance+8)
    returnBounds.current={top:box.top,left:box.left-x,width:box.width,height:box.height,exitX}
    setReturnSection(cards[index]?.section)
    session.open(null,editing ? 'fix' : undefined)
  }
  function openCard(row){returnBounds.current=null;setReturnSection(null);listScroll.current=window.scrollY;rememberPosition({listTop:listScroll.current});session.open(row.id)}
  function flagCard(firstCharacter) {
    if(session.snapshot().busy || disabled) return
    flushSync(()=>setEditing(true))
    const field=commentBox.current
    field?.focus({preventScroll:true})
    if(firstCharacter && field){
      const comment=(s.comment+firstCharacter).slice(0,field.maxLength)
      flushSync(()=>session.edit(comment))
      field.setSelectionRange(comment.length,comment.length)
    }
  }
  async function finishComment(confirm=false){
    if(!editing || s.conflict || dismissing.current) return
    const cardId=id
    dismissing.current=true
    setEditing(false)
    try{
      const current=session.snapshot()
      if(current.card?.id!==cardId || current.locked) return
      if(!current.busy && !current.conflict && (current.dirty || (confirm && current.card.review.verdict!=='fix'))) await session.save('fix',false,confirm ? playStamp : undefined)
      const result=session.snapshot()
      if(result.card?.id===cardId && (result.error || result.conflict || result.dirty)) setEditing(true)
    }finally{dismissing.current=false}
  }
  return <div className="expert" data-changing-language={selected!==lang || undefined} dir={isRTL(lang)?'rtl':'ltr'} data-reading={s.card ? true : undefined}>
    <header className="review-bar"><div className="review-bar-inner">
      <div ref={headerRef} className="review-heading">
        <ExamHeading exam={s.exam.exam} lang={lang} onSubject={onSubject} onSection={setListSection} catalog={catalog} subjectOpen={subjectOpen} setSubjectOpen={setSubjectOpen} title={title[lang]} sections={sections} section={s.card ? cards[index]?.section : null}/>
        {status}
        <div className="review-count">
          {available.flatMap(code=>[copy[code].question,copy[code].done].map(label=>
            <span className="count-width" aria-hidden="true" key={code+label}><span className="count-label">{label} </span>{cards.length} / {cards.length}</span>))}
          <AnimatePresence initial={false}>
            <motion.span key={JSON.stringify([lang,s.exam.exam,s.card ? 'card' : done])} lang={lang} dir="auto"
              initial={{opacity:0}} animate={{opacity:1}} exit={{opacity:0}}
              transition={{duration:reduced ? 0 : .26}}>
              <span className="count-label">{s.card ? t.question : t.done} </span><bdi dir="ltr">{s.card ? index+1 : done} / {cards.length}</bdi>
            </motion.span>
          </AnimatePresence>
        </div>
        <div className="review-tools">
          {s.canChat && !s.card && !selectedFollow && <button type="button" className="review-chat"
            aria-label={{ru:'Чат',en:'Chat',fr:'Discussion',ar:'المحادثة',fa:'گفتگو'}[lang]}
            disabled={s.busy || subjectOpen} onClick={enterChat}>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor"
              strokeWidth="1.7" strokeLinejoin="round" aria-hidden="true">
              <path d="M21 11.4c0 4.7-4 8.3-9 8.3-1.3 0-2.6-.2-3.7-.7L3 21l1.5-5A7.8 7.8 0 0 1 3 11.4c0-4.6 4-8.3 9-8.3s9 3.7 9 8.3Z"/>
            </svg>
          </button>}
          <Globe className="review-language" selected={selected} available={available} onChange={switchLanguage}/>
        </div>
      </div>
      <div className="review-progress" role="progressbar" aria-label={t.done} aria-valuemin={0} aria-valuemax={cards.length} aria-valuenow={done}><span style={{transform:`scaleX(${done / (cards.length || 1)})`}}/></div>
    </div>{s.card && <button className="review-back" aria-label={t.list} disabled={navigationDisabled} onClick={returnToList}/>}</header>
    <main ref={page} className="review-page" inert={subjectOpen}>
      {selectedFollow && !s.card && <FollowupCard key={selectedFollow.round+':'+selectedFollow.id} row={selectedFollow} lang={lang}
        section={sections[selectedFollow.section-1]} verdictLabel={t[selectedFollow.originalReview.verdict]} number={cards.findIndex(c=>c.id===selectedFollow.id)+1} onBack={leaveFollow} onSave={session.saveFollowup}/>}
      <AnimatePresence initial={false}>{!s.card && !selectedFollow && <QuestionList key="list" scroll={listScroll} restored={!!returnBounds.current}>
        <AnimatePresence initial={false}><SubjectQuestions key={s.exam.exam} lang={lang} reduced={reduced} previousScroll={previousSubjectScroll}>
        {!!followups.length && <section className="followup-list"><h2>{roundLabels[lang][0]}</h2>
          {followups.map(row=><button key={row.round+':'+row.id} id={'follow-'+row.round+'-'+row.id} className="review-row"
            onClick={()=>{setFollow({id:row.id,round:row.round});window.scrollTo(0,0)}}>
            <small><bdi>{row.id}</bdi></small><span>{row.question[lang]}</span>{marker(row)}
          </button>)}</section>}
        {sections.map((section,i)=><section key={i} className="review-section"><h2><span className="translated-copy">{section}</span></h2>{cards.filter(row=>row.section===i+1).map(row=><button className="review-row" data-card-id={row.id} disabled={s.busy} key={row.id} onClick={()=>openCard(row)}>
          <small>{row.order}</small><span className="translated-copy" dir="auto">{lang === 'en' ? plainEnglish(row.q.en) : keepCountsTogether(row.q[lang],lang)}</span>{marker(row)}
        </button>)}</section>)}
        </SubjectQuestions></AnimatePresence></QuestionList>}</AnimatePresence>
      <AnimatePresence initial={false} onExitComplete={()=>{setReturnSection(null);setCardHeight(null)}}>{s.card && <ReviewStage key="stage" reduced={reduced} bounds={returnBounds} direction={direction}>
        <div className="review-deck" data-motion={reduced ? 'reduced' : light ? 'light' : 'full'} data-depth={Math.min(2,cards.length-index-1)}
          style={{height:cardHeight ?? 'auto'}}>
          <SwipeSurface direction={direction} goBack={returnToList} clearVerdict={session.clearVerdict} disabled={navigationDisabled} move={move} approve={approve} flagCard={flagCard}>
            <CardStack key={reduced ? 'static' : 'moving'} direction={direction} light={light} beginMotion={beginMotion} disabled={navigationDisabled} move={move} card={s.card} cards={cards} index={index} onHeight={setCardHeight} lang={lang} label={t.answer} reduced={reduced}/>
          </SwipeSurface></div></ReviewStage>
      }</AnimatePresence>
      <AnimatePresence initial={false}>{s.card && <motion.div key="verdicts" ref={actionsRef} className="review-actions"
          initial={reduced ? false : {y:'160%'}} animate={{y:'0%'}}
          exit={{y:reduced ? '0%' : '160%',pointerEvents:'none',transition:{duration:reduced ? 0 : .32,ease:[.4,0,.7,1]}}}
          transition={{duration:reduced ? 0 : .46,ease:[.2,.65,.25,1]}} data-editing={(editing || !!s.conflict) || undefined} data-saved-fix={savedFix || undefined} data-saved-ok={savedOk || undefined}>
          {!editing && !s.conflict && <div className="review-ok-slot">
            <SmoothButton className="review-verdict ok" aria-keyshortcuts="Enter" aria-label={t.ok} prefix={savedFix || savedOk ? <VerdictIcon verdict="ok"/> : <EnterHint/>} variant="soft"
              aria-pressed={s.card.review.verdict==='ok'} disabled={disabled} onClick={approve}>{!savedFix && <CenteredLabel className="verdict-label">{t.ok}</CenteredLabel>}</SmoothButton>
          </div>}
          <div className="revision-control">
            {!(editing || s.conflict) && <SmoothButton className="review-verdict fix" aria-label={savedOk ? t.fix : undefined} prefix={<VerdictIcon verdict="fix"/>} variant="soft"
              aria-pressed={s.card.review.verdict==='fix'} disabled={disabled} aria-expanded={editing || !!s.conflict}
              onClick={()=>flagCard()}>{!savedOk && <CenteredLabel className="revision-preview">{(s.card.review.verdict==='fix' && s.card.review.comment.trim()) || t.fix}</CenteredLabel>}</SmoothButton>}
            {(editing || s.conflict) && <div className="review-editor">
              <textarea dir="auto" aria-label={t.fix} placeholder={t.fix} ref={commentBox} maxLength={2000} rows={3}
                readOnly={s.busy} value={s.comment} onChange={e=>session.edit(e.target.value)}/>
              {s.conflict ? <aside role="alert"><p>{t.conflict}</p><p>{t[s.conflict.verdict||'pending']} · {s.conflict.comment}</p>
                <button disabled={s.busy} onClick={session.acceptRemote}>{t.remote}</button>
                <button disabled={s.busy} onClick={()=>session.keepComment(editing ? 'fix' : undefined)}>{t.mine}</button></aside> :
                <button className="review-save" aria-label={t.save} disabled={s.busy} onClick={()=>finishComment(true)}><VerdictIcon verdict="ok"/></button>}
            </div>}
          </div>
        </motion.div>}
      </AnimatePresence>
    </main></div>
}
export async function mount(key,subject){
  const homeCache=key ? await offlineStore(new TextEncoder().encode('expert:'+key)).catch(()=>null) : null
  await restorePosition(homeCache,true)
  subject ??= history.state?.subject
  let home=history.state?.home
  let returningToGate=false
  let switching=false
  const previousSubjectScroll={current:0}
  let unsubscribe
  let saved
  async function createSession(target){
    const tag=target && target!==home ? ':'+target : ''
    const cache=tag ? await offlineStore(new TextEncoder().encode('expert:'+key+tag)).catch(()=>null) : homeCache
    return reviewSession(key,fetch,Date.now,cache,target,expertDevice)
  }
  let session=await createSession(subject)
  async function licenseGate(denied){
    if(returningToGate)return
    returningToGate=true
    unsubscribe?.()
    root.render(null)
    if(!denied && key)return openExpertReview()
    await saved
    await clearExpertKey(key).catch(()=>{})
    return import('../main.jsx').then(({mountReader})=>mountReader(true))
  }
  function rememberView(){
    const state=session.snapshot()
    if(state.locked){queueMicrotask(()=>licenseGate(state.denied));return}
    if(!state.verified || !state.exam)return
    if(!saved && state.authorized){
      saved=saveExpertKey(key).catch(()=>{})
      rememberExpertMode()
    }
    if(!home)home=state.exam.exam
    const card=state.card?.id ?? null
    if(history.state?.home!==home || (history.state?.expertCard ?? null)!==card){
      rememberPosition({home,expertCard:card,cardTop:0})
    }
  }
  function render(retrySubject){
    root.render(<Review session={session} onSubject={switchSubject} retrySubject={retrySubject} previousSubjectScroll={previousSubjectScroll}/>)
  }
  async function switchSubject(target){
    if(switching || returningToGate || target===session.snapshot().exam?.exam)return
    switching=true
    const next=await createSession(target)
    try{
      await Promise.all([session.flush(),next.refresh()])
      const state=next.snapshot()
      if(returningToGate)return
      if(state.locked){void licenseGate(state.denied);return}
      if(session.snapshot().card)return
      if(!state.verified || state.exam?.exam!==target){
        render(()=>switchSubject(target))
        return
      }
      unsubscribe()
      session=next
      rememberPosition({home,subject:target,expertCard:null,listTop:0,cardTop:0})
      unsubscribe=session.subscribe(rememberView)
      previousSubjectScroll.current=window.scrollY
      render()
    }finally{
      if(next!==session)next.dispose()
      switching=false
    }
  }
  const bookmark=history.state?.expertCard
  if(bookmark && key){
    await session.refresh()
    if(session.snapshot().exam?.cards.some(row=>row.id===bookmark))await session.open(bookmark)
  }
  unsubscribe=session.subscribe(rememberView)
  rememberView()
  render()
}
