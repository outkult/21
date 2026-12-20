import {test} from 'node:test'
import {topicRows} from './topics.js'
import assert from 'node:assert/strict'
import {fileURLToPath} from 'node:url'
import {runnerImport} from 'vite'
import {createElement} from 'react'
import {renderToStaticMarkup} from 'react-dom/server'

// Render the reader itself. Node has no stylesheet loader or browser listeners.
globalThis.window=new EventTarget()
window.innerWidth=390
globalThis.document=new EventTarget()
const {module:{default:StudyCard,StudyDeck}}=await runnerImport(fileURLToPath(new URL('./StudyCard.jsx',import.meta.url)),{
  root:fileURLToPath(new URL('../../',import.meta.url)),
  plugins:[{name:'markup-only',enforce:'pre',resolveId:id=>id.endsWith('.css')?'\0style':id==='../../shared/reader'?'\0study':null,
    load:id=>id==='\0style'?'export default {}':id==='\0study'?'export const studyQuestion=id=>({id,q:"Prompt",a:"Answer"})':null}]
})
const {module:{default:CardStack,CardDeck}}=await runnerImport(fileURLToPath(new URL('../CardStack.jsx',import.meta.url)))

test('the stationary deck retains the measured height and the next face starts faded',()=>{
  const cards=[{id:'a'},{id:'b'}]
  const stack=createElement(CardStack,{cards,card:cards[0],index:0,direction:1},
    (card,{props})=>createElement('div',{'data-previewing':props['data-previewing']},card.id))
  for(const height of [487,592]){
    const html=renderToStaticMarkup(createElement(CardDeck,{className:'study-deck',height},stack))
    assert.ok(html.includes('class="card-deck study-deck" style="height:'+height+'px"'))
    assert.match(html,/<div>a<\/div><div data-previewing="true">b<\/div>/)
  }
})

test('the current face stays above its successor and reduced motion keeps only one face',()=>{
  const cards=[{id:'a'},{id:'b'},{id:'c'}]
  for(const direction of [1,-1])for(const reduced of [false,true]){
    const layers=[]
    renderToStaticMarkup(createElement(CardStack,{cards,card:cards[1],index:1,direction,reduced},
      (card,{active,props})=>{layers.push([card.id,active,props.inert,props.style?.zIndex]);return null}))
    assert.deepEqual(layers,reduced ? [['b',true,false,undefined]] :
      [['b',true,false,-1],['c',false,true,-2]])
  }
})

for(const lang of ['ru','ar'])test('question, answer and actions share a single scrollable page · '+lang,()=>{
  const question={id:'a',q:'Question',a:'Long answer '.repeat(200)}
  const props={screen:{ref:{current:null}},state:{lang,bank:'test'},row:{name:'Topic',cards:[question],color:0},
    active:true,front:true,question}
  const markup=renderToStaticMarkup(createElement(StudyCard,props))
  assert.equal(markup.match(/class="pages study-round"/g)?.length,1)
  assert.match(markup,/class="question-band".*Question.*class="card-answer".*Long answer/)
  assert.doesNotMatch(markup,/answer-page|data-revealed|study-leaf|topic-back|study-heading/)
  assert.equal(markup.match(/Long answer/g)?.length,200)
  assert.doesNotMatch(markup,/flip-side|study-steps|topic-step|Показать ответ|إظهار الإجابة/)
  assert.equal(markup.match(/class="card-actions"/g)?.length,1)
  const buttons=[...markup.matchAll(/<button[^>]* class="(action[^"]*)">([^<]+)<\/button>/g)]
  assert.deepEqual(buttons.map(b=>b.slice(1)),[['action',lang==='ru'?'Запомнил':'أعرفها']])
})

test('animated answers show their labels without playback or visibility controls',()=>{
  const figure={title:'Flow',description:'Route',viewBox:[200,120],
    labels:[{x:20,y:20,text:'Label',size:12}],paths:[{role:'accent',d:'M0 0L10 10'}]}
  for(const [bank,id] of [['anatomy-year2-2026','5.3'],['medicine-biochemistry-2025-sem4','14'],['histology-year2-2026','1.12'],['anatomy-year2-2026','2.3']]){
    const question={id:bank+'/'+id,q:'Question',a:':::figure '+JSON.stringify(figure)+'\nAnswer'}
    const html=renderToStaticMarkup(createElement(StudyCard,{state:{lang:'en',bank},row:{name:'Topic',color:0},
      screen:{ref:{current:null}},front:true,active:true,question}))
    assert.match(html,/>Label<\/text>/)
    assert.equal(html.includes('diagram-tools'),id==='2.3')
    assert.doesNotMatch(html,/type="range"|aria-label="(Pause|Play)"/)
  }
})

test('Exam keeps answers off the timed ticket and uses the Study band during review',async t=>{
  const {module:{default:Exam}}=await runnerImport(fileURLToPath(new URL('./Exam.jsx',import.meta.url)),{
    root:fileURLToPath(new URL('../../',import.meta.url)),
    plugins:[{name:'ticket-sample',enforce:'pre',
      resolveId:id=>id.endsWith('.css')?'\0style':id==='../../shared/reader'?'\0bank':null,
      load:id=>id==='\0style'?'export default {}':id==='\0bank'?
        'export const practiceTicket=ids=>ids.map(id=>({id,q:"Prompt",a:"Explanation"}))':null}]
  })
  const original=globalThis.history
  t.after(()=>{globalThis.history=original})
  const state={bank:'sample',lang:'en'}
  const ticket={number:1,queue:[0],ids:['sample/1'],until:Date.now()+60000,review:false}
  globalThis.history={state:{studentPage:{...state,ticket}}}
  const render=()=>renderToStaticMarkup(createElement(Exam,{state,active:true}))
  const timed=render()
  assert.match(timed,/Prompt/)
  assert.doesNotMatch(timed,/Explanation|question-band/)
  ticket.review=true
  assert.match(render(),/question-band.*ticket-heading.*Prompt.*card-answer.*Explanation/)
})

test('Study uses the Expert section title and back control without a daily counter',async()=>{
  const [row]=topicRows([{id:'anatomy-year2-2026/2.23',q:'Prompt'}],'anatomy-year2-2026','en','Anatomy')
  const heading=renderToStaticMarkup(createElement(StudyDeck,{
    state:{bank:'anatomy-year2-2026',lang:'en'},current:{...row.cards[0],row},
    screen:{ref:{current:null}},layer:{current:null},active:true,close:()=>{},motion:{reduced:true},busy:{current:false}}))
  assert.match(heading,/<header class="review-bar".*review-back-icon.*review-card-title.*Locomotor system.*button class="review-back".*card-answer.*Got it/)
  assert.doesNotMatch(heading,/Today|review-count/)
})
