import React,{useLayoutEffect,useRef,useState} from 'react'
import modelUrl from './arm.bin?url&no-inline'

export default function Arm({position,muscles,rotate,labels,active,retry}){
  const canvas=useRef(null), draw=useRef(null), start=useRef(null)
  const [error,setError]=useState('')
  const [visible,setVisible]=useState(false)
  const pose=useRef({position,muscles})
  useLayoutEffect(()=>{
    const node=canvas.current
    const observer=new IntersectionObserver(([entry])=>setVisible(entry.isIntersecting))
    observer.observe(node)
    return ()=>observer.disconnect()
  },[])
  useLayoutEffect(()=>{
    if(!active || !visible)return
    const node=canvas.current
    const appearance=matchMedia('(prefers-color-scheme:dark)')
    let view
    function display(){
      const {position,muscles}=pose.current
      view?.draw(position,muscles,appearance.matches)
    }
    const controller=new AbortController()
    async function load(){
      try {
        const [{renderer},bytes]=await Promise.all([
          import('./render.js'),
          fetch(modelUrl,{signal:controller.signal}).then(response=>{
            if(!response.ok)throw Error(response.statusText)
            return response.arrayBuffer()
          })
        ])
        if(controller.signal.aborted)return
        view=renderer(node,bytes)
        display()
      } catch(error){
        if(controller.signal.aborted)return
        console.error(error)
        setError(node.getContext('webgl2')?'error':'unsupported')
      }
    }
    const resize=new ResizeObserver(()=>{
      const scale=Math.min(2,devicePixelRatio || 1)
      node.width=Math.round(node.clientWidth*scale)
      node.height=Math.round(node.clientHeight*scale)
      display()
    })
    load()
    draw.current=display
    resize.observe(node)
    // Three.js restores its resources on context recovery. Redraw afterwards.
    const restored=()=>queueMicrotask(display)
    node.addEventListener('webglcontextrestored',restored)
    appearance.addEventListener('change',display)
    return ()=>{
      resize.disconnect()
      controller.abort()
      node.removeEventListener('webglcontextrestored',restored)
      appearance.removeEventListener('change',display)
      draw.current=null
      view?.dispose()
      view=null
    }
  },[active,visible])
  useLayoutEffect(()=>{
    pose.current={position,muscles}
    draw.current?.()
  },[position,muscles])
  return <div className="plate">
    <canvas ref={canvas} role="img" aria-label={labels.image}
      onPointerDown={e=>{
        if(start.current || !e.isPrimary || e.button!==0)return
        e.currentTarget.setPointerCapture(e.pointerId)
        const direction=e.currentTarget.matches(':dir(rtl)')?-1:1
        start.current={x:e.clientX,position,scale:direction*3/e.currentTarget.clientWidth}
      }}
      onPointerMove={e=>{
        if(!start.current || !e.currentTarget.hasPointerCapture(e.pointerId))return
        const delta=(e.clientX-start.current.x)*start.current.scale
        rotate(Math.max(0,Math.min(2,start.current.position+delta)))
      }}
      onLostPointerCapture={()=>{start.current=null}}/>
    {error?<p role="alert">{labels[error]}
      {error==='error'&&<button type="button" onClick={retry}>{labels.retry}</button>}</p>:
      <svg viewBox="0 0 100 30" aria-hidden="true"><path d="M2 23Q50 -4 94 20" strokeWidth="1.6"/><path fill="currentColor" stroke="none" d="M98 23L79 20 91 17 89 6Z"/></svg>}
  </div>
}
