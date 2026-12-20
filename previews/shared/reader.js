import {deal} from './studyRound.js'
import {applyLanguage} from '../react/expert/languages.js'
import {restorePosition} from './resume.js'
import {offlineStore} from './offline.js'
import {matchQuestions} from './matching.js'
import * as licensed from '../../assets/session.js'

let session = licensed
let linkedCard, supplementalCards

export const languages = [
  { label: 'English', value: 'en' },
  { label: 'Русский', value: 'ru' },
  { label: 'Français', value: 'fr' },
  { label: 'العربية', value: 'ar' },
]
export const years = [1, 2, 3, 4, 5, 6]
export const invalidKeyMessage = 'invalid or used key'
const noMatchReplies = {
  fa: ['این سوال را در درس پیدا نکردم.','می‌توانید سوال را به شکل دیگری بپرسید؟','نام موضوع را بنویسید.'],
  en: [
    "i couldn't find that one in the course.",
    "i don't have a match for that. try a different wording?",
    "nothing came up for that. try the name of the topic.",
    "i came up empty on that one 🫥",
    "i couldn't find a question like that. can you be a bit more specific?",
  ],
  ru: [
    'не нашел такого вопроса в курсе.',
    'не вижу совпадений. попробуешь спросить иначе?',
    'по этому запросу ничего нет. попробуй ввести название темы.',
    'с этим вопросом пусто 🫥',
    'похожего вопроса нет. можешь чуть уточнить?',
  ],
  fr: [
    "je n’ai pas trouvé cette question dans le cours.",
    "je ne trouve rien de proche. tu peux reformuler ?",
    "rien ne ressort. essaie le nom du sujet.",
    "je n’ai rien trouvé cette fois 🫥",
    "je ne vois pas de question similaire. tu peux préciser un peu ?",
  ],
  ar: [
    'لم أجد هذا السؤال في المقرر.',
    'لم أجد سؤالًا مشابهًا. هل يمكنك صياغته بطريقة أخرى؟',
    'لم يظهر شيء. جرّب كتابة اسم الموضوع.',
    'لم أجد شيئًا هذه المرة 🫥',
    'لا أجد سؤالًا قريبًا من هذا. هل يمكنك توضيحه قليلًا؟',
  ],
}
const listeners = new Set()
let state = {
  screen: 'loading',
  lang: 'en',
  year: 1,
  semester: 1,
  term: '',
  t: licensed.translations.en,
  history: [],
  choices: [],
  query: '',
  key: '',
  busy: false,
  error: '',
}
export const snapshot = () => state
export function subscribe(fn) {
  listeners.add(fn)
  return () => listeners.delete(fn)
}
function update(values) {
  state = { ...state, ...values }
  listeners.forEach((fn) => fn())
}

let cache, journal, bundleInUse, selectedBank, changingBank=false
let cacheWork = Promise.resolve()
function saveBundle(bundle) {
  const target = cache
  if (target) cacheWork = cacheWork.then(async()=>{
    await target.write(bundle,bundle.validUntil*1000,bundle.bank)
    if(bundle.bank)await target.selectBank?.(bundle.bank)
  }).catch(() => {})
  return cacheWork
}
async function bindCache() {
  const owner=session
  const bundles = !owner.studentCacheSecret ? null : await owner.studentCacheSecret().then(offlineStore).catch(() => null)
  // Operator Chat shares the turn journal across subjects without caching an
  // expert grant or substituting a cached student lease for live authorization.
  const conversations = owner.chatSecret ? await owner.chatSecret().then(offlineStore) : bundles
  const saved = await bundles?.selectedBank?.().catch(()=>undefined)
  if(owner!==session)return
  const page=owner===licensed ? (await restorePosition(bundles))?.studentPage : null
  if(owner!==session)return
  cache=bundles
  journal=conversations
  selectedBank = session.initialBank ?? page?.bank ?? saved ?? session.defaultBank
  linkedCard = session.initialCard
}
let threads = new Map()
let serial = 0, deviceRestoreFailed = false
let entries = [], until = 0, leaseTimer, checking
const current = () => state.screen === 'reader' && Date.now() < until
function pause(screen) {
  const target = cache
  const bank = bundleInUse?.bank
  if (target) cacheWork = cacheWork.then(() => screen==='license' && target.clearBanks ? target.clearBanks() : target.clear(bank)).catch(() => {})
  threads.clear()
  bundleInUse = null
  clearTimeout(leaseTimer)
  entries = []
  until = 0
  update({screen,history:[],choices:[],query:'',error:''})
}
export function reconnect() {
  return deviceRestoreFailed ? start(false, session, supplementalCards) : renew(bundleInUse)
}
function renew(cached) {
  if (changingBank) return
  const owner=session
  if (!checking) checking = load(cached).catch(e => {
    if(owner!==session)return
    if (e.denied) pause('license')
    else if (!current()) pause('reconnect')
  }).finally(() => {if(owner===session)checking = null})
  return checking
}
function checkDeadline() {
  if (changingBank || state.screen !== 'reader' || current()) return
  const cached = bundleInUse
  pause('renewing')
  renew(cached)
}
window.addEventListener('online', () => {
  if (['reader','reconnect'].includes(state.screen)) reconnect()
})
window.addEventListener('pageshow',checkDeadline)
document.addEventListener('visibilitychange',checkDeadline)
async function load(cached = bundleInUse, bank = selectedBank, lang) {
  const owner=session
  if(!lang && current() && state.canChangeLanguage)lang=state.lang
  if(!lang && !current() && owner===licensed && globalThis.history?.state?.studentPage?.bank===bank)
    lang=history.state?.studentPage?.lang
  if(!lang && cached && (cached.canChangeLanguage || owner.returnToExpert))lang=cached.lang
  const response = await owner.api('/state', {offline:true,edition:cached?.edition,bank,lang,multilingual:true}, true)
  if(session!==owner)return
  const bundle = cached?.edition && response.edition === cached.edition && !response.entries
    ? {...cached,validUntil:response.validUntil}
    : response
  // A background lease check may have started several globe taps ago.
  const active = current() && state.bank===bundle.bank && state.lang!==bundle.lang
  await displayWithHistory(active && hasLocale(bundle,state.lang) ? localized(bundle,state.lang) : bundle)
  if (session===owner && bundle.year) {
    await saveBundle(bundleInUse)
    if(session===owner)void owner.preload?.(cache,bundle)
  }
}
const chatScope = bundle => [bundle.lang,bundle.year,bundle.semester,...(bundle.bank ? [bundle.bank] : [])].join('-')
function resolveTurns(bundle, turns, cards) {
  const byId = new Map(), byTitle = new Map()
  for (const card of cards) {
    if (card.id != null) byId.set(card.id,card)
    if (!byTitle.has(card.q)) byTitle.set(card.q,card)
  }
  return turns.flatMap(turn => {
    if (turn.pending) return [turn]
    const id = turn.id ?? ++serial
    if (turn.title === null) {
      const choices = (turn.choices || []).filter(q => byTitle.has(q))
      const a = choices.length ? '' : turn.reply || turn.a || session.translations[bundle.lang][5]
      return [{...turn,id,choices,a}]
    }
    // Only legacy turns without a stable ID can fall back to the title.
    const card = turn.cardId == null ? byTitle.get(turn.title) : byId.get(turn.cardId)
    if (!card) return []
    return [{...turn,id,title:card.q,a:card.a,choices:[],cardId:card.id}]
  })
}

function hasLocale(bundle,lang) {
  return (bundle.canChangeLanguage || session.returnToExpert) && bundle.availableLanguages?.includes(lang)
    && bundle.entries?.length && bundle.entries.every(row=>row.locales?.[lang]?.length===2)
}

function localized(bundle,lang) {
  return {...bundle,lang,history:[],
    banks:bundle.banks.map(row=>({...row,title:row.titles?.[lang] || row.title})),
    entries:bundle.entries.map(row=>{
      const [q,a]=row.locales[lang]
      return {...row,q,a}
    })}
}

async function displayWithHistory(bundle, switching=false) {
  const owner=session
  const {entries:bank,validUntil,...data} = bundle
  const t = session.translations[data.lang]
  const differentBank = data.bank !== state.bank || data.lang !== state.lang
  const renewing = current() && chatScope(bundle) === chatScope(bundleInUse)
  // Supplemental cards are recreated from the UI on restore. Do not write
  // them into the signed course or issue them as exam questions.
  const sameEdition = renewing && bank === bundleInUse.entries
  const extra = !sameEdition && bank && supplementalCards?.(bundle)
  const cards = sameEdition ? entries : extra?.length ? [...extra,...bank] : bank
  let history
  if (renewing) {
    history = sameEdition ? state.history : resolveTurns(bundle,state.history,cards)
  } else {
    history = (bundle.history || []).map(([q,a,title=q,choices=[],cardId]) =>
      ({id:++serial,q,a,title,choices,cardId}))
    if (!switching) {
      // Decrypt the small per-language journals once per bank. A tap never
      // waits for IndexedDB or for another request to the course service.
      const codes = hasLocale(bundle,bundle.lang) ? bundle.availableLanguages : [bundle.lang]
      const rows = await Promise.all(codes.map(async lang=>{
        const local = bundle.year && journal?.chatHistory
          ? await journal.chatHistory(chatScope({...bundle,lang})).catch(()=>[]) : []
        return [lang,local]
      }))
      if(owner!==session)return
      threads=new Map(rows)
    }
    const local=threads.get(bundle.lang)
    if (local) {
      const reset=local.findLastIndex(turn=>turn.reset===true)
      if(reset>=0)history=[]
      history.push(...resolveTurns(bundle,local.slice(reset+1),cards))
    }
  }
  // The operator view can open a specific card or start with a sample.
  // Keep the turn in place while the student asks a follow-up.
  const linked = linkedCard && bundle.bank === session.initialBank
  const opening = linked
    ? cards?.find(row => row.id === linkedCard)
    : session.example && !history.length && cards?.[0]
  if (opening) history.push({id:++serial,q:linked && !opening.shortcuts ? opening.id : opening.q,
    a:opening.a,title:opening.q,choices:[],cardId:opening.id})
  linkedCard = undefined
  if (history.length > 40) history = history.slice(-40)
  // A verified review exam already identifies the course without license setup.
  const ready=data.year || (session.returnToExpert && data.bank)
  if (ready) {
    if (!Array.isArray(bank) || !(validUntil*1000 > Date.now())) throw Error('reconnect')
    clearTimeout(leaseTimer)
    bundleInUse = bundle
    selectedBank = bundle.bank || undefined
    entries = cards
    until = validUntil*1000
    leaseTimer = setTimeout(checkDeadline,until-Date.now()+1)
  }
  applyLanguage(data.lang)
  update({
    ...data,
    availableLanguages: data.availableLanguages ?? languages.map(item=>item.value),
    canChangeLanguage: data.canChangeLanguage===true || !!session.returnToExpert,
    ...(differentBank ? {query:'',choices:[]} : {}),
    year: data.year || 1,
    screen: ready ? 'reader' : 'setup',
    t,
    term: !data.year ? data.banks?.[0]?.title??'' : [t[2] + ' ' + data.year, t[3] + ' ' + data.semester]
      .join(', ')
      .toLocaleLowerCase(),
    history,
    key: '',
    error: '',
  })
}
export function leaveChat(adapter) {
  if(session!==adapter)return
  session=licensed
  cache=null
  journal=null
  selectedBank=undefined
  checking=null
  pause('loading')
  update({busy:false})
}

export async function resetChat(){
  if(!current() || state.busy || !state.history.length)return false
  let cleared=false
  const owner=session
  const scope=chatScope(bundleInUse)
  await perform(async()=>{
    await checking
    if(session!==owner || !current() || chatScope(bundleInUse)!==scope)return
    // A reset is an encrypted boundary in this conversation's existing journal.
    // Keep older turns under the same retention policy and never touch other banks.
    if(journal?.appendChat)await journal.appendChat(scope,{reset:true})
    if(session!==owner || !current() || chatScope(bundleInUse)!==scope)return
    bundleInUse={...bundleInUse,history:[]}
    update({history:[],query:'',choices:[]})
    cleared=true
  })
  return cleared
}

export function changeLanguage(lang) {
  if(!current() || !state.canChangeLanguage || !state.availableLanguages?.includes(lang) || lang===state.lang)return
  if(state.busy)return
  if(hasLocale(bundleInUse,lang)){
    threads.set(state.lang,state.history.map(turn=>({...turn,fresh:false})))
    return displayWithHistory(localized(bundleInUse,lang),true)
  }
  // Existing signed leases and older preview servers carry one language.
  return perform(async()=>{
    await checking
    try { await load(null,selectedBank,lang) }
    catch(error){
      if(error.denied)pause('license')
      else throw error
    }
  })
}

// Do not render a superseded answer or restore a denied grant while online.
async function openBank(saved,bank) {
  const valid=()=>saved && (!current() || !state.canChangeLanguage || saved.lang===state.lang || hasLocale(saved,state.lang)) && (saved.bank??null)===(bank??null) && saved.validUntil*1000>Date.now()
  if(navigator.onLine!==false || !valid()){
    try {
      await load(valid()?saved:null,bank)
      return
    } catch(error) {
      if(error.denied || !valid())throw error
    }
  }
  const lang=current() ? state.lang : globalThis.history?.state?.studentPage?.lang
  await displayWithHistory(lang && lang!==saved.lang && hasLocale(saved,lang) ? localized(saved,lang) : saved)
  if(saved.bank)await cache?.selectBank?.(saved.bank).catch(()=>{})
}

export function chooseBank(bank) {
  if (state.busy || bank===selectedBank || !state.banks?.some(choice=>choice.id===bank)) return
  changingBank=true
  return perform(async()=>{
    await checking
    const saved=await cache?.read(bank).catch(()=>null)
    try { await openBank(saved,bank) }
    catch(error){
      if(error.denied)pause('license')
      else throw error
    }
  }).finally(()=>{changingBank=false;checkDeadline()})
}
async function perform(fn) {
  if (state.busy) return
  const owner=session
  update({ busy: true, error: '' })
  try {
    await fn()
  } catch (e) {
    if(session===owner)update({ error: e.denied ? invalidKeyMessage : e.message })
  } finally {
    if(session===owner)update({ busy: false })
  }
}
export async function start(requireLicense = false, adapter = licensed, supplements) {
  supplementalCards = supplements
  session = adapter
  const key = new URLSearchParams(location.hash.slice(1)).get('key')
  if (location.hash || location.search)
    history.replaceState(key ? null : history.state, '', location.pathname)
  let restored = false
  if (!requireLicense || key) {
    try {
      restored = await session.restoreDevice(key || undefined)
    } catch {
      deviceRestoreFailed = true
      pause('reconnect')
      return
    }
  }
  if(session!==adapter)return
  deviceRestoreFailed = false
  try {
    if (restored) {
      await bindCache()
      if(session!==adapter)return
      const saved = await cache?.read(selectedBank).catch(() => null)
      if(session!==adapter)return
      const oldCombined = !saved?.bank && new Set(saved?.entries?.filter(entry=>String(entry.id).includes('/'))
        .map(entry=>entry.id.split('/')[0])).size>1
      try {
        await openBank(oldCombined ? null : saved, selectedBank)
        return
      } catch (e) {
        if(session!==adapter)return
        if (!e.denied) {pause('reconnect');return}
        pause('license')
      }
    }
    update({ screen: 'license' })
    if (key) await license(key)
  } catch (e) {
    if(session===adapter)update({ screen: 'license', error: e.message })
  }
}
export async function license(key) {
  update({ key, error: '' })
  if (/^[A-Za-z0-9_-]{32}$/.test(key.trim()))
    await perform(async () => {
      await session.redeem(key.trim())
      await bindCache()
      await load()
    })
}
export const setup = (lang, year) =>
  perform(async () => {
    await session.api('/setup', { lang, year }, true)
    await load()
  })
export function search(query) {
  if (!current()) return checkDeadline()
  const choices = query.trim().length >= 2 ? matchQuestions(entries,query.trim()).choices : []
  update({query,choices,error:''})
}
// Keep the full bank in the reader, outside the UI snapshot.
export async function completedCards(){
  if(!current())return []
  return journal?.completedCards?.(bundleInUse.bank).catch(()=>[])??[]
}
export function completeCard(id){
  if(studyQuestion(id))return journal?.completeCard?.(bundleInUse.bank,id).catch(()=>{})
}
export function studyIndex(){
  if(!current())return []
  return bundleInUse.entries.map(({id,q,a})=>({id,q,illustrated:a?.includes(':::figure ')}))
}
export function studyQuestion(id){
  return current()?bundleInUse.entries.find(row=>row.id===id):null
}
export function studyRound(previous,again){
  if(!current())return null
  return deal(bundleInUse.entries,previous,again)
}

// Draw a single practice ticket from the current course. Never include
// chat supplements, and never put a question index in the UI snapshot.
export function practiceTicket(ids) {
  if(!current()){checkDeadline();return []}
  const bank=bundleInUse.entries
  if(ids) {
    const selected=ids.map(id=>bank.find(q=>q.id===id))
    if(selected.length<=3 && selected.every(Boolean))return selected
  }
  const pool=bank.slice(), ticket=[]
  while(ticket.length<3 && pool.length){
    const index=Math.floor(Math.random()*pool.length)
    ticket.push(pool[index])
    pool[index]=pool.at(-1)
    pool.pop()
  }
  return ticket
}
export function replyDelay(result, interactive, random=Math.random) {
  const [min,max] = !result.answer ? [600,1800]
    : interactive ? [3000,8000]
    : result.answer.length>280 || result.answer.includes(':::figure ') ? [2500,6000]
    : [1200,3500]
  // Squaring a uniform sample favors shorter waits while keeping every millisecond reachable.
  return min + Math.floor(random() ** 2 * (max-min+1))
}

export function ask(value = state.query, answerId, prepare) {
  const q = value.trim()
  if (!q || state.busy) return
  return perform(async () => {
    if (!current()) return checkDeadline()
    const id=++serial
    update({history:[...state.history.slice(-39),{id,q,pending:true,fresh:true,cardId:answerId}],query:'',choices:[]})
    function match(){
      const target = answerId && entries.find(item=>item.id === answerId)
      return target ? {cardId:target.id,question:target.q,answer:target.a} : matchQuestions(entries,q)
    }
    const original=entries
    let result=match()
    const delay=replyDelay(result,prepare?.(result))
    const lastMiss=state.history.findLast(turn=>turn.title===null && turn.a)?.a
    const replies=noMatchReplies[state.lang]
    function turn(){
      const title=result.answer ? result.question : null
      const choices=result.answer ? [] : result.choices
      const reply=title===null && !choices.length ? replies[(replies.indexOf(lastMiss)+1)%replies.length] : undefined
      return {q,title,choices,reply,cardId:result.cardId}
    }
    // Save the question and stable card reference before the presentation delay.
    // On reload resolve it against the newly authorized edition.
    const saved=journal?.appendChat?.(chatScope(bundleInUse),turn()).catch(()=>false)
    await new Promise(resolve=>setTimeout(resolve,delay))
    if(state.history.at(-1)?.id!==id)return
    if(!current())return checkDeadline()
    if(entries!==original)result=match()
    const {title,choices,reply,cardId}=turn()
    const a=result.answer || reply || ''
    update({history:[...state.history.slice(0,-1),{id,q,title,a,choices,cardId,fresh:true}]})
    if(saved){
      if(await saved===false)throw Error(retryLabel[state.lang])
    }else{
      bundleInUse={...bundleInUse,history:state.history.map(({q,a,title,choices,cardId})=>cardId ? [q,a,title,choices,cardId] : [q,a,title,choices])}
      await saveBundle(bundleInUse)
    }
  })
}
export const retryLabel = {fa:'اتصال دوباره',en:'reconnect',ru:'подключиться',fr:'se reconnecter',ar:'إعادة الاتصال'}
export const calendar = () => perform(session.downloadCalendar)

export function recentQuestions(history) {
  const seen = new Set()
  return history.slice().reverse().filter(({q}) => {
    const key = q.trim().toLocaleLowerCase()
    if (seen.has(key)) return false
    seen.add(key)
    return true
  })
}
export const controls = {
  fa: ['سوال‌های اخیر','نمایش پاسخ','نمایش سوال','قبلی','بعدی','جستجوی سوال'],
  en: ['recent questions','show answer','show question','previous','next','find a question'],
  ru: ['недавние вопросы','показать ответ','показать вопрос','назад','далее','найти вопрос'],
  fr: ['questions récentes','voir la réponse','voir la question','précédente','suivante','chercher une question'],
  ar: ['الأسئلة الأخيرة','عرض الإجابة','عرض السؤال','السابق','التالي','ابحث عن سؤال']
}
