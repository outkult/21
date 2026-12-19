import React,{useLayoutEffect,useRef} from 'react'
import {motion,useMotionValue,useReducedMotion,useTransform,animate} from 'motion/react'
import {programWheelGesture} from '../expert/wheel'
import {track,swipeTab} from './tabMotion'
import {Paged} from './useScreen'

const interactive='.topic-rail,.study-focus,input,textarea,select,dialog,canvas,.diagram,.forearm,.breath-figure,[role="slider"]'
const spring={type:'spring',stiffness:230,damping:30,restDelta:.0005,restSpeed:.004}

export default function CardPager({tab,rtl,onSelect,children}){
  const viewport=useRef(null)
  const position=useMotionValue(tab)
  const sign=rtl?1:-1
  const x=useTransform(position,n=>n*sign*100+'%')
  const reduced=useReducedMotion()
  const selected=useRef(tab)
  const held=useRef(null)
  const suppress=useRef(false)

  function settle(next){
    if(reduced)position.jump(next)
    else animate(position,next,spring)
  }
  useLayoutEffect(()=>{
    selected.current=tab
    held.current=null
    settle(tab)
    return ()=>position.stop()
  },[tab,rtl,reduced])

  useLayoutEffect(()=>{
    const node=viewport.current
    // Keep ownership of momentum through the tab change.
    const wheel=programWheelGesture(()=>node.clientWidth,step=>{
      const next=Math.max(0,Math.min(2,selected.current-sign*step))
      if(next!==selected.current)onSelect(next)
    })
    function handle(e){
      if(!held.current && !e.target.closest(interactive))wheel(e)
    }
    node.addEventListener('wheel',handle,{passive:false})
    return ()=>node.removeEventListener('wheel',handle)
  },[sign,onSelect])

  function down(e){
    suppress.current=false
    if(!e.isPrimary || e.button!==0 || e.target.closest(interactive) ||
       (window.visualViewport && window.visualViewport.scale!==1))return
    held.current={id:e.pointerId,x:e.clientX,y:e.clientY,last:e.clientX,time:e.timeStamp,width:e.currentTarget.clientWidth}
  }
  function move(e){
    if(e.pointerType==='mouse' && !e.buttons){held.current=null;return}
    const g=held.current
    if(!g || g.id!==e.pointerId)return
    const dx=e.clientX-g.x,dy=e.clientY-g.y
    if(!g.drag){
      if(Math.max(Math.abs(dx),Math.abs(dy))<8)return
      if(Math.abs(dx)<Math.abs(dy)*1.3){held.current=null;return}
      g.drag=true
      g.origin=position.get()
      position.stop()
      e.currentTarget.setPointerCapture(g.id)
      suppress.current=true
    }
    if(e.timeStamp>g.time){
      g.velocity=(e.clientX-g.last)*1000/(e.timeStamp-g.time)
      g.last=e.clientX
      g.time=e.timeStamp
    }
    if(!reduced)position.set(track(g.origin+sign*dx/g.width,2))
  }
  function finish(e){
    const g=held.current
    if(!g || g.id!==e.pointerId)return
    held.current=null
    if(!g.drag)return
    const speed=e.timeStamp-g.time<90?g.velocity||0:0
    const next=e.type==='pointerup'?swipeTab(tab,e.clientX-g.x,g.width,speed,rtl):tab
    if(next===tab)settle(tab)
    else onSelect(next)
  }
  return <Paged.Provider value={true}>
    <div className="card-window" ref={viewport} onPointerDown={down} onPointerMove={move}
      onPointerUp={finish} onPointerCancel={finish} onLostPointerCapture={finish}
      onClickCapture={e=>{if(suppress.current && e.detail){e.preventDefault();e.stopPropagation()}}}>
      <motion.div className="card-track" style={{x}} dir={rtl?'rtl':'ltr'}>{children}</motion.div>
    </div>
  </Paged.Provider>
}
