import {test} from 'node:test'
import assert from 'node:assert/strict'
import {fileURLToPath} from 'node:url'
import {runnerImport} from 'vite'
import {createElement} from 'react'
import {renderToStaticMarkup} from 'react-dom/server'

// Render the reader itself. Node has no stylesheet loader or browser listeners.
globalThis.window=new EventTarget()
window.innerWidth=390
globalThis.document=new EventTarget()
const {module:{default:StudyCard}}=await runnerImport(fileURLToPath(new URL('./StudyCard.jsx',import.meta.url)),{
  root:fileURLToPath(new URL('../../',import.meta.url)),
  plugins:[{name:'markup-only',enforce:'pre',resolveId:id=>id.endsWith('.css')?'\0style':null,
    load:id=>id==='\0style'?'export default {}':null}]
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
  const labels=lang==='ru'?['Повторить','Знаю']:['أراجعها','أعرفها']
  assert.deepEqual(buttons.map(b=>b.slice(1)),[['action secondary',labels[0]],['action',labels[1]]])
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

test('the overview and deck have one shared heading with the same daily count',async()=>{
  const {module:{StudyHeading}}=await runnerImport(fileURLToPath(new URL('./TopicMap.jsx',import.meta.url)))
  const render=close=>renderToStaticMarkup(createElement(StudyHeading,{title:'Upper limb',lang:'en',today:'Today',count:3,close}))
  for(const heading of [render(),render(()=>{})]){
    assert.match(heading,/class="study-heading"><h1>.*Upper limb.*<\/h1><span>Today · 3<\/span>/)
  }
  assert.doesNotMatch(render(),/button/)
  assert.match(render(()=>{}),/button class="topic-back"/)
})
