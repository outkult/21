import React from 'react'
import SmoothButton from '../smoothui/SmoothButton'

export function Matches({questions,busy,onAsk}){
  return <div className="matches">
    {questions.map(q=><SmoothButton key={q} type="button" variant="ghost"
      disabled={busy} onClick={()=>onAsk(q)}>{q}</SmoothButton>)}
  </div>
}

export default function ComposerField({input,disabled,submitLabel,onEscape,...props}){
  return (
    <div className="composer">
      <textarea rows={1} ref={input} enterKeyHint="send" autoComplete="off" {...props}
          onKeyDown={event=>{
            if(event.key==='Escape')onEscape?.()
            if(event.key==='Enter' && !event.shiftKey && !event.nativeEvent.isComposing && event.keyCode!==229){
              event.preventDefault()
              if(!event.repeat)event.currentTarget.form.requestSubmit()
            }
          }}
      />
        <SmoothButton type="submit" shape="pill" size="icon-lg" variant="soft"
          disabled={disabled} aria-label={submitLabel}>
          <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor"
            strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M12 20V4m-7 7 7-7 7 7"/>
          </svg>
        </SmoothButton>
      </div>
  )
}
