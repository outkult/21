export const languageNames = {ru:'русский', en:'english', fr:'français', ar:'العربية', fa:'فارسی'}

export function isRTL(language) {
  return language === 'ar' || language === 'fa'
}

export function nextLanguage(available,selected) {
  return available[(available.indexOf(selected)+1)%available.length]
}

export function applyLanguage(language) {
  document.documentElement.lang=language
  document.documentElement.dir=isRTL(language) ? 'rtl' : 'ltr'
}
