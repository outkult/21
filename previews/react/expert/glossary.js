export function glossaryPattern(phrase,lang){
  const literal = phrase.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  // Elided French articles belong to the revealed word (L’os → Кость).
  const article = lang==='fr' ? "(?:l[’'])?" : ''
  return new RegExp('(?<![\\p{L}\\p{M}\\p{N}])' + article + literal + '(?![\\p{L}\\p{M}\\p{N}])', 'giu')
}
