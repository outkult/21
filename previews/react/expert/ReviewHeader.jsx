import './review.css'
import React,{useLayoutEffect,useRef} from 'react'
import {AnimatePresence,motion} from 'motion/react'

const copy={
  ru:{list:'все вопросы',sections:['Общие вопросы','Опорно-двигательный аппарат','Внутренние органы','Эндокринная и иммунная системы','Сердечно-сосудистая система','Нервная система и органы чувств']},
  en:{list:'all questions',sections:['General','Locomotor system','Internal organs','Endocrine and immune systems','Cardiovascular system','Nervous system and senses']},
  fr:{list:'toutes les questions',sections:['Généralités','Appareil locomoteur','Organes internes','Systèmes endocrinien et immunitaire','Système cardiovasculaire','Système nerveux et organes des sens']},
  fa:{list:'همهٔ پرسش‌ها',sections:['کلیات','دستگاه حرکتی','اندام‌های داخلی','دستگاه‌های درون‌ریز و ایمنی','دستگاه قلبی‌عروقی','دستگاه عصبی و اندام‌های حسی']},
  ar:{list:'كل الأسئلة',sections:['أسئلة عامة','الجهاز الحركي','الأعضاء الداخلية','جهاز الغدد الصماء والجهاز المناعي','الجهاز القلبي الوعائي','الجهاز العصبي وأعضاء الحس']},
}

export function sectionTitles(bank,sections,lang,count){
  const fallback=copy[lang].sections
  if(bank!=='histology-year2-2026' && !Object.keys(sections??{}).length)return fallback
  return Array.from({length:count},(_,i)=>sections?.[i+1]?.[lang] ?? sections?.[i+1]?.en ??
    (bank==='anatomy-year2-2026' ? fallback[i] : null) ?? String(i+1))
}

export function ReviewHeader({lang,onBack,disabled,children,progress}){
  return <header className="review-bar" data-reading={onBack?true:undefined}>
    <div className="review-bar-inner">
      <div className="review-heading">{children}</div>
      {progress}
    </div>
    {onBack&&<button className="review-back" aria-label={copy[lang].list} disabled={disabled} onClick={onBack}/>}
  </header>
}

let labelMetrics
export function CenteredLabel({className,children}){
  const ref=useRef(null)
  useLayoutEffect(()=>{
    const label=ref.current
    labelMetrics ??= document.createElement('canvas').getContext('2d')
    if(!labelMetrics)return
    function measure(){
      const style=getComputedStyle(label)
      if(label.offsetHeight>parseFloat(style.lineHeight)*1.5){
        label.style.removeProperty('--label-shift')
        return
      }
      labelMetrics.font=style.fontWeight+' '+style.fontSize+' '+style.fontFamily
      labelMetrics.direction=style.direction
      const ink=labelMetrics.measureText(children)
      // The zero-height inline element sits on this line's actual alphabetic baseline.
      const box=label.getBoundingClientRect()
      const baseline=label.firstElementChild.getBoundingClientRect().top-box.top
      const center=baseline+(ink.actualBoundingBoxDescent-ink.actualBoundingBoxAscent)/2
      if(box.height && Number.isFinite(center))
        label.style.setProperty('--label-shift',(box.height/2-center).toFixed(2)+'px')
    }
    measure()
    const observer=new ResizeObserver(measure)
    observer.observe(label)
    return ()=>observer.disconnect()
  },[children])
  return <span ref={ref} className={'centered-label '+className}><i aria-hidden="true"/>{children}</span>
}

export function ReviewTitle({heading,section,reducedMotion,children}){
  return <h1 aria-label={heading}>
    <span className="review-back-slot" aria-hidden="true"><span className="review-back-icon">
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m14 5-7 7 7 7"/></svg>
    </span></span>
    {section ? <span className="review-title-slot" aria-hidden="true">
      <span className="review-card-title"><AnimatePresence initial={false}>
        <motion.bdi key={section} initial={{opacity:0}} animate={{opacity:1}} exit={{opacity:0}}
          transition={{duration:reducedMotion ? 0 : .32,ease:'easeInOut'}}><CenteredLabel className="review-title-label">{heading}</CenteredLabel></motion.bdi>
      </AnimatePresence></span>
    </span> : children}
  </h1>
}
