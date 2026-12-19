import ReaderCard from '../ReaderCard'
import React,{useState} from 'react'
import IllustratedAnswer from '../expert/IllustratedAnswer'
import './iteration.css'

export const labels={
  ru:['обновленные вопросы','ваш комментарий','что изменилось','обновленный ответ','прежний ответ','принять','нужна правка','сохранить','отмена','проверено','не удалось сохранить','решение изменилось на другом устройстве'],
  en:['updated questions','your comment','what changed','updated answer','previous answer','accept','needs revision','save','cancel','reviewed','could not save','decision changed on another device'],
  fr:['questions mises à jour','votre commentaire','modifications','réponse mise à jour','réponse précédente','accepter','à corriger','enregistrer','annuler','vérifiées','enregistrement impossible','avis modifié sur un autre appareil'],
  ar:['الأسئلة المحدّثة','تعليقك','ما الذي تغير','الإجابة المحدّثة','الإجابة السابقة','قبول','تحتاج إلى تعديل','حفظ','إلغاء','تمت المراجعة','تعذر الحفظ','تغيّر التقييم على جهاز آخر'],
}

function Highlighted({row,lang}){
  let strong=false
  return row.highlights[lang].map(({text,added},i)=>{
    const parts=text.split(/(:::figure [^\n]+|\*\*)/g).map((part,j)=>{
      if(part==='**'){strong=!strong;return null}
      if(part.startsWith(':::figure '))return <IllustratedAnswer key={j} card={{id:row.id,a:{[lang]:part+'\n'}}} lang={lang}/>
      return strong ? <strong key={j}>{part}</strong> : part
    })
    return added ? <mark key={i}>{parts}</mark> : <React.Fragment key={i}>{parts}</React.Fragment>
  })
}

export function FollowupCard({row,lang,number,onBack,onSave,section,verdictLabel}){
  const t=labels[lang], [previous,setPrevious]=useState(false),[editing,setEditing]=useState(false)
  const [note,setNote]=useState(row.review.comment),[saving,setSaving]=useState(false),[error,setError]=useState('')
  async function save(verdict){
    if(saving || (verdict==='fix' && !note.trim()))return
    setSaving(true);setError('')
    try{
      if(await onSave(row,verdict,verdict==='fix'?note.trim():''))onBack()
      else setError(t[11])
    }catch{setError(t[10])}
    finally{setSaving(false)}
  }
  return <section className="iteration" dir={lang==='ar'?'rtl':'ltr'}>
    <header className="iteration-head"><button disabled={saving} className="iteration-back" onClick={onBack}>‹ {t[0]}</button>
      {error && <span role="alert">{error}</span>}</header>
    <ReaderCard variant="revision">
      <div className="revision-heading"><small>{section} · {number} · <bdi>{row.id}</bdi></small><h1>{row.question[lang]}</h1></div>
      <div className="revision-body">
        {row.originalReview.comment && <><h2>{t[1]}{verdictLabel && ' · '+verdictLabel}</h2><blockquote dir="auto">{row.originalReview.comment}</blockquote></>}
        <h2>{t[2]}</h2><p className="change-summary">{row.summary[lang]}</p>
        <div className="revision-switch">{[t[3],t[4]].map((title,i)=><button key={title} aria-pressed={previous===Boolean(i)} onClick={()=>setPrevious(Boolean(i))}>{title}</button>)}</div>
        <div className="revision-answer" key={String(previous)}>{previous
          ? <IllustratedAnswer card={{id:row.id,a:row.original}} lang={lang}/>
          : <Highlighted row={row} lang={lang}/>}</div>
      </div>
    </ReaderCard>
    <div className="revision-actions"><button disabled={saving} aria-label={t[5]} onClick={()=>save('ok')}>{editing?'✓':'✓ '+t[5]}</button>
      {editing ? <form onSubmit={e=>{e.preventDefault();save('fix')}}><textarea autoFocus aria-label={t[6]} placeholder={t[6]} maxLength={2000} value={note} onChange={e=>setNote(e.target.value)}/>
        <button type="button" disabled={saving} onClick={()=>setEditing(false)}>{t[8]}</button><button disabled={saving||!note.trim()}>{t[7]}</button>
      </form> : <button disabled={saving} onClick={()=>setEditing(true)}>{t[6]}</button>}
    </div>
  </section>
}
