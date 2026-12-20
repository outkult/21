import React,{memo,useLayoutEffect,useRef,useState} from 'react'
import ReaderCard from '../ReaderCard'
import {studyQuestion} from '../../shared/reader'
import {trackScroll} from '../../shared/resume'
import {rememberPage,savedPage} from './page'
import {silhouette} from './topics'
import {studyGestures} from './studyMotion'

// A preview uses only the first illustration's linework, without labels, masks or model runtimes.
function Sketch({id}){
  const node=useRef(null)
  const [figure,setFigure]=useState(null)
  useLayoutEffect(()=>{
    const observer=new IntersectionObserver(([entry])=>{
      if(!entry.isIntersecting)return
      observer.disconnect()
      const json=studyQuestion(id)?.a.match(/:::figure ([^\n]+)/)?.[1]
      if(!json)return
      try{
        const {viewBox,paths}=JSON.parse(json)
        setFigure({viewBox,paths:paths.slice(0,16)})
      }catch{/* Keep the card selectable even when a drawing is unavailable. */}
    },{rootMargin:'180px'})
    observer.observe(node.current)
    return ()=>observer.disconnect()
  },[id])
  return <span className="topic-sketch" aria-hidden="true" ref={node}>
    {figure&&<svg viewBox={'0 0 '+figure.viewBox.join(' ')} fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round">
      {figure.paths.map(({d,role},i)=><path key={i} d={d} data-part={role}/>)}
    </svg>}
  </span>
}

const Cover=memo(function Cover({card,open}){
  const {d,height}=silhouette(card.q)
  return <ReaderCard as="button" className="topic-cover" type="button" data-index={card.index} data-highlighted={card.highlighted||undefined}
    onClick={e=>open(card.index,e.currentTarget.parentElement)} aria-label={card.q}>
    {card.illustrated?<Sketch id={card.id}/>:(
      <svg className="topic-lines" aria-hidden="true" viewBox={'0 0 42 '+height}>
        <path d={d} transform="translate(1 0)" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
      </svg>
    )}
  </ReaderCard>
})

const Row=memo(function Row({row,open,offsets,save}){
  const rail=useRef(null)
  const drag=useRef(null)
  // Touch and trackpad gestures scroll natively. Capture mouse drags only
  // once the pointer leaves the tap threshold on an overflowing row.
  function down(e){
    const node=e.currentTarget
    if(e.pointerType==='mouse'&&e.button===0&&node.scrollWidth>node.clientWidth)
      drag.current={id:e.pointerId,x:e.clientX,left:node.scrollLeft}
  }
  function move(e){
    const start=drag.current,node=e.currentTarget
    if(!start||start.id!==e.pointerId||!e.buttons)return
    const dx=e.clientX-start.x
    if(!node.hasPointerCapture(e.pointerId)){
      if(Math.abs(dx)<4)return
      node.setPointerCapture(e.pointerId)
      node.style.scrollSnapType='none'
    }
    node.scrollLeft=start.left-dx
  }
  function end(e){
    drag.current=null
    e.currentTarget.style.removeProperty('scroll-snap-type')
  }
  useLayoutEffect(()=>{
    const node=rail.current
    function fit(){
      const style=getComputedStyle(node)
      const width=node.clientWidth-parseFloat(style.paddingLeft)-parseFloat(style.paddingRight)
      const gap=parseFloat(style.columnGap)
      const tap=parseFloat(style.getPropertyValue('--tap'))
      node.style.setProperty('--slots',Math.max(1,Math.floor((width+gap)/(tap+gap))))
    }
    fit()
    node.scrollLeft=offsets.current[row.key]??0
    const resize=new ResizeObserver(fit)
    resize.observe(node)
    const stop=trackScroll(node,()=>{
      offsets.current[row.key]=node.scrollLeft
      save()
    })
    return ()=>{stop();resize.disconnect()}
  },[row,save])
  return <section className="topic-row" data-tone={row.color}>
    <div className="topic-heading">
      <h2>{row.name}</h2>
    </div>
    <div className="topic-rail" data-row={row.key} ref={rail}
      onPointerDown={down} onPointerMove={move} onPointerUp={end} onLostPointerCapture={end} onPointerCancel={end}>
      {row.cards.map(card=><Cover key={card.id} card={card} open={open}/>)}
    </div>
  </section>
})

export function StudyHeading({title,today,count,lang,close}){
  return <div className="study-heading">
    <h1>{close?<button className="topic-back" type="button" onClick={close}>{title}</button>:title}</h1>
    <span>{today} · {count.toLocaleString(lang)}</span>
  </div>
}

export default memo(function TopicMap({state,rows,subject,today,count,open,map,hidden}){
  const callback=useRef(open)
  callback.current=open
  const [saved]=useState(()=>savedPage(state).topics)
  const offsets=useRef({...saved?.offsets})
  const save=React.useCallback(()=>{
    if(map.current)rememberPage(state,{topics:{top:map.current.scrollTop,offsets:offsets.current}})
  },[state.bank,state.lang,map])
  const choose=React.useCallback((index,rail)=>{
    // A tap can precede the debounced scroll save. Capture this exact rail now.
    offsets.current[rail.dataset.row]=rail.scrollLeft
    save()
    callback.current(index)
  },[save])
  useLayoutEffect(()=>{
    const node=map.current
    node.scrollTop=saved?.top??0
    const gestures=studyGestures(node)
    const stop=trackScroll(node,save)
    return ()=>{stop();gestures()}
  },[save,saved,map])
  return <div ref={map} className="topic-map" inert={hidden} aria-hidden={hidden||undefined}>
    <StudyHeading title={subject} today={today} count={count} lang={state.lang}/>
    {rows.map(row=><Row key={row.key} row={row} open={choose} offsets={offsets} save={save}/>)}
  </div>
})
