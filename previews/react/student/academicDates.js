const memory=new Map()
export function groupPreference(admin,slot,groups){
  const key='21.group.'+(admin?'admin.':'student.')+(slot||'local')
  function read(){
    let group=memory.get(key)
    try{group=localStorage.getItem(key)??group}catch{}
    return Object.hasOwn(groups,group)?group:''
  }
  function choose(group){
    const current=read()
    if((current&&!admin)||!Object.hasOwn(groups,group))return current
    memory.set(key,group)
    try{localStorage.setItem(key,group)}catch{/* Retain the choice in this session. */}
    return group
  }
  return {read,choose}
}

const moscowDay=new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Moscow',year:'numeric',month:'2-digit',day:'2-digit'})
export function today(now=new Date()){
  return moscowDay.format(now)
}
export function daysLeft(date,day){
  return (Date.parse(date)-Date.parse(day))/86400000
}
export function countdown(date,day,lang){
  return new Intl.RelativeTimeFormat(lang,{numeric:'auto'}).format(daysLeft(date,day),'day')
}

// Accept the number alone or a pasted code, with either keyboard layout.
function code(value){
  return value.toLowerCase().replace(/[\s.\-‐‑–—]/g,'').replace(/^[мm]/,'')
    .replace(/[a]/g,'а').replace(/[hn]/g,'н').replace(/i/g,'и')
    .replace(/[٠-٩]/g,d=>d.charCodeAt(0)-1632).replace(/[۰-۹]/g,d=>d.charCodeAt(0)-1776)
}
export function matchingGroups(value,groups){
  const prefix=code(value.replace(/^\s*([мm][- ]*)?(\d)(?=[- ]\d)/i,(_,m,n)=>(m||'')+'0'+n))
  if(!prefix)return []
  const number=prefix.length===1&&prefix!=='0'?'0'+prefix:prefix
  return Object.keys(groups).filter(group=>code(group).startsWith(number))
    .sort((a,b)=>Number(code(b)===number)-Number(code(a)===number))
}
