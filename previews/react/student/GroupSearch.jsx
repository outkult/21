import React,{useState} from 'react'
import ComposerField,{Matches} from './ComposerField'
import {Envelope} from './TicketArt'
import {matchingGroups} from './academicDates'

const copy={
  ru:['ваша группа','группа не найдена','отмена'],
  en:['your group','group not found','cancel'],
  fr:['votre groupe','groupe introuvable','annuler'],
  ar:['مجموعتك','لم يتم العثور على المجموعة','إلغاء'],
  fa:['گروه شما','گروه پیدا نشد','لغو']
}

export const groupTitle=lang=>copy[lang][0]

export default function GroupSearch({groups,lang,choose,cancel}){
  const [query,type]=useState('')
  const [title,empty,back]=copy[lang]
  const matches=matchingGroups(query,groups)
  const searching=/[^мm\s-]/i.test(query)
  const unique=matches.length===1
  return <form className="group-search" onSubmit={event=>{
    event.preventDefault()
    if(unique)choose(matches[0])
  }}>
    <span className="envelope"><Envelope label={query.trim()||'М'}/></span>
    {searching&&(matches.length
      ?<Matches questions={matches} onAsk={choose}/>
      :<p role="status">{empty}</p>)}
    <ComposerField value={query} dir="ltr" autoCorrect="off" spellCheck={false}
      autoFocus={!!cancel} aria-label={title} placeholder="М-44-25АН" maxLength={24}
      onChange={event=>type(event.target.value.replace(/[\r\n]/g,''))}
      onEscape={cancel} disabled={!unique} submitLabel={unique?matches[0]:title}/>
    {cancel&&<button type="button" className="group-cancel" onClick={cancel}>{back}</button>}
  </form>
}
