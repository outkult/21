import React, {useEffect, useRef, useState} from 'react'
import {anatomy, brush, cycleAt} from '../paper/lungs.js'
import {lessonCopy} from './lessons'
import './breathing.css'

const words={
  fa:['دم','بازدم','هنگام دم دیافراگم پایین می‌رود و ریه‌ها منبسط می‌شوند.','هنگام بازدم دیافراگم بالا می‌آید و هوا از ریه‌ها خارج می‌شود.','ریه‌ها و دیافراگم','مکث','پخش','مرحله تنفس'],
  ru:['вдох','выдох','На вдохе диафрагма опускается, и легкие расширяются.','На выдохе диафрагма поднимается, и воздух выходит из легких.','Легкие и диафрагма','Приостановить','Воспроизвести','Фаза дыхания'],
  en:['inhale','exhale','The diaphragm moves down and the lungs expand as you breathe in.','The diaphragm rises and air leaves the lungs as you breathe out.','Lungs and diaphragm','Pause','Play','Breathing phase'],
  fr:['inspirer','expirer','À l’inspiration, le diaphragme descend et les poumons se dilatent.','À l’expiration, le diaphragme remonte et l’air sort des poumons.','Poumons et diaphragme','Pause','Lecture','Phase respiratoire'],
  ar:['شهيق','زفير','أثناء الشهيق يهبط الحجاب الحاجز وتتمدد الرئتان.','أثناء الزفير يرتفع الحجاب الحاجز ويخرج الهواء من الرئتين.','الرئتان والحجاب الحاجز','إيقاف مؤقت','تشغيل','مرحلة التنفس'],
}

const duration=5200

// One clock drives the drawing and slider. React only needs phase changes.
export default function Breathing({lang, onRecall, active=true, autoPlay=true}){
  const [expand,contract,inCopy,outCopy,alt,pause,play,phase]=words[lang]
  const [inhaling,setInhaling]=useState(true)
  const [playing,setPlaying]=useState(()=>autoPlay&&!matchMedia('(prefers-reduced-motion:reduce)').matches)
  const canvas=useRef(null), range=useRef(null), drag=useRef(null)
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
      range.current.value=Math.round((1-volume)*1000)
      range.current.style.setProperty('--progress',(1-volume)*100+'%')
      range.current.setAttribute('aria-valuetext',(inhale?expand:contract)+' '+Math.round(volume*100)+'%')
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
    if(!playing || !visible || !active)return
    const {volume,inhale}=pose.current
    const progress=Math.acos(1-2*volume)/Math.PI
    const origin=performance.now()-(inhale ? .42*progress : 1-.58*progress)*duration
    const interval=1000/(navigator.hardwareConcurrency<=4?30:60)
    let frame, previous
    function tick(now){
      if(previous===undefined || now-previous>=interval-1){
        previous=now
        pose.current=cycleAt((now-origin)/duration)
        display.current?.()
      }
      frame=requestAnimationFrame(tick)
    }
    frame=requestAnimationFrame(tick)
    return ()=>cancelAnimationFrame(frame)
  },[playing,visible,active])

  function scrub(value){
    setPlaying(false)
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
    drag.current={x:e.clientX,y:e.clientY,volume,height:bounds.height,side:e.clientX<bounds.left+bounds.width/2?-1:1,
      diaphragm:e.currentTarget!==canvas.current||y>anatomy(volume).dome-14, moved:false}
  }
  function move(e){
    const start=drag.current
    if(!start || !e.currentTarget.hasPointerCapture(e.pointerId))return
    const dx=(e.clientX-start.x)*start.side, dy=e.clientY-start.y
    if(!start.moved && Math.hypot(dx,dy)<4)return
    start.moved=true
    const delta=start.diaphragm||Math.abs(dy)>Math.abs(dx)?dy:dx
    scrub(start.volume+delta/(start.height*.2))
  }
  function release(e){
    const start=drag.current
    if(!start || !e.currentTarget.hasPointerCapture(e.pointerId))return
    if(!start.moved && start.diaphragm && onRecall)onRecall()
    else if(!start.moved)setPlaying(value=>!value)
    drag.current=null
  }
  const gestures={onPointerDown:grab,onPointerMove:move,onPointerUp:release,onLostPointerCapture:()=>{drag.current=null}}
  return <div className="breath-figure" aria-live="off">
    <div className="breath-drawing">
      <canvas ref={canvas} role="img" aria-label={alt} {...gestures}/>
      {onRecall&&<button type="button" className="diaphragm" aria-label={lessonCopy(lang).recall+' · '+alt} {...gestures}
        onClick={event=>{if(event.detail===0)onRecall()}}/>}
      <button type="button" className="breath-play" aria-label={playing?pause:play} onClick={()=>setPlaying(value=>!value)}>
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d={playing?'M6 4h4v16H6zM14 4h4v16h-4z':'M6 3l15 9-15 9z'}/></svg>
      </button>
    </div>
    <div className="breath-scale">
      <button type="button" onClick={()=>scrub(1)}>{expand}</button>
      <input aria-label={phase} type="range" min="0" max="1000" step="1" defaultValue="80"
        ref={range} onPointerDown={()=>setPlaying(false)} onInput={e=>scrub(1-e.currentTarget.valueAsNumber/1000)}/>
      <button type="button" onClick={()=>scrub(0)}>{contract}</button>
    </div>
    <p className="explanation">{inhaling?inCopy:outCopy}</p>
  </div>
}
