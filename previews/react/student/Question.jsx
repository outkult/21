import {haptic} from './haptics'
import CardActions from '../CardActions'
import React from 'react'
import {CardGlossary,termText} from '../expert/Terms'
import IllustratedAnswer from '../expert/IllustratedAnswer'
import Artwork from './Artwork'
import Diagram from './Diagram'
import Breathing from './Breathing'
import Model from './Model'
import {relatedLesson} from './lessons'

const labels={
  ru:['Повторить','Знаю'],en:['Review again','Got it'],fr:['À revoir','Acquis'],
  ar:['أراجعها','أعرفها'],fa:['نیاز به مرور','بلدم'],
}

export function Rating({lang,onRate}){
  const [again,known]=labels[lang]
  function rate(again){
    onRate(again)
    haptic('rating')
  }
  return <CardActions onClick={()=>rate(false)}
    secondary={{label:again,onClick:()=>rate(true)}}>{known}</CardActions>
}

export function Question({question,lang,bank,active,revealed,answerOnly=false}){
  const lesson=relatedLesson(bank,question.id)
  const terms=lang==='ru'?null:question.glossary?.[lang]
  return <CardGlossary key={question.id+lang}>
    {!answerOnly&&<h2 tabIndex={-1}>{terms?.length?termText(question.q,terms,lang):question.q}</h2>}
    {revealed&&<div className="card-answer">
      {question.drawing?<Artwork src={question.drawing}/>:lesson==='breathing'
        ? <Breathing lang={lang} active={active}/>
        : lesson&&<Model lesson={lesson} lang={lang} active={active}/>}
      <IllustratedAnswer Diagram={Diagram} bank={bank} active={active}
        card={{id:question.id,terms:question.glossary,a:{[lang]:question.a}}} lang={lang}/>
    </div>}
  </CardGlossary>
}
