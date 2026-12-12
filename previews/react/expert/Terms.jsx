import {isRTL} from './languages'
import {glossaryPattern} from './glossary.js'
import React, {createContext, useContext, useLayoutEffect, useRef, useState} from 'react'

export function plainEnglish(text) {
  return text.replace(/\bet al\.(?=\s*$)/gi, 'and others.')
}

const GlossaryContext = createContext(null)

export function CardGlossary({children}) {
  const [active,setActive] = useState(new Set())
  const positions = useRef(null)
  const motions = useRef([])
  function select(concept, show, target) {
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
      const words = target.closest('article')?.querySelectorAll('[data-flow-word], .review-term') ?? []
      positions.current = [...words].map(word => [word,word.getBoundingClientRect()])
      motions.current.forEach(animation => animation.cancel())
      motions.current = []
    }
    setActive(previous => {
      const next = new Set(previous)
      if (show) next.add(concept)
      else next.delete(concept)
      return next
    })
  }
  useLayoutEffect(() => {
    if (!positions.current) return
    const shifts = positions.current.map(([word,old]) => {
      const box = word.getBoundingClientRect()
      return [word,old.left-box.left,old.top-box.top]
    })
    positions.current = null
    for (const [word,x,y] of shifts) {
      if (Math.abs(x)+Math.abs(y)<1) continue
      motions.current.push(word.animate([{left:x+'px',top:y+'px'},{left:'0px',top:'0px'}],
        {duration:260,easing:'cubic-bezier(.2,.7,.25,1)'}))
    }
    return () => motions.current.forEach(animation => animation.cancel())
  },[active])
  return <GlossaryContext.Provider value={{active,select}}>{children}</GlossaryContext.Provider>
}

function Term({children, concept, russian, lang}) {
  const {active,select} = useContext(GlossaryContext)
  const revealed = active.has(concept)
  return <span role="button" tabIndex={0} className="review-term" aria-pressed={revealed}
    onKeyDown={event => {
      if (!['Enter',' ','Escape'].includes(event.key)) return
      event.preventDefault()
      if (!event.repeat) select(concept,event.key === 'Escape' ? false : !revealed,event.currentTarget)
    }}
    onClick={event => select(concept,!revealed,event.currentTarget)}>
    <bdi key={String(revealed)} className="term-word" lang={revealed ? 'ru' : lang}
      dir={revealed || !isRTL(lang) ? 'ltr' : 'rtl'}>{revealed ? russian : children}</bdi>
  </span>
}

function translatedText(phrase, russian, start, runs) {
  if (phrase !== phrase.toLocaleLowerCase() && phrase === phrase.toLocaleUpperCase())
    russian = russian.toLocaleUpperCase('ru')
  else if (/^\p{Lu}/u.test(phrase))
    russian = russian.replace(/^\p{Ll}/u, letter => letter.toLocaleUpperCase('ru'))

  // Map emphasis by word position when a translated phrase has a different word count.
  const sourceWords = [...phrase.matchAll(/\S+/gu)]
  const targetWords = [...russian.matchAll(/\S+/gu)]
  let word = 0
  return russian.split(/(\s+)/u).map((part, i) => {
    if (!part.trim()) return part
    const source = sourceWords[Math.floor(word++ * sourceWords.length / targetWords.length)]
    const from = start + source.index
    const bold = runs.some(run => run.bold && run.start < from + source[0].length && run.end > from)
    return bold ? <strong key={i}>{part}</strong> : part
  })
}

// Match whole terms, including aliases. Prefer the longest phrase at a shared start.
export function termText(text, terms, lang) {
  let offset = 0
  const runs = text.split('**').map((part,i) => {
    const start = offset
    offset += part.length
    return {start, end:offset, bold:i % 2 === 1}
  })
  text = text.replaceAll('**', '')
  function formatted(start, end, movable = false) {
    return runs.filter(run => start < run.end && end > run.start).map(run => {
      const part = text.slice(Math.max(start,run.start), Math.min(end,run.end))
      const content = movable && terms.length ? part.split(/(\s+)/u).map((word,i) =>
        word.trim() ? <span data-flow-word="" key={i}>{word}</span> : word) : part
      return run.bold ? <strong key={run.start}>{content}</strong> : content
    })
  }
  const hits = []
  for (const [phrase, russian] of terms) {
    if (!phrase) continue
    const pattern = glossaryPattern(phrase,lang)
    for (const match of text.matchAll(pattern)) hits.push({start:match.index, phrase:match[0], russian})
  }
  hits.sort((a,b) => a.start - b.start || b.phrase.length - a.phrase.length)
  const parts = []
  offset = 0
  for (const {start,phrase,russian} of hits) {
    if (start < offset) continue
    parts.push(formatted(offset,start,true), <Term key={lang + start + phrase + russian} lang={lang} concept={russian.normalize().toLocaleLowerCase('ru')} russian={translatedText(phrase,russian,start,runs)}>{formatted(start, start + phrase.length)}</Term>)
    offset = start + phrase.length
  }
  parts.push(formatted(offset,text.length,true))
  return parts
}
