import {observeText} from './textMotion.js'
import darkIcon from './globe-dark.svg?no-inline'
import {modeSlot, usesExpertReader} from './expert/mode.js'
import {openExpertReview} from './expert/entry'
// Keep the bearer out of the address bar before importing either application.
const fragment = new URLSearchParams(location.hash.slice(1))
const preview = !import.meta.env.VITE_READER_API_ORIGIN && ['8323','8324'].includes(location.port)
  && import.meta.glob('./paper/reader.jsx')['./paper/reader.jsx']
// Local visual check only. Never intercept credentials or touch the reader bookmark.
const accessPreview = !import.meta.env.VITE_READER_API_ORIGIN && !location.hash
  && ['127.0.0.1','localhost'].includes(location.hostname)
  && location.search==='?preview=reconnect' && import.meta.glob('./accessPreview.jsx')['./accessPreview.jsx']
const key = fragment.get('key')
const expert = usesExpertReader(location.hash) || /^[A-Za-z0-9_-]{43}$/.test(key??'')
if (!preview) observeText(document.getElementById('app'))
if (preview) {
  preview()
} else if (accessPreview) {
  accessPreview()
} else if (expert) {
  openExpertReview(fragment.get('expert') || key)
} else {
  import('./main.jsx').then(({mountReader}) => mountReader(fragment.has('key')))
}
function reconcileMode() {
  const incoming = new URLSearchParams(location.hash.slice(1))
  if (preview || accessPreview)return
  if (incoming.has('expert') || incoming.has('key') || (!expert && usesExpertReader(location.hash))) location.reload()
}
window.addEventListener('pageshow', event => { if (event.persisted) reconcileMode() })
window.addEventListener('hashchange', reconcileMode)
window.addEventListener('storage', event => {
  if (event.key === modeSlot && event.newValue === 'expert') reconcileMode()
})

const appearance = matchMedia('(prefers-color-scheme: dark)')
const icon = document.querySelector('link[rel="icon"]')
const lightIcon = icon.href
function syncIcon() {
  icon.href = appearance.matches ? darkIcon : lightIcon
}
syncIcon()
appearance.addEventListener('change', syncIcon)
window.addEventListener('pageshow', syncIcon)

const toolbar = document.querySelector('meta[name="theme-color"]')
function syncToolbar() {
  const style=getComputedStyle(document.documentElement)
  const paper=style.getPropertyValue(appearance.matches ? '--section-paper-dark' : '--section-paper-light').trim()
  toolbar.content = paper || (appearance.matches ? '#101211' : '#f8faf6')
}
syncToolbar()
appearance.addEventListener('change', syncToolbar)
window.addEventListener('pageshow', syncToolbar)
window.addEventListener('reader-appearance', syncToolbar)

if (!preview) import('./../shared/register.js')
