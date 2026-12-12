export const languageNames = {ru:'русский', en:'english', fr:'français', ar:'العربية', fa:'فارسی'}

export function isRTL(language) {
  return language === 'ar' || language === 'fa'
}
