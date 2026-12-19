import {haptic} from './haptics'
import CardActions from '../CardActions'
import React from 'react'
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
  return <>
    {!answerOnly&&<h2 tabIndex={-1}>{question.q}</h2>}
    {revealed&&<div className="card-answer">
      {question.drawing?<Artwork src={question.drawing}/>:lesson==='breathing'
        ? <Breathing lang={lang} active={active}/>
        : lesson&&<Model lesson={lesson} lang={lang} active={active}/>}
      <IllustratedAnswer Diagram={Diagram} bank={bank} active={active}
        card={{id:question.id,a:{[lang]:question.a}}} lang={lang}/>
    </div>}
  </>
}
