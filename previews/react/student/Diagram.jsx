import React,{useEffect,useLayoutEffect,useRef,useState} from 'react'
import {Figure} from '../expert/IllustratedAnswer'
import {pathways,progress,shorten,cycleProgress} from './pathways'
import './diagram.css'

const words={
  fa:['پنهان کردن برچسب‌ها','نمایش برچسب‌ها'],
  ru:['Скрыть подписи','Показать подписи'],
  en:['Hide labels','Show labels'],
  fr:['Masquer les légendes','Afficher les légendes'],
  ar:['إخفاء التسميات','إظهار التسميات'],
}

function Marker({part,value,graph}){
  const [d,start=0,end=1,reverse]=part
  const path=useRef(null)
  const point=useRef(null),guide=useRef(null)
  const length=useRef(0)
  useLayoutEffect(()=>{length.current=path.current.getTotalLength()},[d])
  useLayoutEffect(()=>{
    const node=path.current
    const size=length.current
    const fraction=progress(value,start,end,reverse)
    let distance=size*fraction
    if(graph){
      // Follow the independent axis rather than arc length on a graph.
      const left=node.getPointAtLength(0).x
      const x=left+(node.getPointAtLength(size).x-left)*fraction
      let min=0,max=size
      for(let i=0;i<11;i++){
        distance=(min+max)/2
        if(node.getPointAtLength(distance).x<x)min=distance
        else max=distance
      }
    }
    const {x,y}=node.getPointAtLength(distance)
    point.current.setAttribute('cx',x)
    point.current.setAttribute('cy',y)
    guide.current?.setAttribute('d','M42 '+y+' H'+x+' V110')
  },[value,d,start,end,reverse,graph])
  return <g>
    <path d={d} ref={path} fill="none" stroke="none"/>
    {graph&&<path ref={guide} fill="none" stroke="var(--pencil)" strokeDasharray="3 2"/>}
    <circle ref={point} r="4" fill="var(--pencil)" stroke="var(--surface)" strokeWidth="1.25"/>
  </g>
}

function usePlayback(root,active){
  const [value,setValue]=useState(0)
  useEffect(()=>{
    if(!active)return
    const reduce=matchMedia('(prefers-reduced-motion: reduce)')
    let visible=false,frame,previous
    function step(time){
      if(previous!=null){
        const delta=time-previous
        setValue(current=>cycleProgress(current,delta))
      }
      previous=time
      frame=requestAnimationFrame(step)
    }
    function sync(){
      cancelAnimationFrame(frame)
      previous=undefined
      if(visible&&!document.hidden&&!reduce.matches)frame=requestAnimationFrame(step)
    }
    const observer=new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;sync()})
    observer.observe(root.current)
    document.addEventListener('visibilitychange',sync)
    reduce.addEventListener('change',sync)
    return ()=>{
      cancelAnimationFrame(frame)
      observer.disconnect()
      document.removeEventListener('visibilitychange',sync)
      reduce.removeEventListener('change',sync)
    }
  },[active,root])
  return value
}

// Keep the static figure and labels out of the marker animation loop.
function Markers({routes,active,root,graph}){
  const value=usePlayback(root,active)
  return routes.map((part,i)=>{
    const [,start=0,end=1]=part
    return value>=start&&value<=end?<Marker key={i} part={part} value={value} graph={graph}/>:null
  })
}

export default function Diagram({figure,lang,cardId,bank,active}){
  const key=String(cardId).split('/').at(-1)
  const anatomy=bank?.startsWith('anatomy')
  const graph=bank?.includes('biochemistry')&&key==='14'
  const muscle=bank?.startsWith('histology')&&key==='1.12'
  const routes=anatomy||graph?pathways(key,figure).filter(([d])=>d):[]
  const [hidden,hide]=useState(false)
  const animated=routes.length>0||muscle
  const root=useRef(null)
  const t=words[lang]
  const value=usePlayback(root,active&&muscle)
  if(!figure.labels.length&&!animated)return <Figure figure={figure} lang={lang}/>
  return <span className="diagram" ref={root}>
    <Figure figure={muscle?shorten(figure,value):figure} lang={lang} hiddenLabels={!animated&&hidden}
      overlay={routes.length>0&&<Markers routes={routes} active={active} root={root} graph={graph}/>}/>
    {!animated&&<span className="diagram-tools">
      <button type="button" aria-label={t[hidden?1:0]} title={t[hidden?1:0]} onClick={()=>hide(!hidden)}>
        <svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
          <path d="M2 12Q12 -3 22 12Q12 27 2 12Z"/><circle cx="12" cy="12" r="3"/>
          {hidden&&<path d="M3 3L21 21"/>}
        </svg>
      </button>
    </span>}
  </span>
}
