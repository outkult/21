import React from 'react'
import {flushSync} from 'react-dom'
import {languageNames,nextLanguage} from './expert/languages'
import {transitionLanguage} from './textMotion'
import './language.css'

export default function Globe({size=19,className,selected,available,onChange,disabled}){
  const codes=Object.keys(languageNames).filter(code=>available.includes(code))
  function change(event){
    const next=nextLanguage(codes,selected)
    transitionLanguage(event.currentTarget,()=>flushSync(()=>{onChange(next)}))
  }
  return <button data-globe="" type="button" className={className} aria-label={languageNames[selected]} lang={selected}
    disabled={disabled || codes.length<2} onClick={change}>
    <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6">
      <circle cx="12" cy="12" r="9"/><ellipse cx="12" cy="12" rx="4" ry="9"/><path d="M3 12h18"/>
    </svg>
  </button>
}
