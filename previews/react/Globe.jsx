import React from 'react'
import {languageNames,nextLanguage} from './expert/languages'

export default function Globe({size=19,className,selected,available,onChange,disabled}){
  return <button type="button" className={className} aria-label={languageNames[selected]} lang={selected}
    disabled={disabled || available.length<2} onClick={()=>onChange(nextLanguage(available,selected))}>
    <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6">
      <circle cx="12" cy="12" r="9"/><ellipse cx="12" cy="12" rx="4" ry="9"/><path d="M3 12h18"/>
    </svg>
  </button>
}
