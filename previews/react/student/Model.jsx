import React,{useLayoutEffect,useRef,useState} from 'react'
import modelUrl from '../paper/arm.bin?url&no-inline'
import {modelLabels,modelScales} from './models.js'
import {iris} from './iris.js'
import './forearm.css'

async function loadView(node,lesson,signal){
  if(lesson==='pupil')return iris(node)
  const [{modelRenderer},bytes]=await Promise.all([
    import('./elbow.js'),
    lesson==='elbow'&&fetch(modelUrl,{signal}).then(response=>{
      if(!response.ok)throw Error(response.statusText)
      return response.arrayBuffer()
    })
  ])
  if(!signal.aborted)return modelRenderer(node,lesson,bytes)
}

function Plate({lesson,active,value,max,change,labels}){
  const canvas=useRef(null),draw=useRef(null),pose=useRef(value),drag=useRef(null)
  const [visible,setVisible]=useState(false)
  const [error,setError]=useState('')
  const [attempt,retry]=useState(0)
  useLayoutEffect(()=>{
    const observer=new IntersectionObserver(([entry])=>setVisible(entry.isIntersecting))
    observer.observe(canvas.current)
    return ()=>observer.disconnect()
  },[])
  useLayoutEffect(()=>{
    if(!active || !visible)return
    const node=canvas.current
    const appearance=matchMedia('(prefers-color-scheme:dark)')
    const controller=new AbortController()
    let view
    function display(){
      if(node.width && node.height)view?.draw(pose.current,appearance.matches)
    }
    const resize=new ResizeObserver(()=>{
      const scale=Math.min(2,devicePixelRatio || 1)
      node.width=Math.round(node.clientWidth*scale)
      node.height=Math.round(node.clientHeight*scale)
      display()
    })
    resize.observe(node)
    const restore=()=>queueMicrotask(display)
    node.addEventListener('webglcontextrestored',restore)
    appearance.addEventListener('change',display)
    draw.current=display
    setError('')
    loadView(node,lesson,controller.signal).then(result=>{
      if(controller.signal.aborted){result?.dispose?.();return}
      view=result
      display()
    }).catch(()=>{
      if(!controller.signal.aborted)setError(lesson!=='pupil'&&!node.getContext('webgl2')?'unsupported':'error')
    })
    return ()=>{
      controller.abort()
      resize.disconnect()
      node.removeEventListener('webglcontextrestored',restore)
      appearance.removeEventListener('change',display)
      draw.current=null
      view?.dispose?.()
      view=null
    }
  },[active,visible,attempt,lesson])
  useLayoutEffect(()=>{
    pose.current=value
    draw.current?.()
  },[value])
  return <div className="plate">
    <canvas ref={canvas} role="img" aria-label={labels[lesson].image}
      onPointerDown={e=>{
        if(e.button!==0 || !e.isPrimary || drag.current)return
        e.currentTarget.setPointerCapture(e.pointerId)
        const direction=e.currentTarget.matches(':dir(rtl)')?-1:1
        drag.current={x:e.clientX,value,scale:direction*max*1.5/e.currentTarget.clientWidth}
      }}
      onPointerMove={e=>{
        const start=drag.current
        if(!start || !e.currentTarget.hasPointerCapture(e.pointerId))return
        change(Math.max(0,Math.min(max,Math.round(start.value+(e.clientX-start.x)*start.scale))))
      }}
      onLostPointerCapture={()=>{drag.current=null}}/>
    {error&&<p role="alert">{labels[error]}
      {error==='error'&&<button type="button" onClick={()=>retry(n=>n+1)}>{labels.retry}</button>}</p>}
  </div>
}

function Figure({lesson,lang,active=true}){
  const labels=modelLabels[lang]??modelLabels.en
  const t=labels[lesson]
  const {max,initial,threshold,offset=0}=modelScales[lesson]
  const [value,setValue]=useState(initial)
  const phase=Number(value>=threshold)
  return <div className="forearm">
    <Plate {...{lesson,active,value,max,labels}} change={setValue}/>
    <div className="scale">
      <button type="button" onClick={()=>setValue(0)} aria-pressed={value===0}>{t.ends[0]}</button>
      <input type="range" min="0" max={max} value={value} aria-label={t.control}
        aria-valuetext={(value-offset)+(max===100?'%':'°')} onChange={e=>setValue(e.target.valueAsNumber)}/>
      <button type="button" onClick={()=>setValue(max)} aria-pressed={value===max}>{t.ends[1]}</button>
    </div>
    <p className="explanation" aria-live="polite">{t.notes[phase]}</p>
  </div>
}

export default function Model(props){
  return <Figure key={props.lesson} {...props}/>
}
