import './viewport.js'
import {apiUrl,readerRequest} from './request.js'
const hex = (bytes) =>
  Array.from(new Uint8Array(bytes), (b) =>
    b.toString(16).padStart(2, '0'),
  ).join('')
const enc = new TextEncoder()
const keyDigest = async key => hex(await crypto.subtle.digest('SHA-256', enc.encode(key)))
let database
function openDatabase() {
  return database ??= new Promise((resolve, reject) => {
    const req = indexedDB.open('reader21', 1)
    req.onupgradeneeded = () => req.result.createObjectStore('access')
    req.onsuccess = () => resolve(req.result)
    req.onerror = () => reject(req.error)
  }).catch(error => {
    database = undefined
    throw error
  })
}
async function stored(value, slot = 'device') {
  const db = await openDatabase()
  return new Promise((resolve, reject) => {
    const tx = db.transaction('access', value ? 'readwrite' : 'readonly')
    const store = tx.objectStore('access')
    const req = value ? store.put(value, slot) : store.get(slot)
    tx.oncomplete = () => resolve(req.result)
    tx.onabort = () => reject(tx.error)
  })
}
let device

async function retainDeviceStorage() {
  try {
    if (!await navigator.storage?.persisted?.()) await navigator.storage?.persist?.()
  } catch {
    // The existing IndexedDB credential still works if persistence is unavailable.
  }
}
export const translations = {
  fa: ['سوالی بپرسید','سوال خود را بنویسید','سال','نیمسال','برنامه','سوال مشابهی پیدا نشد','امتحانات','کارآموزی','تعطیلات'],
  en: [
    'Ask a question',
    'Type a question',
    'Year',
    'Semester',
    'Schedule',
    'No matching question',
    'Exam session',
    'Practice',
    'Vacation',
  ],
  ru: [
    'Задать вопрос',
    'Введите вопрос',
    'Курс',
    'Семестр',
    'Расписание',
    'Совпадений нет',
    'Сессия',
    'Практика',
    'Каникулы',
  ],
  fr: [
    'Poser une question',
    'Saisissez une question',
    'Année',
    'Semestre',
    'Calendrier',
    'Aucune question correspondante',
    'Examens',
    'Stage',
    'Vacances',
  ],
  ar: [
    'اطرح سؤالًا',
    'اكتب سؤالك',
    'السنة',
    'الفصل الدراسي',
    'الجدول',
    'لا يوجد سؤال مطابق',
    'الامتحانات',
    'التدريب',
    'العطلة',
  ],
}
export async function api(path, payload = {}, signed = false) {
  const owner=device
  const {response,data}=await readerRequest(path==='/state',async()=>{
    if (signed && device!==owner) throw Error('Session changed')
    return send(path,payload,signed)
  })
  if (response.ok && response.headers.get('Content-Type') === 'application/pdf') return response.blob()
  if (!response.ok) {
    const failure=await response.json().catch(()=>({}))
    throw Object.assign(Error(failure.error || 'Request failed'), {denied:response.status===403})
  }
  return path==='/state' ? data : response.json()
}
async function send(path,payload,signed) {
  const body = JSON.stringify(payload)
  const headers = { 'Content-Type': 'application/json' }
  if (signed) {
    const stamp = String(Math.floor(Date.now() / 1000)),
      nonce = hex(crypto.getRandomValues(new Uint8Array(16)))
    const signature = await crypto.subtle.sign(
      'HMAC',
      device.key,
      enc.encode([path, stamp, nonce, body].join('\n')),
    )
    Object.assign(headers, {
      'X-Time': stamp,
      'X-Nonce': nonce,
      'X-Sign': hex(signature),
      'X-License': device.id,
    })
  }
  return fetch(apiUrl(path), { method: 'POST', body, headers, redirect:'error', credentials:'omit', cache:'no-store', referrerPolicy:'no-referrer', signal:AbortSignal.timeout(8000) })
}
export async function restoreDevice(key) {
  const saved = await stored()
  if (saved && key && (saved.code || saved.id) !== await keyDigest(key)) return false
  device = saved
  if (device) void retainDeviceStorage()
  return Boolean(device)
}
export async function redeem(key) {
  const id = await keyDigest(key)
  let pending = await stored(undefined, 'pending')
  if (pending?.id !== id || !pending.pending) {
    const bytes = crypto.getRandomValues(new Uint8Array(32))
    pending = {
      id,
      pending: hex(bytes),
      key: await crypto.subtle.importKey(
        'raw',
        bytes,
        { name: 'HMAC', hash: 'SHA-256' },
        false,
        ['sign'],
      ),
    }
  }
  await stored(pending, 'pending')
  const activation = await api('/activate', { key, secret: pending.pending })
  device = { id: activation.session || id, code: id, key: pending.key }
  await stored(device)
  await stored({}, 'pending')
  void retainDeviceStorage()
}
export function studentCacheSecret() {
  return crypto.subtle.sign('HMAC',device.key,enc.encode('21 offline reader v1'))
}

export async function downloadCalendar() {
  const blob = await api('/sources/calendar.pdf', {}, true)
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = 'calendar.pdf'
  link.click()
  setTimeout(() => URL.revokeObjectURL(url), 60000)
}
