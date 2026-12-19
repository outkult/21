import React,{useEffect,useId,useRef,useState} from 'react'

const offlineCopy={fa:'آفلاین',en:'offline',ru:'нет сети',fr:'hors ligne',ar:'غير متصل'}

export function ConnectionIcon({offline}){
  return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        {offline ? <><path d="M3 3 21 21" className="disconnect-stroke"/><path d="M2 9a16 16 0 0 1 4-2m4-1a16 16 0 0 1 12 3M5 13a11 11 0 0 1 5-2m5 0 4 2M8.5 16.5a5 5 0 0 1 7 0M12 20h.01"/></> :
          <><circle cx="12" cy="12" r="9"/><path d="M12 7v6m0 4h.01"/></>}
      </svg>
}

export default function HeaderStatus({lang,message,retry,label}){
  const [offline,setOffline]=useState(()=>!navigator.onLine)
  const [open,setOpen]=useState(false)
  const ref=useRef(null)
  const id=useId()
  const detail=[offline && offlineCopy[lang],message].filter(Boolean).join(' · ')
  useEffect(()=>{
    const sync=()=>setOffline(!navigator.onLine)
    window.addEventListener('online',sync)
    window.addEventListener('offline',sync)
    return ()=>{window.removeEventListener('online',sync);window.removeEventListener('offline',sync)}
  },[])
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
      <ConnectionIcon offline={offline}/>
    </button>
    {open && <span id={id} className="status-detail">{detail}
      {retry && <button type="button" onClick={retry}>{label}</button>}
    </span>}
  </span>
}
