import React,{useEffect,useId,useRef,useState} from 'react'

function ErrorIcon(){
  return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <circle cx="12" cy="12" r="9"/><path d="M12 7v6m0 4h.01"/>
  </svg>
}

export default function HeaderStatus({message:detail,retry,label}){
  const [open,setOpen]=useState(false)
  const ref=useRef(null)
  const id=useId()
  useEffect(()=>{
    if(!detail)setOpen(false)
    if(!open)return
    function outside(e){if(!ref.current?.contains(e.target))setOpen(false)}
    function escape(e){if(e.key==='Escape'){e.preventDefault();e.stopPropagation();setOpen(false)}}
    document.addEventListener('pointerdown',outside,true)
    document.addEventListener('keydown',escape,true)
    return ()=>{document.removeEventListener('pointerdown',outside,true);document.removeEventListener('keydown',escape,true)}
  },[open,detail])
  if(!detail)return null
  return <span ref={ref} className="header-status"
    onPointerEnter={e=>{if(e.pointerType==='mouse')setOpen(true)}}
    onPointerLeave={e=>{if(e.pointerType==='mouse' && !ref.current?.contains(document.activeElement))setOpen(false)}}
    onBlur={e=>{if(!e.currentTarget.contains(e.relatedTarget))setOpen(false)}}>
    <button className="status-icon" type="button" aria-label={detail} aria-expanded={open} aria-controls={open?id:undefined}
      onClick={()=>setOpen(true)}>
      <ErrorIcon/>
    </button>
    {open && <span id={id} className="status-detail">{detail}
      {retry && <button type="button" onClick={retry}>{label}</button>}
    </span>}
  </span>
}
