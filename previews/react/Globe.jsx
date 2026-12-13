import React,{useLayoutEffect,useRef} from 'react'
import {isRTL,languageNames,nextLanguage} from './expert/languages'

const motionAllowed=()=>!matchMedia('(prefers-reduced-motion: reduce)').matches

export default function Globe({size=19,className,selected,available,onChange,disabled}){
  const before=useRef(null)
  const moving=useRef([])
  const codes=Object.keys(languageNames).filter(code=>available.includes(code))
  useLayoutEffect(()=>{
    const positions=before.current
    before.current=null
    if(!positions || !motionAllowed())return
    const offsets=positions.map(([node,left])=>[node,left-node.getBoundingClientRect().left])
    moving.current=offsets.filter(([node,x])=>node.isConnected && Math.abs(x)>1).map(([node,x])=>
      node.animate([{translate:x+'px 0'},{translate:'0px 0'}],{duration:340,easing:'cubic-bezier(.22,.68,.22,1)'}))
  },[selected])

  function change(event){
    const button=event.currentTarget
    const next=nextLanguage(codes,selected)
    if(motionAllowed()){
      const icon=button.querySelector('svg')
      icon.getAnimations().forEach(animation=>animation.cancel())
      icon.animate([{transform:'rotate(0)'},{transform:'rotate(90deg) scale(.8)'},{transform:'rotate(180deg)'}],
        {duration:310,easing:'ease-out'})
      if(isRTL(next)!==isRTL(selected)){
        const parts=button.closest('[data-language-bar]').querySelectorAll('[data-language-part]')
        before.current=Array.from(parts,node=>[node,node.getBoundingClientRect().left])
        moving.current.forEach(animation=>animation.cancel())
      }
    }
    onChange(next)
  }
  return <button type="button" className={className} aria-label={languageNames[selected]} lang={selected}
    disabled={disabled || codes.length<2} onClick={change}>
    <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6">
      <circle cx="12" cy="12" r="9"/><ellipse cx="12" cy="12" rx="4" ry="9"/><path d="M3 12h18"/>
    </svg>
  </button>
}
