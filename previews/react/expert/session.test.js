import assert from 'node:assert/strict'
import {test} from 'node:test'
import {reviewSession} from './session.js'

function pilot(t) {
  let clock=1000, allowed=true
  const ids=['1.1','1.2']
  const reviews=new Map(ids.map(id=>[id,{version:0,verdict:null,comment:''}]))
  const row=id=>({id,section:1,order:ids.indexOf(id)+1,q:{ru:'Вопрос '+id,en:'Question '+id},review:{...reviews.get(id)}})
  const reply=(status,data)=>({ok:status===200,status,json:async()=>data})
  async function post(path,options) {
    assert.equal(options.headers.Authorization,'Bearer synthetic')
    const d=JSON.parse(options.body)
    if (!allowed || clock>=50000) return reply(403,{})
    if (path==='/expert/state') {
      const revision=[...reviews.values()].reduce((sum,r)=>sum+r.version,0)
      const sync={edition:'pilot',revision,expiresAt:50}
      if(d.edition!=='pilot') return reply(200,{...sync,title:{ru:'Тест',en:'Test'},cards:ids.map(row)})
      if(d.revision!==revision) sync.reviews=Object.fromEntries(reviews)
      return reply(200,sync)
    }
    if (path==='/expert/card') return reply(200,{...row(d.id),a:{ru:'Ответ',en:'Answer'}})
    assert.equal(path,'/expert/review')
    const prior=reviews.get(d.id)
    if (prior.version!==d.version) return reply(409,{review:prior})
    const review={version:prior.version+1,verdict:d.verdict,comment:d.comment}
    reviews.set(d.id,review)
    return reply(200,{review})
  }
  const device=()=>{const s=reviewSession('synthetic',post,()=>clock);t.after(s.dispose);return s}
  return {device,revoke:()=>allowed=false,expire:()=>clock=50000}
}

test('flag stays, comment survives reopening on another device, approval advances',async t=>{
  const {device}=pilot(t), first=device(),second=device()
  await first.refresh(); await first.open('1.1')
  await first.save('fix');assert.equal(first.snapshot().card.id,'1.1')
  first.edit('Please уточнить');await first.open(null)
  await second.refresh();await second.open('1.1')
  assert.equal(second.snapshot().comment,'Please уточнить')
  await second.save('ok',true);assert.equal(second.snapshot().card.id,'1.2')
  await second.save('ok',true);assert.equal(second.snapshot().card,null)
  await first.refresh();assert(first.snapshot().exam.cards.every(r=>r.review.verdict==='ok'))
})
test('stale approval preserves the local comment and never advances',async t=>{
  const {device}=pilot(t), first=device(),second=device()
  for(const s of [first,second]) {await s.refresh();await s.open('1.1')}
  second.edit('локально');first.edit('remote');await first.save('fix')
  await second.save('ok',true)
  assert.equal(second.snapshot().card.id,'1.1')
  assert.equal(second.snapshot().conflict.comment,'remote')
  assert.equal(second.snapshot().comment,'локально')
  await second.keepComment()
  assert.equal(second.snapshot().card.review.verdict,'fix')
  assert.equal(second.snapshot().comment,'локально')
})
for(const reason of ['revoke','expire']) test(reason+' clears an open card and blocks saving',async t=>{
  const p=pilot(t), s=p.device();await s.refresh();await s.open('1.1');s.edit('x')
  p[reason]();await s.refresh();await s.save('ok')
  assert.equal(s.snapshot().locked,true);assert.equal(s.snapshot().exam,null)
  assert.equal(s.snapshot().denied,reason==='revoke')
  assert.equal(s.snapshot().card,null);assert.equal(s.snapshot().comment,'')
})

test('expiry timer independently locks a card without a request',async t=>{
  const now=Date.now(), until=(now+40)/1000
  const post=async path=>({ok:true,status:200,json:async()=>path.endsWith('state')?
    {cards:[{id:'one',review:{version:0,verdict:null,comment:''}}],expiresAt:until}:
    {id:'one',q:{ru:'А',en:'A'},a:{ru:'Б',en:'B'},review:{version:0,verdict:null,comment:''}}})
  const s=reviewSession('synthetic',post)
  t.after(s.dispose)
  await s.refresh();await s.open('one')
  assert.equal(s.snapshot().authorized,true)
  await new Promise(resolve=>setTimeout(resolve,75))
  assert.equal(s.snapshot().locked,true)
  assert.equal(s.snapshot().denied,false)
  assert.equal(s.snapshot().card,null)
})

test('overlapping foreground checks share one state request', async t=>{
  let calls=0
  const post=async()=>{ calls++;return {ok:true,status:200,json:async()=>({cards:[],expiresAt:Date.now()/1000+60})} }
  const session=reviewSession('synthetic',post)
  t.after(session.dispose)
  await Promise.all([session.refresh(),session.refresh(),session.refresh()])
  assert.equal(calls,1)
  await session.refresh()
  assert.equal(calls,2)
})

test('opening a card clears only its unread marker and leaves progress unchanged',async t=>{
  const session=pilot(t).device()
  await session.refresh()
  await session.open('1.1')
  await session.open(null)
  await session.refresh()
  const [opened,unopened]=session.snapshot().exam.cards
  assert.equal(opened.opened,true)
  assert.equal(opened.review.verdict,null)
  assert(!unopened.opened)
})

test('rapid navigation skips superseded loads and can reverse before the response',async t=>{
  const cards=Array.from({length:25},(_,i)=>({id:String(i),review:{version:0,comment:'',verdict:null}}))
  const fetched=[]
  let resume
  const post=async(path,options)=>{
    let data
    if(path.endsWith('/state')) data={expiresAt:Date.now()/1000+60,cards}
    else {
      const {id}=JSON.parse(options.body)
      fetched.push(id)
      if(id==='1') await new Promise(resolve=>{resume=resolve})
      data=cards[Number(id)]
    }
    return {ok:true,status:200,json:async()=>data}
  }
  const session=reviewSession('synthetic',post)
  t.after(session.dispose)
  await session.refresh();await session.open('0')
  const seen=[]
  session.subscribe(()=>seen.push(session.snapshot().card?.id))
  const first=session.open('1')
  for(let i=2;i<=20;i++)session.open(String(i))
  session.open('19')
  resume();await first
  assert.equal(session.snapshot().card.id,'19')
  assert.deepEqual(fetched,['0','1','19'])
  assert(!seen.includes('1'))
})

test('revision text leaves the saved verdict intact until the edit is finished',async t=>{
  const session=pilot(t).device()
  await session.refresh();await session.open('1.1')
  session.edit('уточнить')
  assert.equal(session.snapshot().card.review.verdict,null)
  await session.open(null,'fix')
  await session.open('1.1')
  assert.equal(session.snapshot().card.review.verdict,'fix')
  assert.equal(session.snapshot().comment,'уточнить')
})

test('approval advances while its stamp animation is still running',async t=>{
  const session=pilot(t).device()
  await session.refresh();await session.open('1.1')
  let stamped=false,finish
  const animation=new Promise(resolve=>{finish=resolve})
  await session.save('ok',true,()=>{
    stamped=session.snapshot().card.review.verdict==='ok'
    return animation
  })
  assert(stamped)
  assert.equal(session.snapshot().card.id,'1.2')
  finish()
})

test('offline reopen retains all authorized card languages after a localized edition change',async t=>{
  const q={ru:'Р',en:'E',fr:'F',ar:'ع'}
  const review={comment:'',verdict:null,version:0}
  const exam={edition:'base:localized',revision:0,expiresAt:50,title:q,cards:[{id:'one',q,a:q,review}]}
  let cached={...exam,edition:'base',cards:[]}
  const cache={read:async()=>cached,write:async data=>{cached=data}}
  const sync=async(path,options)=>{
    assert.equal(JSON.parse(options.body).edition,'base')
    return {ok:true,status:200,json:async()=>exam}
  }
  const online=reviewSession('synthetic',sync,()=>1000,cache)
  t.after(online.dispose)
  const shown=[]
  online.subscribe(()=>{
    const state=online.snapshot()
    if(state.verified)shown.push(state.exam.edition)
  })
  await online.refresh()
  assert.deepEqual(shown,['base:localized'])
  assert.equal(cached.edition,'base:localized')
  const offline=reviewSession('synthetic',async()=>{throw new TypeError('offline')},()=>1000,cache)
  t.after(offline.dispose)
  await offline.refresh()
  await offline.open('one')
  assert.deepEqual(offline.snapshot().card.a,q)
})

test('queued offline verdict survives a new session and a lost acknowledgement', async t=>{
  const records=new Map(), committed=new Map()
  let cached=null, disconnected=false, loseAck=true, writes=0, clock=1000
  const cache={read:async()=>cached,write:async e=>{cached=e},clear:async()=>{cached=null},
    enqueue:async o=>records.set(o.op,o),queued:async()=>[...records.values()],
    acknowledge:async ids=>ids.forEach(id=>records.delete(id))}
  const blank={verdict:null,comment:'',version:0}
  const post=async(path,opts)=>{
    if(disconnected)throw new TypeError('offline')
    const payload=JSON.parse(opts.body)
    const row={id:'a',q:{en:'Q'},a:{en:'A'},review:blank}
    let body={edition:'v',expiresAt:600,revision:0,cards:[row],batchReviews:true}
    if(path==='/expert/review'){
      const results=payload.changes.map(c=>{
        if(!committed.has(c.op)){writes++;committed.set(c.op,{comment:c.comment,verdict:c.verdict,version:1})}
        return {op:c.op,saved:true,review:committed.get(c.op)}
      })
      if(loseAck){loseAck=false;throw new TypeError('lost response')}
      body={results}
    }
    return {ok:true,status:200,json:async()=>body}
  }
  const client=()=>{const s=reviewSession('test',post,()=>clock,cache);t.after(s.dispose);return s}
  let s=client();await s.refresh();disconnected=true
  await s.open('a');s.edit('retained');await s.save('fix')
  assert.equal(writes,0);s.dispose()
  s=client();await s.refresh();await s.open('a');assert.equal(s.snapshot().comment,'retained')
  disconnected=false;await s.flush();assert.equal(writes,1);assert.equal(records.size,2)
  clock+=400000;await s.flush();assert.equal(writes,1);assert.equal(records.size,0)
})

test('empty revision confirmation and navigation leave the saved verdict intact',async t=>{
  const session=pilot(t).device()
  await session.refresh();await session.open('1.1')
  let stamped=false
  await session.save('fix',false,()=>{stamped=true})
  assert.equal(stamped,false)
  assert.deepEqual(session.snapshot().card.review,{version:0,verdict:null,comment:''})
  session.edit('   ');await session.open('1.2','fix');await session.open('1.1')
  assert.deepEqual(session.snapshot().card.review,{version:0,verdict:null,comment:''})
  await session.save('ok');await session.save('fix')
  assert.equal(session.snapshot().card.review.verdict,'ok')
})

test('clearing a reviewed card retains the comment and stays on the card',async t=>{
  const session=pilot(t).device()
  await session.refresh();await session.open('1.1');session.edit('my note');await session.save('fix')
  await session.clearVerdict();await session.clearVerdict()
  assert.equal(session.snapshot().card.id,'1.1')
  assert.deepEqual(session.snapshot().card.review,{verdict:null,comment:'my note',version:2})
})

test('all 187 bundled cards and the list remain usable while open tracking is stalled',async t=>{
  const cards=Array.from({length:187},(_,i)=>({id:String(i),q:{en:'Q '+i},
    a:{en:'A '+i},review:{version:0,comment:'',verdict:null}}))
  let release
  const blocked=new Promise(resolve=>{release=resolve})
  const cache={read:async()=>null,write:async()=>{},queued:async()=>[],enqueue:()=>blocked}
  for(const storage of [null,cache]){
    let stateCalls=0,cardCalls=0
    const post=async path=>{
      if(path.endsWith('/state')){
        stateCalls++
        return {ok:true,json:async()=>({cards,batchReviews:true,expiresAt:Date.now()/1000+3600})}
      }
      if(path.endsWith('/card'))cardCalls++
      throw new TypeError('offline')
    }
    const reader=reviewSession('fixture',post,Date.now,storage)
    t.after(reader.dispose)
    await reader.refresh()
    for(const row of [...cards,...cards.toReversed()]){
      await reader.open(row.id)
      assert.equal(reader.snapshot().card.a.en,row.a.en)
    }
    await reader.open(null)
    assert.equal(reader.snapshot().card,null)
    assert.equal(reader.snapshot().busy,false)
    assert.equal(stateCalls,1)
    assert.equal(cardCalls,0)
    reader.dispose()
  }
  release()
})

test('only a live W authorization can switch modes and a heartbeat can withdraw it',async t=>{
  let canChat=false
  const post=async(path,{body})=>{
    const data=JSON.parse(body)
    assert.equal(path,'/expert/state')
    const response=data.chat
      ? {bank:data.chat,lang:data.chat==='partial'?'ru':data.lang,availableLanguages:data.chat==='partial'?['ru','en']:['ru','en','fr','ar','fa'],entries:[]}
      : {canChat,edition:'1',revision:0,expiresAt:Date.now()/1000+60,...(!data.edition?{cards:[]}:{})}
    return {ok:true,status:200,json:async()=>response}
  }
  const session=reviewSession('fixture',post)
  t.after(session.dispose)
  await session.refresh()
  await assert.rejects(session.chat('first','ru'))
  await assert.rejects(session.chatSecret())
  canChat=true
  await session.refresh()
  assert.ok((await session.chatSecret()).byteLength)
  assert.equal((await session.chat('second','ar')).lang,'ar')
  assert.equal((await session.chat('second','fa')).lang,'fa')
  assert.equal((await session.chat('partial','fa')).lang,'ru')
  canChat=false
  await session.refresh()
  await assert.rejects(session.chat('second','ar'))
  await assert.rejects(session.chatSecret())
})

test('state recovers from a transient gateway failure and a truncated body without retrying denial',async t=>{
  let count=0
  const session=reviewSession('fixture',async()=>{
    count++
    if(count===1)return {ok:false,status:503}
    if(count===2)return {ok:true,status:200,json:async()=>{throw new SyntaxError('unexpected end')}}
    if(count===3)return {ok:true,status:200,json:async()=>({edition:'one',cards:[],expiresAt:Date.now()/1000+60})}
    return {ok:false,status:403}
  })
  t.after(session.dispose)
  await session.refresh()
  assert.equal(session.snapshot().verified,true)
  assert.equal(session.snapshot().error,'')
  await session.refresh()
  assert.equal(count,4)
  assert.equal(session.snapshot().locked,true)
})

test('gateway retries skip writes and authorization failures',async()=>{
  const {readerRequest}=await import('../../../assets/request.js')
  for(const [read,status] of [[false,503],[true,403],[true,400],[false,429],[true,409]]){
    let attempts=0
    const {response}=await readerRequest(read,async()=>{attempts++;return {status,ok:false}})
    assert.equal(response.status,status)
    assert.equal(attempts,1)
  }
})
