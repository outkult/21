import React,{useCallback,useEffect,useLayoutEffect,useRef,useState,useSyncExternalStore} from 'react'
import {motion,animate,useMotionValue,useTransform,useIsPresent} from 'motion/react'
import {deckSpring,cardTransition,cardPose} from './deckMotion'
import {motionBudget,retainedFaces} from './expert/motion-budget'
import {leadingGutter,panOrigin,panPose,previewStrength,returnPosition,touchReleaseSpeed} from './expert/pan'
import {wheelGesture} from './expert/wheel'

const motionPreference=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)')
function subscribeMotionPreference(notify){
  motionPreference.addEventListener('change',notify)
  return ()=>motionPreference.removeEventListener('change',notify)
}
export function useReducedMotion(){
  return useSyncExternalStore(subscribeMotionPreference,()=>motionPreference.matches,()=>false)
}

export function useDeckMotion(){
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
  return {reduced,light,beginMotion}
}

const touchSpring={type:'spring',stiffness:320,damping:36,mass:1,restDelta:.5}
const lightSlide={duration:.64,ease:[.22,.61,.3,1]}

// The front content sets one height for every face. The deck stays mounted
// when a drag preview is replaced, so interrupted transitions retain their size.
export function CardDeck({height,className,...props}){
  return <div {...props} className={'card-deck '+className} style={{height:height??'auto'}}/>
}

export function useCardHeight(element,onHeight,active,side,viewport){
  useLayoutEffect(()=>{
    if(!active||!onHeight)return
    const node=element.current
    const page=viewport && node.closest(viewport)
    const measure=()=>{
      const frame=getComputedStyle(node.closest('article'))
      const height=node.offsetHeight+parseFloat(frame.borderTopWidth)+parseFloat(frame.borderBottomWidth)
      if(!page)return onHeight(height)
      const top=Math.max(0,page.scrollTop)
      page.style.setProperty('--page-scroll',top+'px')
      onHeight(Math.min(height-top,page.clientHeight-parseFloat(getComputedStyle(page).paddingTop)))
    }
    measure()
    const observer=new ResizeObserver(measure)
    observer.observe(node)
    if(page){
      observer.observe(page)
      page.addEventListener('scroll',measure)
    }
    return ()=>{observer.disconnect();page?.removeEventListener('scroll',measure)}
  },[element,onHeight,active,side,viewport])
}

function MovingCard({item,front,onHeight,onPark,reduced,drag,render}){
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
    const reveal=distance=>drag.previewOpacity.set(previewStrength(distance))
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
    drag.measureStack()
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
  useCardHeight(element,onHeight,active&&present)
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
    let unsubscribe
    if(departing){
      const {width,gutter}=drag.measureStack()
      const clearEdge=-(width+gutter)-node.offsetHeight*.016-4
      unsubscribe=x.on('change',value=>{
        if(value*direction>clearEdge)return
        unsubscribe()
        onPark(item.index,item.layer,false,true)
      })
    }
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
        if(drag.onTap && !event.isPrimary && event.pointerType==='touch'){handlers.cancel();return}
        if(drag.canStart && !drag.canStart(event.target))return
        event.currentTarget.toggleAttribute('data-selecting',event.altKey || event.shiftKey)
        if(event.shiftKey || drag.disabled || event.button!==0 || !event.isPrimary || event.altKey || drag.pending()) return
        if(!event.target.closest('button,[role=button]')) event.currentTarget.setPointerCapture(event.pointerId)
        drag.wheel.clear()
        const g=beginPan()
        pointer.current={id:event.pointerId,target:event.target,...g,touch:event.pointerType==='touch',sampleX:0,sampleTime:g.time,originX:event.clientX,originY:event.clientY}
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
        if(!g.moved)drag.onTap?.(g.target)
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
  const movement=reduced ? {} : {
    initial:drag.light || item.from===item.index ? false : {y:initialPose.y,rotate:initialPose.rotate},
    animate:{y:drag.light ? 0 : pose.y,rotate:drag.light ? 0 : pose.rotate},transition:cardTransition,
  }
  const behind=item.index>front
  const previewing=drag.previewing && item.index===front+1
  const progress=useTransform(()=>previewStrength(Math.abs(x.get())+(active?drag.backTravel.get():0)))
  const style=reduced ? undefined : {zIndex:-item.index,x,'--turn-progress':progress,'--preview-opacity':previewing ? drag.previewOpacity : undefined}
  return render(item.card,{index:item.index,active,behind,element,previewing,parked:behind&&drag.settled,
    props:{...movement,style,'data-previewing':previewing||(behind&&drag.settled)||undefined,inert:!active,'aria-hidden':!active || undefined}})
}

// Expert and Study supply their own content. Only this stack moves, promotes
// and retires faces. A lower index is always painted over a higher index.
export default function CardStack({card,cards,index,onHeight,reduced,disabled,move,light,beginMotion,direction,
  className,globalWheel=false,canStart,onTap,onBoundary,children:render}){
  const [preview,setPreview]=useState(0)
  const previewOpacity=useMotionValue(0)
  const swipe=useRef(null)
  const handlers=useRef(null)
  const heldPointer=useRef(null)
  const [wheel]=useState(()=>wheelGesture(()=>heldPointer.current===null ? handlers.current : null))
  const stackNode=useRef(null)
  useEffect(()=>{
    const target=globalWheel ? window : stackNode.current
    const handle=event=>{if(!canStart || canStart(event.target))wheel.wheel(event)}
    target.addEventListener('wheel',handle,{passive:false})
    return ()=>{target.removeEventListener('wheel',handle);wheel.clear()}
  },[wheel,globalWheel,canStart])
  const backTravel=useMotionValue(0)
  const stackBounds=useMotionValue({width:0,gutter:0})
  const measureStack=useCallback(()=>{
    const rect=stackNode.current.getBoundingClientRect()
    const bounds={width:rect.width,gutter:leadingGutter(rect,window.innerWidth,direction)}
    stackBounds.set(bounds)
    return bounds
  },[direction,stackBounds])
  useLayoutEffect(()=>{
    const observer=new ResizeObserver(measureStack)
    observer.observe(stackNode.current)
    return ()=>observer.disconnect()
  },[measureStack])
  const returningX=()=>{
    const {width,gutter}=stackBounds.get()
    return returnPosition(backTravel.get(),width,gutter,direction)
  }
  const backX=useTransform(returningX)
  const returning=preview===-1 && index>0
  // Reset after the destination commits. A queued pointermove can otherwise
  // replay over a render-time reset and leave a preview for the next card.
  useLayoutEffect(()=>{
    backTravel.jump(0)
    setPreview(0)
  },[index,backTravel])
  useLayoutEffect(()=>{
    wheel.clear()
    heldPointer.current=null
    backTravel.jump(0)
    setPreview(0)
  },[direction,wheel,backTravel])
  const [stack,setStack]=useState(()=>({front:index,settled:true,turn:0,items:[{index,card,from:index,layer:0}]}))
  if(stack.front!==index){
    const step=swipe.current?.target===index ? swipe.current.step : 0
    const entryPose=step===-1 ? {x:returningX(),y:0,rotate:0} : undefined
    const entrySpeed=step===-1 ? swipe.current.speed : null
    swipe.current=null
    const kept=reduced ? [] : retainedFaces(stack.items,index,light ? 2 : 5)
    // Promote the mounted next face. Only a backward drag uses a separate
    // incoming preview and needs to start a layer at its release position.
    const turn=stack.turn+1
    const returning=stack.items.find(item=>item.index===index)
    const layer=step===-1 ? turn : (returning?.layer ?? (index===stack.front+1 ? 0 : turn))
    setStack({front:index,settled:reduced,turn,items:[...kept,{index,card,layer,entryPose,entrySpeed,from:step ? index-1 : stack.front}]})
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
    light,direction,measureStack,beginMotion,disabled,canStart,onTap,handlers,wheel,backTravel,heldPointer,settled:stack.settled,pending:()=>!!swipe.current,
    available:step=>!!cards[index+step],
    preview:setPreview,previewOpacity,
    previewing:!!preview && !returning,
    commit(step,reset,speed){
      if(disabled)return false
      if(!cards[index+step]){onBoundary?.(step,true);return false}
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
  const turning=!!preview || !stack.settled || stack.items.some(item=>item.index<index)
  return <motion.div ref={stackNode} className={className} data-turning={turning||undefined}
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
    {!reduced && (returning || !next) && render(neighbor,{
      index:index+(preview||1),preview:true,returning,active:false,
      props:{inert:true,'aria-hidden':true,'data-previewing':!returning||undefined,style:returning ? {x:backX,y:0,zIndex:3} : {x:0,y:5,zIndex:-10000}}
    })}
    {faces.map(item=><MovingCard key={item.index+':'+item.layer}
      item={item.index===index ? {...item,card} : item} front={index} onHeight={onHeight}
      onPark={park} reduced={reduced} drag={drag} render={render}/>)}
  </motion.div>
}
