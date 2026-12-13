import React, {useEffect, useRef, useState} from 'react'
import {anatomy, brush, cycleAt, phaseAt, lungDrag, diaphragmTap} from '../paper/lungs.js'
import {lessonCopy} from './lessons'
import './breathing.css'

const words={
  fa:['دم','بازدم','هنگام دم دیافراگم پایین می‌رود و ریه‌ها منبسط می‌شوند.','هنگام بازدم دیافراگم بالا می‌آید و هوا از ریه‌ها خارج می‌شود.','ریه‌ها و دیافراگم'],
  ru:['вдох','выдох','На вдохе диафрагма опускается, и легкие расширяются.','На выдохе диафрагма поднимается, и воздух выходит из легких.','Легкие и диафрагма'],
  en:['inhale','exhale','The diaphragm moves down and the lungs expand as you breathe in.','The diaphragm rises and air leaves the lungs as you breathe out.','Lungs and diaphragm'],
  fr:['inspirer','expirer','À l’inspiration, le diaphragme descend et les poumons se dilatent.','À l’expiration, le diaphragme remonte et l’air sort des poumons.','Poumons et diaphragme'],
  ar:['شهيق','زفير','أثناء الشهيق يهبط الحجاب الحاجز وتتمدد الرئتان.','أثناء الزفير يرتفع الحجاب الحاجز ويخرج الهواء من الرئتين.','الرئتان والحجاب الحاجز'],
}

const duration=5200

// Keep the pose outside React so a hold freezes the last painted frame.
export default function Breathing({lang, onRecall, active=true, autoPlay=true}){
  const [expand,contract,inCopy,outCopy,alt]=words[lang]
  const [inhaling,setInhaling]=useState(true)
  const [playing,setPlaying]=useState(()=>autoPlay&&!matchMedia('(prefers-reduced-motion:reduce)').matches)
  const [holding,setHolding]=useState(false)
  const canvas=useRef(null), drag=useRef(null)
  const lastInhale=useRef(true)
  const pose=useRef({volume:.92,inhale:true})
  const display=useRef(null)
  const [visible,setVisible]=useState(false)

  useEffect(()=>{
    const node=canvas.current
    const appearance=matchMedia('(prefers-color-scheme:dark)')
    const reduce=matchMedia('(prefers-reduced-motion:reduce)')
    const context=node.getContext('2d')
    let draw
    function render(){
      const {volume,inhale}=pose.current
      draw?.(volume,inhale,appearance.matches)
      const percent=Math.round(volume*100)
      node.setAttribute('aria-valuenow',String(percent))
      node.setAttribute('aria-valuetext',(inhale?expand:contract)+' '+percent+'%')
      if(lastInhale.current!==inhale){
        lastInhale.current=inhale
        setInhaling(inhale)
      }
    }
    function resize(){
      if(!node.clientWidth || !node.clientHeight)return
      const scale=Math.min(devicePixelRatio || 1,2)
      const width=Math.round(node.clientWidth*scale), height=Math.round(node.clientHeight*scale)
      if(draw && node.width===width && node.height===height)return
      node.width=width
      node.height=height
      draw=brush(context)
      render()
    }
    let inView=false
    function visibility(){setVisible(inView&&!document.hidden)}
    function limitMotion(){if(reduce.matches)setPlaying(false)}
    const observer=new IntersectionObserver(([entry])=>{
      inView=entry.isIntersecting
      visibility()
    })
    observer.observe(node)
    const sizes=new ResizeObserver(resize)
    sizes.observe(node)
    display.current=render
    appearance.addEventListener('change',render)
    reduce.addEventListener('change',limitMotion)
    document.addEventListener('visibilitychange',visibility)
    return ()=>{
      display.current=null
      observer.disconnect()
      sizes.disconnect()
      appearance.removeEventListener('change',render)
      reduce.removeEventListener('change',limitMotion)
      document.removeEventListener('visibilitychange',visibility)
    }
  },[expand,contract])

  useEffect(()=>{
    if(!active || !visible){
      drag.current=null
      setHolding(false)
      return
    }
    if(!playing || holding)return
    const origin=performance.now()-phaseAt(pose.current)*duration
    const interval=1000/(navigator.hardwareConcurrency<=4?30:60)
    let frame, previous
    function tick(now){
      if(drag.current)return
      if(previous===undefined || now-previous>=interval-1){
        previous=now
        pose.current=cycleAt((now-origin)/duration)
        display.current?.()
      }
      frame=requestAnimationFrame(tick)
    }
    frame=requestAnimationFrame(tick)
    return ()=>cancelAnimationFrame(frame)
  },[playing,visible,active,holding])

  function scrub(value){
    const volume=Math.max(0,Math.min(1,value))
    if(volume!==pose.current.volume)pose.current={volume,inhale:volume>pose.current.volume}
    display.current?.()
  }
  function grab(e){
    if(drag.current || !e.isPrimary || e.button!==0)return
    e.currentTarget.setPointerCapture(e.pointerId)
    const bounds=canvas.current.getBoundingClientRect()
    const {volume}=pose.current
    const y=(e.clientY-bounds.top)*334/bounds.height
    drag.current={id:e.pointerId,time:e.timeStamp,x:e.clientX,y:e.clientY,volume,height:bounds.height,
      side:e.clientX<bounds.left+bounds.width/2?-1:1,
      diaphragm:e.currentTarget!==canvas.current||y>anatomy(volume).dome-14}
    setHolding(true)
  }
  function move(e){
    const start=drag.current
    if(start?.id!==e.pointerId)return
    const volume=lungDrag(start,e.clientX,e.clientY)
    if(volume!==null)scrub(volume)
  }
  function release(e){
    const start=drag.current
    if(start?.id!==e.pointerId)return
    drag.current=null
    setHolding(false)
    if(e.type==='pointerup' && diaphragmTap(start,e.timeStamp))onRecall?.()
  }
  function key(e){
    if(drag.current)return
    const volume=pose.current.volume
    const values={ArrowUp:volume+.05,ArrowRight:volume+.05,ArrowDown:volume-.05,ArrowLeft:volume-.05,Home:0,End:1}
    if(e.key===' ' || e.key==='Enter'){
      e.preventDefault()
      if(!e.repeat)setPlaying(value=>!value)
    }else if(Object.hasOwn(values,e.key)){
      e.preventDefault()
      setPlaying(false)
      scrub(values[e.key])
    }
  }
  const gestures={onPointerDown:grab,onPointerMove:move,onPointerUp:release,onPointerCancel:release,onLostPointerCapture:release}
  return <div className="breath-figure" aria-live="off">
    <div className="breath-drawing">
      <canvas ref={canvas} role="slider" tabIndex={0} aria-label={alt} aria-valuemin={0} aria-valuemax={100}
        aria-valuenow={92} onKeyDown={key} {...gestures}/>
      {onRecall&&<button type="button" className="diaphragm" aria-label={lessonCopy(lang).recall+' · '+alt} {...gestures}
        onClick={event=>{if(event.detail===0)onRecall()}}/>}
    </div>
    <p className="explanation">{inhaling?inCopy:outCopy}</p>
  </div>
}
