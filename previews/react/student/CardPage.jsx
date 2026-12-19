import React from 'react'

// A covered card can back the next drag. Reset it only after the spring settles.
function park(page){
  if(!page)return
  page.style.removeProperty('--page-scroll')
  page.scrollTop=0
}

// Reordering a page during promotion can reset native scroll before paint.
function retain(page){
  if(page)page.scrollTop=parseFloat(page.style.getPropertyValue('--page-scroll'))||0
}

// Each side keeps its scroll position during the flip. Only the visible side
// owns the bookmark.
export default function CardPage({screen,live=true,answer=false,parked,children}){
  const inert=screen.inert||!live
  return <section className={'pages study-round'+(answer?' answer-page':'')} ref={live?screen.ref:parked?park:retain}
    tabIndex={inert?undefined:0} inert={inert} aria-hidden={inert||undefined}>
    {children}
  </section>
}
