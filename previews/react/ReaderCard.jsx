import React from 'react'

export function ReaderScreen({className,...props}){
  return <main className={'reader-screen '+className} {...props}/>
}

// The stack supplies a motion.article so drag, clipping and measurement keep the same node.
export default function ReaderCard({as:Element='article',variant='page',className='',...props}){
  const surface={page:'reader-card',stack:'study-card',revision:'revision-paper'}[variant]
  return <Element className={(surface+' '+className).trim()} {...props}/>
}
