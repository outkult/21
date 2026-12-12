import React,{useEffect,useLayoutEffect,useRef,useState} from 'react'
import {Figure} from '../expert/IllustratedAnswer'
import {pathways,progress,shorten} from './pathways'
import './diagram.css'

const words={
  fa:['پنهان کردن برچسب‌ها','نمایش برچسب‌ها','پخش','مکث','انقباض'],
  ru:['Скрыть подписи','Показать подписи','Воспроизвести','Пауза','Сокращение'],
  en:['Hide labels','Show labels','Play','Pause','Contraction'],
  fr:['Masquer les légendes','Afficher les légendes','Lire','Pause','Contraction'],
  ar:['إخفاء التسميات','إظهار التسميات','تشغيل','إيقاف مؤقت','انقباض'],
}

function Marker({part,value,graph}){
  const [d,start=0,end=1,reverse]=part
  const path=useRef(null)
  const [point,setPoint]=useState(null)
  useLayoutEffect(()=>{
    const node=path.current
    const length=node.getTotalLength()
    const fraction=progress(value,start,end,reverse)
    let distance=length*fraction
    if(graph){
      // Follow the independent axis rather than arc length on a graph.
      const left=node.getPointAtLength(0).x
      const x=left+(node.getPointAtLength(length).x-left)*fraction
      let min=0,max=length
      for(let i=0;i<11;i++){
        distance=(min+max)/2
        if(node.getPointAtLength(distance).x<x)min=distance
        else max=distance
      }
    }
    setPoint(node.getPointAtLength(distance))
  },[value,d,start,end,reverse,graph])
  return <g>
    <path d={d} ref={path} fill="none" stroke="none"/>
    {point&&value>=start&&value<=end&&<>
      {graph&&<path d={'M42 '+point.y+' H'+point.x+' V110'} fill="none" stroke="var(--pencil)" strokeDasharray="3 2"/>}
      <circle cx={point.x} cy={point.y} r="4" fill="var(--pencil)" stroke="var(--surface)" strokeWidth="1.25"/>
    </>}
  </g>
}

export default function Diagram({figure,lang,cardId,bank,active}){
  const key=String(cardId).split('/').at(-1)
  const anatomy=bank?.startsWith('anatomy')
  const graph=bank?.includes('biochemistry')&&key==='14'
  const muscle=bank?.startsWith('histology')&&key==='1.12'
  const routes=anatomy||graph?pathways(key,figure).filter(([d])=>d):[]
  const [hidden,hide]=useState(false)
  const [playing,play]=useState(false)
  const [value,setValue]=useState(0)
  const root=useRef(null)
  const t=words[lang]
  useEffect(()=>{
    if(!playing)return
    if(!active){play(false);return}
    const start=performance.now()-value*4800
    const stop=()=>play(false)
    let frame
    function step(time){
      const next=Math.min(1,(time-start)/4800)
      setValue(Math.max(0,next))
      if(next>=1)stop()
      else frame=requestAnimationFrame(step)
    }
    const observer=new IntersectionObserver(([entry])=>{if(!entry.isIntersecting)stop()})
    observer.observe(root.current)
    document.addEventListener('visibilitychange',stop)
    frame=requestAnimationFrame(step)
    return ()=>{cancelAnimationFrame(frame);observer.disconnect();document.removeEventListener('visibilitychange',stop)}
  },[active,playing])
  if(!figure.labels.length)return <Figure figure={figure} lang={lang}/>
  return <span className="diagram" ref={root}>
    <Figure figure={muscle?shorten(figure,value):figure} lang={lang} hiddenLabels={hidden}
      overlay={routes.map((part,i)=><Marker key={i} part={part} value={value} graph={graph}/>)}/>
    <span className="diagram-tools">
      {(routes.length>0||muscle)&&<>
        <button type="button" aria-label={t[playing?3:2]} onClick={()=>{if(value>=1)setValue(0);play(!playing)}}>
          <svg width="18" height="18" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
            <path d={playing?'M4 3h4v14H4zm8 0h4v14h-4z':'M5 2l12 8-12 8z'}/>
          </svg>
        </button>
        <input type="range" min="0" max="1000" value={Math.round(value*1000)}
          aria-label={muscle?t[4]:figure.title} aria-valuetext={Math.round(value*100)+'%'}
          onPointerDown={()=>play(false)} onChange={e=>{play(false);setValue(e.target.valueAsNumber/1000)}}/>
      </>}
      <button type="button" aria-label={t[hidden?1:0]} title={t[hidden?1:0]} onClick={()=>hide(!hidden)}>
        <svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
          <path d="M2 12Q12 -3 22 12Q12 27 2 12Z"/><circle cx="12" cy="12" r="3"/>
          {hidden&&<path d="M3 3L21 21"/>}
        </svg>
      </button>
    </span>
  </span>
}
