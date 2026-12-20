import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import postcss from 'postcss'
import {checkDesign,checkReader} from './design.js'

test('reader screens and controls use the shared design system',checkReader)
test('Study keeps keyboard focus cues on controls without outlining the full card',()=>{
  const css=postcss.parse(readFileSync(new URL('../react/student/study.css',import.meta.url),'utf8'))
  const outlines=[]
  css.walkDecls(/^outline/,({parent,value})=>{
    if(parent.selectors.some(s=>/\.(?:card-side|study-round)(?::focus-visible)?$/.test(s)))outlines.push(value)
  })
  assert.deepEqual(outlines,['none'])
})
test('only the shared button and color tokens define Expert verdicts',()=>{
  assert.throws(()=>checkDesign('Rating.jsx','const rating=<SmoothButton className="review-verdict fix" variant="soft"/>'),/shared component/)
  for(const name of ['revision-ink','revision-fill','approval-ink','approval-fill','verdict-contrast'])
    assert.throws(()=>checkDesign('rating.css','.rating{--'+name+':var(--ink)}'),/shared\/layout.css/)
})
test('sharing spring values alone cannot substitute for the shared deck',()=>{
  for(const file of ['expert/Review.jsx','student/StudyCard.jsx']){
    assert.throws(()=>checkDesign(file,"import {cardPose} from '../deckMotion'; const turn=<LocalDeck/>"),/shared CardStack/)
    assert.throws(()=>checkDesign(file,"import Stack from '../CardStack'; const turn=<LocalDeck/>"),/shared CardStack/)
    assert.throws(()=>checkDesign(file,"import Stack from '../CardStack'; const turn=<Stack/>"),/inside CardDeck/)
    checkDesign(file,"import Stack,{CardDeck} from '../CardStack'; const turn=<CardDeck><Stack/></CardDeck>")
  }
})
test('Study keeps scroll and clipping out of the card and its swipe path',()=>{
  for(const style of ['.study-stack{overflow:clip}', '.study-content{overflow-y:auto}',
    '.study-leaf .card-side{overflow:hidden}', '.topic-back bdi{text-overflow:ellipsis}',
    '.topic-prompt{-webkit-line-clamp:4}'])
    assert.throws(()=>checkDesign('student/study.css',style),/student\/study.css:/)
  checkDesign('student/study.css','.student .pages,.topic-rail{overflow:auto}.topic-back bdi{overflow-wrap:anywhere}')
})
test('a fallback cannot recreate the old reconnect screen or its own theme',()=>{
  for(const example of ['<main className="gate"/>','<article/>','<button onClick={back}>Expert</button>',
    '<input/>','<button className="fallback">retry</button>',
    '<SmoothButton>retry</SmoothButton>','<progress/>','<div className="reader-card"/>'])
    assert.throws(()=>checkDesign('Fallback.jsx','const screen='+example),/Fallback.jsx:/)
  for(const style of ['--ink:red','--card-radius:4px','color:#123','font:14px system-ui'])
    assert.throws(()=>checkDesign('fallback.css','.fallback{'+style+'}'),/fallback.css:/)
  checkDesign('Fallback.jsx','const screen=<ReaderCard><CardActions>retry</CardActions></ReaderCard>')
})

test('one stationary deck owns shadow, height and drag opacity in both modes',()=>{
  const shared=readFileSync(new URL('deck.css',import.meta.url),'utf8')
  const study=readFileSync(new URL('../react/student/study.css',import.meta.url),'utf8')
  assert.match(shared,/\.card-deck\{box-shadow:var\(--card-shadow\)/)
  assert.match(shared,/\.card-deck\{[^}]*transition:height var\(--card-resize\)/)
  assert.match(shared,/\[data-previewing\][^{]*review-card-content[^{]*card-answer[^}]*var\(--preview-opacity/)
  assert.doesNotMatch(study,/study-return|--fold-scale|box-shadow|[;{]visibility:hidden/)
  assert.match(study,/min-height:max\(100%,100cqh\)/)
})

test('Study and Expert share the question band and keep their card shadows',()=>{
  const shared=readFileSync(new URL('deck.css',import.meta.url),'utf8')
  const study=readFileSync(new URL('../react/student/study.css',import.meta.url),'utf8')
  const review=readFileSync(new URL('../react/expert/review.css',import.meta.url),'utf8')
  assert.match(review,/\.review-card h1,\.question-band\{[^}]*--section-light[^}]*--section-shade/)
  const layout=readFileSync(new URL('layout.css',import.meta.url),'utf8')
  assert.doesNotMatch(layout,/\.card-side\[data-tone\]\{[^}]*background:/)
  assert.match(review,/\.question-band h2\{font:var\(--reader-prompt\)/)
  assert.doesNotMatch(study,/rotateY|backface-visibility|answer-side/)
  assert.match(shared,/\.reader-card,\.study-card,\.revision-paper\{[^}]*box-shadow:var\(--card-shadow\)/)
  assert.doesNotMatch(shared,/--card-lift|\.card-deck \.reader-card\{[^}]*transition:--card-fill/)
})

test('interface copy never uses dot separators',()=>{
  for(const source of ['<span>Сегодня · 3</span>',"items.join(' • ')",'<p>A &middot; B</p>'])
    assert.throws(()=>checkDesign('Title.jsx',source),/dot separators/)
})

test('the Study page scrolls over the same header layer as Expert',()=>{
  const expert=readFileSync(new URL('../react/expert/review.css',import.meta.url),'utf8')
  const study=readFileSync(new URL('../react/student/study.css',import.meta.url),'utf8')
  assert.match(expert,/\.review-stage,\.study-viewport\{[^}]*z-index:4/)
  assert.match(study,/margin-block:calc\(-1 \* var\(--header-height\)\) 0/)
  assert.match(study,/padding-top:calc\(var\(--header-height\) \+ var\(--page-top\)\)/)
})

test('Study rows use the full pager width and scroll horizontally within it',()=>{
  const css=postcss.parse(readFileSync(new URL('../react/student/study.css',import.meta.url),'utf8'))
  const rules=new Map()
  css.walkDecls(({parent,prop,value})=>rules.set(parent.selector+' '+prop,value))
  assert.equal(rules.get('.topic-map width'),'100%')
  assert.equal(rules.get('.topic-map max-width'),undefined)
  assert.equal(rules.get('.topic-row display'),'grid')
  const columns=[]
  css.walkRules('.topic-row',row=>row.walkDecls('grid-template-columns',decl=>{
    columns.push([row.parent.params,decl.value])
  }))
  assert.deepEqual(columns,[[undefined,'minmax(0,1fr)'],['(min-width:1024px)','320px minmax(0,1fr)']])
  assert.equal(rules.get('.topic-rail overflow'),'auto')
  assert.equal(rules.get('.topic-rail scroll-padding-inline'),'var(--rail-inset)')
})
