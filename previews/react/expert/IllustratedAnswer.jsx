import {isRTL} from './languages'
import React, {useId, useState} from 'react'
import {termText} from './Terms'
import {keepCountsTogether} from './counts.js'

export function Figure({figure,russian,lang,overlay,hiddenLabels=false}) {
  const [revealed,setRevealed] = useState(false)
  const toggle = russian && lang !== 'ru'
  const translated = toggle && revealed
  const Component = toggle ? 'button' : 'span'
  const {viewBox, paths} = figure
  const {title, description, labels} = translated ? russian : figure
  const displayLang = translated ? 'ru' : lang
  const maskId = useId()
  const surfaces = paths.filter(({role}) => ['bone','muscle','viscera','cartilage','biliary'].includes(role))
  const isPale = role => role === 'bone' || role === 'cartilage'
  const hasPaleSurface = surfaces.some(({role}) => isPale(role))
  return <Component className="joint-figure" lang={displayLang}
    {...(toggle ? {type:'button', 'aria-pressed':revealed, onClick:()=>setRevealed(value=>!value),
      onKeyDown:event=>{if(event.key==='Escape')setRevealed(false)}} : {role:'img'})} data-labeled={labels.length > 0 || undefined}
    aria-label={hiddenLabels?title:title + '. ' + description}>
    <svg viewBox={'0 0 ' + viewBox.join(' ')} aria-hidden="true">
      {hasPaleSurface && <defs>
        <mask id={maskId} maskUnits="userSpaceOnUse" x="0" y="0" width={viewBox[0]} height={viewBox[1]}>
          {surfaces.map(({role,d}, i) => <path key={i} d={d} fill={isPale(role) ? 'white' : 'black'} fillRule={role === 'bone' ? 'evenodd' : 'nonzero'}/>)}
        </mask>
      </defs>}
      <g strokeLinejoin="round" strokeLinecap="round">
        {paths.map(({role, d}, i) => <React.Fragment key={i}>
          <path className={'joint-' + role} d={d}/>
          {hasPaleSurface && ['ink','guide','mark'].includes(role) &&
            <path className="joint-line-on-pale" d={d} mask={`url(#${maskId})`} strokeWidth={role === 'ink' ? 2 : role === 'guide' ? 1.5 : 1.25}/>}
        </React.Fragment>)}
      </g>
      {!hiddenLabels&&labels.map(({x, y, text, size}, i) => <text key={i} direction={isRTL(displayLang) ? 'rtl' : 'ltr'} x={x} y={y} fontSize={size}
        textAnchor="middle">{text}</text>)}
      {overlay}
    </svg>
    <span aria-hidden="true">{keepCountsTogether(title,displayLang)}</span>
  </Component>
}

export default function IllustratedAnswer({card, lang, Diagram=Figure,bank,active}) {
  const text = card.a[lang]
  const terms = lang === 'ru' ? [] : card.terms?.[lang] ?? []
  const prose = value => termText(keepCountsTogether(value,lang), terms, lang)
  if (!text.includes(':::figure ')) return <p className="review-answer">{prose(text)}</p>
  const russianFigures = lang === 'ru' ? [] : (card.a.ru ?? '').split(/\n\s*\n/)
    .filter(p=>p.startsWith(':::figure ')).map(p=>JSON.parse(p.split('\n',1)[0].slice(':::figure '.length)))
  let figureIndex = 0
  return <div className="joint-answer" data-card-id={card.id}>{text.split(/\n\s*\n/).map((paragraph, index) => {
    const end = paragraph.indexOf('\n')
    if (!paragraph.startsWith(':::figure ') || end < 0)
      return <p className="review-answer" key={index}>{prose(paragraph)}</p>
    const figure = JSON.parse(paragraph.slice(':::figure '.length, end))
    return <p className="review-answer" key={index}>
      <Diagram key={lang} figure={figure} russian={russianFigures[figureIndex++]} lang={lang}
        bank={bank} cardId={card.id} active={active}/>{prose(paragraph.slice(end + 1))}
    </p>
  })}</div>
}
