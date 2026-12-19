import React from 'react'
import SmoothButton from './smoothui/SmoothButton'

export function CardButton({secondary=false,destructive=false,verdict,type='button',...props}){
  if(verdict)return <SmoothButton type={type} className={'review-verdict '+verdict} variant="soft" {...props}/>
  return <button type={type} className={secondary?'action secondary':destructive?'action destructive':'action'} {...props}/>
}

export default function CardActions({secondary,children,...props}){
  return <div className="card-actions">
    {secondary&&<CardButton secondary disabled={secondary.disabled} autoFocus={secondary.autoFocus}
      onClick={secondary.onClick}>{secondary.label}</CardButton>}
    <CardButton {...props}>{children}</CardButton>
  </div>
}
