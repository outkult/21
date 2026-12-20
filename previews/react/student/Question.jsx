import {haptic} from './haptics'
import CardActions from '../CardActions'
import React from 'react'
import {keepCountsTogether} from '../expert/counts.js'
import {CardGlossary,termText,plainEnglish} from '../expert/Terms'
import IllustratedAnswer from '../expert/IllustratedAnswer'
import Artwork from './Artwork'
import Diagram from './Diagram'
import Breathing from './Breathing'
import Model from './Model'
import {relatedLesson} from './lessons'

const answerLabel={ru:'ответ',en:'answer',fr:'réponse',ar:'الإجابة',fa:'پاسخ'}
const labels={
  ru:['Повторить','Знаю'],en:['Review again','Got it'],fr:['À revoir','Acquis'],
  ar:['أراجعها','أعرفها'],fa:['نیاز به مرور','بلدم'],
}

export const remembered={ru:'Запомнил',en:'Got it',fr:'Acquis',ar:'أعرفها',fa:'بلدم'}

export function Rating({lang,onRate,study=false}){
  const [again,known]=labels[lang]
  function rate(again){
    onRate(again)
    haptic('rating')
  }
  return <CardActions onClick={()=>rate(false)}
    secondary={!study&&{label:again,onClick:()=>rate(true)}}>{study?remembered[lang]:known}</CardActions>
}

export function Question({question,lang,bank,active,heading}){
  const lesson=relatedLesson(bank,question.id)
  const prompt=lang==='ru'?keepCountsTogether(question.q,lang)
    :termText(lang==='en'?plainEnglish(question.q):question.q,question.glossary?.[lang]??[],lang)
  return <CardGlossary key={question.id+lang}>
    <div className="question-band">
      {heading}
      <h2 tabIndex={-1}>{prompt}</h2>
    </div>
    <div className="card-answer">
      <div className="review-answer-label">{answerLabel[lang]}</div>
      {question.drawing?<Artwork src={question.drawing}/>:lesson==='breathing'
        ? <Breathing lang={lang} active={active}/>
        : lesson&&<Model lesson={lesson} lang={lang} active={active}/>}
      <IllustratedAnswer Diagram={Diagram} bank={bank} active={active}
        card={{id:question.id,terms:question.glossary,a:{[lang]:question.a}}} lang={lang}/>
    </div>
  </CardGlossary>
}
