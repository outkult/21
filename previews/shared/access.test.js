import test from 'node:test'
import assert from 'node:assert/strict'
import {fileURLToPath} from 'node:url'
import {runnerImport} from 'vite'
import {createElement} from 'react'
import {renderToStaticMarkup} from 'react-dom/server'

// The reader store registers connectivity and visibility listeners on import.
globalThis.window=new EventTarget()
globalThis.document=new EventTarget()
const {module:{default:Access,AccessMessage}}=await runnerImport(
  fileURLToPath(new URL('../react/Access.jsx',import.meta.url)),
  {root:fileURLToPath(new URL('../',import.meta.url))})
const noop=()=>{}
test('only reviewer sessions offer Expert, including before a group or chat exists',async()=>{
  const {module:{default:Schedule}}=await runnerImport(
    fileURLToPath(new URL('../react/student/Schedule.jsx',import.meta.url)),
    {root:fileURLToPath(new URL('../',import.meta.url)),
      plugins:[{name:'markup-only',enforce:'pre',resolveId:id=>id.endsWith('.css')?'\0style':null,
        load:id=>id==='\0style'?'export default {}':null}]})
  globalThis.history={state:null}
  const state={bank:'course',banks:[{id:'course',title:'Анатомия'}],lang:'ru',history:[],
    availableLanguages:['ru'],canChangeLanguage:true,t:['','','','','Расписание']}
  const screen=onExpert=>renderToStaticMarkup(createElement(Schedule,{state,active:true,onExpert}))
  assert.doesNotMatch(screen(),/Эксперт в этой вкладке/)
  const review=screen(noop)
  assert.match(review,/Эксперт в этой вкладке/)
  assert.doesNotMatch(review,/Сбросить историю чата/)
})
function render(Component,props){
  const html=renderToStaticMarkup(createElement(Component,props))
  assert.match(html,/class="reader-screen access"/)
  assert.match(html,/class="reader-card"/)
  assert.doesNotMatch(html,/undefined|<progress/)
  return html
}

for(const lang of ['ru','en','fr','ar','fa']){
  test('reader access and recovery states · '+lang,()=>{
    const view=(screen,props={})=>render(Access,{state:{screen,lang},retry:noop,...props})
    for(const screen of ['loading','renewing']){
      const busy=view(screen)
      assert.match(busy,/role="status"/)
      assert.doesNotMatch(busy,/<button/)
    }
    const student=view('reconnect')
    assert.match(student,/class="card-actions"/)
    assert.match(student,/class="action"/)
    assert.equal(student.match(/<button/g).length,1)
    assert.ok(student.includes('dir="'+(['ar','fa'].includes(lang)?'rtl':'ltr')+'"'))
    const operator=view('reconnect',{back:noop})
    assert.match(operator,/class="action secondary"/)
    assert.equal(operator.match(/<button/g).length,2)
    const expert=render(AccessMessage,{lang,retry:noop,message:'network',label:'retry'})
    assert.match(expert,/class="action"[^>]*>retry/)
    assert.doesNotMatch(student+expert,/<svg/)
    const locked=render(AccessMessage,{lang,message:'locked'})
    assert.match(locked,/>locked</)
    assert.doesNotMatch(locked,/<button/)
  })
}
test('key errors and setup use shared fields and actions',()=>{
  const html=render(Access,{state:{screen:'license',key:'',error:'invalid or used key'}})
  assert.match(html,/aria-invalid="true"/)
  assert.match(html,/reader-field/)
  assert.match(html,/role="status">invalid or used key/)
  const setup=render(Access,{state:{screen:'setup',busy:true,error:'failed'}})
  assert.equal(setup.match(/class="reader-field"/g).length,2)
  assert.match(setup,/role="alert">failed/)
  assert.match(setup,/<button type="submit" class="action" disabled/)
})
