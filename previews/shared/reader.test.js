import assert from 'node:assert/strict'
import {test} from 'node:test'

test('student lease permits offline answers until four hours and rechecks on reconnect', async t => {
  t.mock.timers.enable({apis:['Date','setTimeout'],now:100000})
  const events = new EventTarget()
  globalThis.window = events
  globalThis.document = Object.assign(new EventTarget(),{documentElement:{}})
  globalThis.location = {hash:'',search:''}
  globalThis.history = {replaceState(){}}
  Object.defineProperty(globalThis,'navigator',{configurable:true,value:{onLine:false}})
  let cached
  t.mock.module('./offline.js',{exports:{offlineStore:async()=>({
    write:async value=>{cached=value},read:async()=>cached,clear:async()=>{cached=null},
  })}})
  let denied=false, reachable=true, storageAvailable=false, calls=0, requestedKey
  const session = {
    downloadCalendar:async()=>{},studentCacheSecret:async()=>new Uint8Array(32),redeem:async()=>{},
    restoreDevice:async key=>{
      requestedKey=key
      if(!storageAvailable)throw Error('Storage unavailable')
      return true
    },
    translations:{en:['Ask','Type','Year','Semester','Schedule','No matching question']},
    api:async (path,request)=>{
      assert.equal(path,'/state')
      calls++
      if (!reachable) throw TypeError()
      if (denied) throw Object.assign(Error(),{denied:true})
      if (request.edition === 'one') return {edition:'one',validUntil:Date.now()/1000+14400}
      return {edition:'one',year:1,semester:1,lang:'en',history:[],validUntil:Date.now()/1000+14400,
        entries:[{q:'One question',terms:['One question'],a:'One answer'}]}
    },
  }
  const reader=await import('./reader.js')
  await reader.start(false,session)
  assert.equal(reader.snapshot().screen,'reconnect')
  assert.equal(calls,0)
  storageAvailable=true
  await reader.reconnect()
  await reader.reconnect()
  assert.equal(reader.snapshot().screen,'reader')
  reachable=false
  t.mock.timers.tick(3600000)
  await reader.start(false,session)
  assert.equal(calls,2)
  reader.search('ques')
  assert.deepEqual(reader.snapshot().choices,['One question'])
  const random=t.mock.method(Math,'random',()=>0.5)
  let prepared
  const matched=reader.ask('One question',undefined,result=>{prepared=result.answer})
  assert.equal(prepared,'One answer')
  const pending=reader.snapshot().history[0]
  assert.equal(pending.pending,true)
  assert.equal(reader.snapshot().query,'')
  t.mock.timers.tick(1774)
  await Promise.resolve()
  assert.equal(reader.snapshot().history[0].pending,true)
  t.mock.timers.tick(1)
  random.mock.restore()
  await matched
  assert.equal(reader.snapshot().history[0].a,'One answer')
  assert.equal(reader.snapshot().history[0].id,pending.id)
  const missed=reader.ask('unrelated')
  assert.equal(reader.snapshot().history[1].pending,true)
  t.mock.timers.tick(8000)
  await missed
  assert.equal(reader.snapshot().history[1].a,"i couldn't find that one in the course.")
  assert.equal(reader.snapshot().history[1].title,null)
  assert.equal(reader.snapshot().error,'')
  assert.deepEqual(cached.history[1],['unrelated',"i couldn't find that one in the course.",null,[]])
  const secondMiss=reader.ask('something else')
  reader.search('next draft')
  assert.equal(reader.snapshot().query,'next draft')
  t.mock.timers.tick(8000)
  await secondMiss
  assert.equal(reader.snapshot().query,'next draft')
  assert.notEqual(reader.snapshot().history[2].a,reader.snapshot().history[1].a)
  t.mock.timers.tick(10800001)
  await reader.reconnect()
  assert.equal(reader.snapshot().screen,'reconnect')
  assert.deepEqual(reader.snapshot().history,[])
  assert.equal(reader.studyRound(),null)
  assert.deepEqual(reader.studyIndex(),[])
  assert.deepEqual(reader.practiceTicket(),[])
  reachable=true
  events.dispatchEvent(new Event('online'))
  await reader.reconnect()
  assert.equal(reader.snapshot().screen,'reader')
  denied=true
  events.dispatchEvent(new Event('online'))
  await reader.reconnect()
  assert.equal(reader.snapshot().screen,'license')
  assert.equal(reader.studyRound(),null)
  assert.deepEqual(reader.studyIndex(),[])
  assert.deepEqual(reader.practiceTicket(),[])
  assert.equal(calls,5)
  denied=false
  const activationKey='a'.repeat(32)
  location.hash='#key='+activationKey
  await reader.start(true,session)
  assert.equal(requestedKey,activationKey)
  assert.equal(reader.snapshot().screen,'reader')
})

test('matching preserves source order, exact answers and separate bank editions', async () => {
  const {matchQuestions} = await import('./matching.js')
  const rows = Array.from({length:7}, (_,id) => ({id,q:'Café '+id,a:'Answer '+id}))
  assert.deepEqual(matchQuestions(rows,'cafe').choices,rows.slice(0,5).map(row=>row.q))
  assert.equal(matchQuestions(rows,'cafe').cardId,undefined)
  assert.equal(matchQuestions(rows,'CAFÉ 6').cardId,6)
  const other = [{id:0,q:'Сердце',terms:['Сердце','قَلْب','heart'],a:'Other'}]
  assert.equal(matchQuestions(other,'قلب').answer,'Other')
  assert.equal(matchQuestions(other,'hea').answer,'Other')
  assert.deepEqual(matchQuestions(other,'cafe').choices,[])
  assert.deepEqual(matchQuestions(rows,'!!!'),{choices:[]})
})

test('renewal reconciles visible and saved answers while a question is pending', async t => {
  t.mock.timers.enable({apis:['Date','setTimeout'],now:100000})
  globalThis.window=new EventTarget()
  globalThis.document=Object.assign(new EventTarget(),{documentElement:{}})
  globalThis.location={hash:'',search:''}
  globalThis.history={replaceState(){}}
  Object.defineProperty(globalThis,'navigator',{configurable:true,value:{onLine:false}})
  const turns=[
    {q:'first',title:'First',cardId:'1'},
    {q:'removed',title:'Second',cardId:'2'},
    {q:'suggest',title:null,choices:['Second','Third']},
  ]
  const cache={read:async()=>null,write:async()=>{},chatHistory:async()=>turns,
    appendChat:async(scope,turn)=>turns.push(turn)}
  t.mock.module('./offline.js',{exports:{offlineStore:async()=>cache}})
  const card=(id,q,a)=>({id,q,a,terms:[q]})
  let entries=[card('1','First','old'),card('2','Second','gone'),card('3','Third','old pending')]
  let edition='A'
  const session={
    restoreDevice:async()=>true,studentCacheSecret:async()=>new Uint8Array(32),
    translations:{en:['Ask','Type','Year','Semester','Schedule','No match']},
    api:async(_,request)=>request.edition===edition ? {edition,validUntil:500} :
      {year:1,semester:1,lang:'en',history:[],bank:'biology',validUntil:500,edition,entries},
  }
  const reader=await import('./reader.js?renew')
  await reader.start(false,session)
  const before=reader.snapshot().history
  assert.equal(before[0].a,'old')
  await reader.reconnect()
  assert.equal(reader.snapshot().history,before)
  const waiting=reader.ask('Third')
  const pending=reader.snapshot().history.at(-1)
  edition='B'
  entries=[card('1','Renamed','new'),card('3','Third','new pending')]
  await reader.reconnect()
  const current=reader.snapshot().history
  assert.equal(current[0].id,before[0].id)
  assert.equal(current[0].title,'Renamed')
  assert.equal(current[0].a,'new')
  assert.deepEqual(current[1].choices,['Third'])
  assert.equal(current.length,3)
  assert.equal(current[2],pending)
  t.mock.timers.tick(8000)
  await waiting
  assert.equal(reader.snapshot().history.at(-1).a,'new pending')
  assert.equal(turns.at(-1).cardId,'3')
  const fresh=await import('./reader.js?restore')
  await fresh.start(false,session)
  const visible=r=>r.snapshot().history.map(({title,a,choices})=>({title,a,choices}))
  assert.deepEqual(visible(fresh),visible(reader))
  edition='C'
  entries=[card('4','Renamed','different identity')]
  await reader.reconnect()
  assert.deepEqual(reader.snapshot().history.map(turn=>turn.a),['No match'])
})

test('illustrated Study turns share the chat lease, resolve on reload and stay out of the bank', async t=>{
  t.mock.timers.enable({apis:['Date','setTimeout'],now:100000})
  globalThis.window=new EventTarget()
  globalThis.document=Object.assign(new EventTarget(),{documentElement:{}})
  globalThis.location={hash:'',search:''}
  globalThis.history={replaceState(){}}
  Object.defineProperty(globalThis,'navigator',{configurable:true,value:{onLine:false}})
  const turns=[]
  const cache={read:async()=>null,write:async()=>{},chatHistory:async()=>turns,
    appendChat:async(scope,turn)=>turns.push(turn)}
  t.mock.module('./offline.js',{exports:{offlineStore:async()=>cache}})
  const bank=[{id:'2.4',q:'Кости и суставы',a:'ответ'},{id:'1.2',q:'Дыхание человека',a:'Дыхание'}]
  const session={
    restoreDevice:async()=>true,studentCacheSecret:async()=>new Uint8Array(32),
    translations:{ru:['','','Курс','Семестр','','Пусто']},
    api:async()=>({year:2,semester:3,lang:'ru',history:[],bank:'anatomy',validUntil:500,entries:bank}),
  }
  const {lessonEntries}=await import('../react/student/lessons.js')
  const reader=await import('./reader.js?illustrations')
  await reader.start(false,session,lessonEntries)
  assert.deepEqual(reader.snapshot().history,[])
  assert.ok(bank.includes(reader.studyRound().question))
  assert.deepEqual(reader.studyIndex(),bank.map(({id,q})=>({id,q,illustrated:false})))
  assert.deepEqual(reader.practiceTicket(['1.2','2.4']),[bank[1],bank[0]])
  assert.deepEqual(new Set(reader.practiceTicket()),new Set(bank))
  assert.deepEqual(new Set(reader.practiceTicket(['illustration/arm'])),new Set(bank))
  async function send(value,target){
    const task=reader.ask(value,target)
    t.mock.timers.tick(8000)
    await task
    return reader.snapshot().history.at(-1)
  }
  assert.equal((await send('как мы дышим')).cardId,'illustration/breathing')
  assert.equal((await send('кости')).cardId,'illustration/arm')
  assert.equal((await send('Кости и суставы')).cardId,'2.4')
  assert.equal((await send('Проверь меня')).cardId,'illustration/recall')
  assert.equal((await send('мой ответ','illustration/diaphragm')).cardId,'illustration/diaphragm')
  await reader.start(false,session,lessonEntries)
  assert.equal(reader.snapshot().history.at(-1).q,'мой ответ')
  assert.match(reader.snapshot().history.at(-1).a,/Диафрагма/)
  assert.equal(bank.length,2)
})

test('a standard reviewer studies only the authorized exam without review metadata or operator calls',async t=>{
  globalThis.window=new EventTarget()
  globalThis.document=Object.assign(new EventTarget(),{documentElement:{}})
  globalThis.location={hash:'',search:''}
  const reader=await import('./reader.js?reviewer-study')
  const {studentSession}=await import('../react/expert/session.js')
  const exam={exam:'course',title:{ru:'Тест',en:'Test',ar:'اختبار'},lang:'ru',expiresAt:Date.now()/1000+60,
    cards:[{id:'1.2',q:{ru:'Вопрос',en:'Question',ar:'سؤال'},a:{ru:'Ответ',en:'Answer'},terms:{en:[['Answer','Ответ']]},review:{verdict:'ok',comment:'note'}}]}
  const current={verified:true,canChat:false,exam}
  const adapter=studentSession({snapshot:()=>current},{ru:[],en:[]},'ru',()=>{},{bank:'other',lang:'ar'})
  t.after(()=>reader.leaveChat(adapter))
  assert.equal(adapter.chatSecret,undefined)
  await reader.start(false,adapter)
  assert.equal(reader.snapshot().screen,'reader')
  assert.equal(reader.snapshot().bank,'course')
  assert.deepEqual(reader.snapshot().availableLanguages,['ru','en'])
  assert.equal(reader.studyQuestion('course/1.2').a,'Ответ')
  assert.equal(reader.studyQuestion('course/1.2').review,undefined)
  await reader.changeLanguage('en')
  assert.deepEqual(reader.studyQuestion('course/1.2').glossary.en,[['Answer','Ответ']])
  assert.equal(reader.practiceTicket()[0].a,'Answer')
  await assert.rejects(adapter.api('/state',{bank:'other'}))
  current.locked=true
  await assert.rejects(adapter.api('/state',{bank:'course'}))
})

test('W chat changes language and bank without changing licensed device storage',async t=>{
  globalThis.window=new EventTarget()
  globalThis.document=Object.assign(new EventTarget(),{documentElement:{}})
  globalThis.location={hash:'',search:''}
  const reader=await import('./reader.js?operator')
  let current='en'
  const adapter={returnToExpert(){},restoreDevice:async()=>true,initialBank:'first',
    translations:{en:[],ar:[],fa:[]},
    async api(path,{bank,lang}){
      current=lang??current
      return {bank,availableLanguages:['ru','en','fr','ar','fa'],banks:[{id:'first'},{id:'second'}],lang:current,year:2,semester:3,
        entries:[{id:bank+'/1',q:'question',a:current}],validUntil:Date.now()/1000+60}
    }}
  t.after(()=>reader.leaveChat(adapter))
  await reader.start(false,adapter)
  const drawn=reader.studyRound().question
  reader.search('draft')
  await reader.changeLanguage('ar')
  assert.equal(reader.studyQuestion(drawn.id).a,'ar')
  assert.equal(reader.snapshot().query,'')
  assert.equal(document.documentElement.dir,'rtl')
  await reader.chooseBank('second')
  assert.equal(reader.studyQuestion(drawn.id),undefined)
  assert.equal(reader.practiceTicket()[0].id,'second/1')
  assert.equal(reader.practiceTicket()[0].a,'ar')
  await reader.changeLanguage('fa')
  assert.equal(reader.practiceTicket()[0].a,'fa')
  assert.equal(document.documentElement.dir,'rtl')
  reader.leaveChat(adapter)
  assert.equal(reader.studyRound(),null)
  assert.deepEqual(reader.studyIndex(),[])
  assert.deepEqual(reader.practiceTicket(),[])
})

test('online reopen verifies the edition before showing history and offline fallback respects denial',async t=>{
  t.mock.timers.enable({apis:['Date','setTimeout'],now:100000})
  globalThis.window=new EventTarget()
  globalThis.document=Object.assign(new EventTarget(),{documentElement:{}})
  globalThis.location={hash:'',search:''}
  Object.defineProperty(globalThis,'navigator',{configurable:true,value:{onLine:true}})
  const bundle=(edition)=>({edition,year:2,semester:3,lang:'en',bank:'course',validUntil:500,
    history:[],entries:[{id:'course/1',q:'First',a:edition}]})
  const cache={read:async()=>bundle('old'),write:async()=>{},clear:async()=>{},
    chatHistory:async()=>[{q:'first',title:'First',cardId:'course/1'}]}
  t.mock.module('./offline.js',{exports:{offlineStore:async()=>cache}})
  for(const kind of ['fresh','unreachable','denied']){
    const reader=await import('./reader.js?first-'+kind)
    const shown=[]
    reader.subscribe(()=>{if(reader.snapshot().screen==='reader')shown.push(reader.snapshot().history[0]?.a)})
    const adapter={restoreDevice:async()=>true,studentCacheSecret:async()=>new Uint8Array(32),
      defaultBank:'course',translations:{en:[]},async api(){
        if(kind!=='fresh')throw Object.assign(Error(),{denied:kind==='denied'})
        return bundle('fresh')
      }}
    await reader.start(false,adapter)
    assert.deepEqual(shown,kind==='denied'?[]:[kind==='fresh'?'fresh':'old'])
    assert.equal(reader.snapshot().screen,kind==='denied'?'license':'reader')
  }
})

test('testing languages are independent of expert access and survive bank switches',async t=>{
  globalThis.window=new EventTarget()
  globalThis.document=Object.assign(new EventTarget(),{documentElement:{}})
  globalThis.location={hash:'',search:''}
  const reader=await import('./reader.js?tester')
  let allowed=true
  const calls=[]
  const adapter={restoreDevice:async()=>true,defaultBank:'first',translations:{en:[],ar:[],fa:[]},
    async api(path,{bank,lang}){
      calls.push([bank,lang])
      return {canChangeLanguage:allowed,availableLanguages:['en','ar','fa'],bank,banks:[{id:'first'},{id:'second'}],
        lang:allowed && lang || 'en',year:2,semester:3,entries:[],validUntil:Date.now()/1000+60}
    }}
  t.after(()=>reader.leaveChat(adapter))
  await reader.start(false,adapter)
  await reader.changeLanguage('ar')
  assert.equal(reader.snapshot().lang,'ar')
  await reader.chooseBank('second')
  assert.deepEqual(calls.at(-1),['second','ar'])
  await reader.changeLanguage('fa')
  assert.equal(reader.snapshot().lang,'fa')
  assert.equal(document.documentElement.dir,'rtl')
  allowed=false
  await reader.reconnect()
  assert.equal(reader.snapshot().lang,'en')
  const count=calls.length
  await reader.changeLanguage('ar')
  assert.equal(calls.length,count)
})

test('reply waits cover the four millisecond ranges and favor the early end',async()=>{
  const {replyDelay}=await import('./reader.js')
  for(const [result,interactive,min,max] of [
    [{choices:['Which?']},false,600,1800],
    [{answer:'Short'},false,1200,3500],
    [{answer:'x'.repeat(281)},false,2500,6000],
    [{answer:':::figure {}'},false,2500,6000],
    [{answer:'Model'},true,3000,8000],
  ]){
    const sample=n=>replyDelay(result,interactive,()=>n)
    assert.equal(sample(0),min)
    assert.equal(sample(1-Number.EPSILON),max)
    assert.equal(sample(.5),min+Math.floor((max-min+1)/4))
    assert.ok(Number.isInteger(sample(.357)))
  }
})

test('W reload resolves a sent turn from the device without borrowing a student lease',async t=>{
  t.mock.timers.enable({apis:['Date','setTimeout'],now:100000})
  globalThis.window=new EventTarget()
  globalThis.document=Object.assign(new EventTarget(),{documentElement:{}})
  globalThis.location={hash:'',search:''}
  const turns=new Map()
  t.mock.module('./offline.js',{exports:{offlineStore:async secret=>({
    chatHistory:async scope=>turns.get(secret+scope)??[],
    appendChat:async(scope,turn)=>turns.set(secret+scope,[turn])
  })}})
  let answer='old',identity='w',calls=0
  const adapter={returnToExpert(){},restoreDevice:async()=>true,initialBank:'first',
    chatSecret:async()=>identity,translations:{en:[]},
    async api(path,{bank}){
      calls++
      return {bank,banks:[{id:'first'},{id:'second'}],lang:'en',year:2,semester:3,validUntil:500,history:[],
        entries:[{id:'one',q:'First question',a:answer,terms:['First question']}]}
    }}
  const reader=await import('./reader.js?journal')
  await reader.start(false,adapter)
  const pending=reader.ask('First question')
  assert.equal(reader.snapshot().history[0].pending,true)
  assert.equal(turns.size,1)
  reader.leaveChat(adapter)
  answer='current'
  const reopened=await import('./reader.js?reopened')
  await reopened.start(false,adapter)
  assert.equal(calls,2)
  assert.equal(reopened.snapshot().history[0].a,'current')
  await reopened.chooseBank('second')
  assert.equal(reopened.snapshot().history.length,0)
  await reopened.chooseBank('first')
  assert.equal(reopened.snapshot().history.length,1)
  reopened.leaveChat(adapter)
  identity='another'
  await reopened.start(false,adapter)
  assert.equal(reopened.snapshot().history.length,0)
  reopened.leaveChat(adapter)
  t.mock.timers.tick(8000)
  await pending
})

test('reset starts a fresh scoped conversation without changing other banks, languages or exam data',async t=>{
  t.mock.timers.enable({apis:['Date','setTimeout'],now:100000})
  globalThis.window=new EventTarget()
  globalThis.document=Object.assign(new EventTarget(),{documentElement:{}})
  globalThis.location={hash:'',search:''}
  const turns=new Map()
  let failed=true
  t.mock.module('./offline.js',{exports:{offlineStore:async()=>({
    chatHistory:async scope=>turns.get(scope)??[],
    appendChat:async(scope,turn)=>{
      if(failed)throw Error('storage unavailable')
      turns.set(scope,[...turns.get(scope)??[],turn])
    }
  })}})
  const adapter={returnToExpert(){},restoreDevice:async()=>true,initialBank:'first',chatSecret:async()=>1,
    translations:{en:[],fr:[]},async api(path,{bank,lang='en'}){
      return {bank,lang,year:2,semester:3,validUntil:500,history:[['prior','answer']],
        banks:[{id:'first'},{id:'second'}],entries:[{id:'one',q:'First question',a:'Current',terms:['First question']}]}
    }}
  const reader=await import('./reader.js?reset')
  t.after(()=>reader.leaveChat(adapter))
  await reader.start(false,adapter)
  assert.equal(await reader.resetChat(),false)
  assert.equal(reader.snapshot().history.length,1)
  failed=false
  assert.equal(await reader.resetChat(),true)
  assert.deepEqual(reader.snapshot().history,[])
  assert.equal(reader.practiceTicket()[0].id,'one')
  await reader.changeLanguage('fr')
  assert.equal(reader.snapshot().history.length,1)
  await reader.changeLanguage('en')
  assert.deepEqual(reader.snapshot().history,[])
  await reader.chooseBank('second')
  assert.equal(reader.snapshot().history.length,1)
  await reader.chooseBank('first')
  const asked=reader.ask('First question')
  t.mock.timers.tick(8000)
  await asked
  reader.leaveChat(adapter)
  await reader.start(false,adapter)
  assert.deepEqual(reader.snapshot().history.map(row=>row.a),['Current'])
})

test('both testing grants switch immediately during renewal and keep each journal scoped',async t=>{
  globalThis.window=new EventTarget()
  globalThis.document=Object.assign(new EventTarget(),{documentElement:{}})
  globalThis.location={hash:'',search:''}
  Object.defineProperty(globalThis,'navigator',{configurable:true,value:{onLine:true}})
  let reads=0
  t.mock.module('./offline.js',{exports:{offlineStore:async()=>({
    chatHistory:async scope=>{reads++;return [{q:scope,cardId:'a/1',title:'old'}]},
    appendChat:async()=>{}
  })}})
  for(const operator of [true,false]){
    let calls=0,release
    const reader=await import('./reader.js?local-'+operator)
    const adapter={initialBank:'a',restoreDevice:async()=>true,chatSecret:async()=>1,
      ...(operator ? {returnToExpert(){}} : {}),translations:{en:[],ar:[],fa:[]},
      async api(path,{multilingual,lang='en'}){
        assert.ok(multilingual)
        if(++calls===2)await new Promise(resolve=>{release=resolve})
        return {lang,canChangeLanguage:!operator,availableLanguages:['en','ar','fa'],
          bank:'a',year:2,semester:3,validUntil:Date.now()/1000+60,
          banks:[{id:'a',title:'Title',titles:{en:'Title',ar:'عربي',fa:'فارسی'}}],
          entries:[{id:'a/1',q:'First',a:'One',locales:{en:['First','One'],ar:['س','ج'],fa:['پرسش','پاسخ']}}]}
      }}
    t.after(()=>reader.leaveChat(adapter))
    await reader.start(false,adapter)
    const initial=reads
    const pending=reader.reconnect()
    for(let i=0;i<10;i++){
      reader.changeLanguage('ar')
      assert.equal(reader.snapshot().banks[0].title,'عربي')
      reader.changeLanguage('fa')
      assert.equal(reader.snapshot().history[0].q,'fa-2-3-a')
      assert.equal(reader.practiceTicket()[0].a,'پاسخ')
    }
    assert.equal(calls,2)
    assert.equal(reads,initial)
    release()
    await pending
    assert.equal(reader.snapshot().lang,'fa')
    assert.equal(reader.snapshot().history[0].a,'پاسخ')
    await reader.resetChat()
    await reader.changeLanguage('en')
    assert.equal(reader.snapshot().history[0].a,'One')
    await reader.changeLanguage('fa')
    assert.deepEqual(reader.snapshot().history,[])
    reader.leaveChat(adapter)
  }
})
