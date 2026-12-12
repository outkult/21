const words = text => text.normalize('NFKD').toLowerCase().replace(/\p{M}/gu,'').match(/[\p{L}\p{N}]+/gu) || []

// Each loaded bank owns its rows. Dropping the bank also releases its search index.
const indexes = new WeakMap()
function indexFor(entries) {
  let index = indexes.get(entries)
  if (!index) {
    index = entries.map(entry => ({
      entry,
      question: entry.q.toLowerCase(),
      terms: (entry.terms ?? [entry.q]).map(words),
    }))
    indexes.set(entries,index)
  }
  return index
}

export function matchQuestions(entries, query) {
  const needle = words(query)
  if (!needle.length) return {choices:[]}
  const normalized = query.toLowerCase()
  // Keep the order of the digits in exact course IDs such as 5.3 and 3.5.
  if(/^\d+(?:\.\d+)*$/.test(normalized)){
    const direct=entries.find(row=>String(row.id).split('/').at(-1)===normalized)
    if(direct)return {choices:[direct.q],answer:direct.a,question:direct.q,cardId:direct.id}
  }
  const ranked = []
  let exact,shortcut
  for (const {entry,question,terms} of indexFor(entries)) {
    if (question === normalized) exact ??= entry
    let score = 0
    for (const tokens of terms) {
      if (entry.shortcuts && tokens.length===needle.length && tokens.every((t,i)=>t===needle[i]))
        shortcut ??= entry
      let hits = 0
      for (const word of needle) {
        if (tokens.some(t => t === word || (word.length >= 3 && t.startsWith(word)))) hits++
      }
      score = Math.max(score,hits / needle.length)
      if (score === 1 && !entry.shortcuts) break
    }
    if (score < 0.5) continue
    // Keep the first five in source order for ties.
    let at = ranked.length
    while (at && ranked[at-1].score < score) at--
    if (at < 5) {
      ranked.splice(at,0,{entry,score})
      if (ranked.length > 5) ranked.pop()
    }
  }
  const best = ranked[0]
  const selected = exact || shortcut || (best && best.score >= 0.72 && (!ranked[1] || best.score-ranked[1].score >= 0.12) && best.entry)
  return {choices:ranked.map(r => r.entry.q), answer:selected?.a, question:selected?.q, cardId:selected?.id}
}
