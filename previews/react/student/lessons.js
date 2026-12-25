import {modelPrompts,modelKeywords,threeLessons} from './models.js'

// Supplemental illustrated prompts. The licensed bank remains the sole source
// of exam questions. These stable IDs let encrypted turns reopen by language.
const prompts = {
  fa:{
    ...modelPrompts.fa,
    breathing:'چگونه نفس می‌کشیم؟',arm:'چگونه کف دست را می‌چرخانیم؟',
    muscles:'کدام عضلات درگیرند؟',bones:'استخوان‌ها چگونه حرکت می‌کنند؟',
    recall:'از من بپرس',diaphragm:'دیافراگم چیست؟',cells:'بافت پوششی چیست؟',
    arrow:'پیکان به چه چیزی اشاره می‌کند؟',reveal:'نمایش پاسخ',attempt:'پاسخ شما',
    diagram:'پیکان به گنبد زیر ریه‌ها اشاره می‌کند.',
    diaphragmAnswer:'دیافراگم هنگام دم منقبض می‌شود و پایین می‌رود. هنگام بازدم شل می‌شود و بالا می‌آید.',
    cellsAnswer:'بافت پوششی سطح بدن و داخل حفره‌های اندام‌ها را می‌پوشاند.',
  },
  ru: {
    ...modelPrompts.ru,
    breathing: 'Как мы дышим?', arm: 'Как мы поворачиваем ладонь?',
    muscles: 'А какие мышцы работают?', bones: 'А как движутся кости?',
    recall: 'Проверь меня', diaphragm: 'Что такое диафрагма?', cells: 'Что такое эпителий?',
    arrow: 'Что отмечено стрелкой?', reveal: 'Показать ответ', attempt: 'Ваш ответ',
    diagram: 'Стрелка указывает на купол под легкими.',
    diaphragmAnswer: 'Диафрагма. На вдохе она сокращается и опускается, на выдохе расслабляется и поднимается.',
    cellsAnswer: 'Эпителий покрывает поверхность тела и выстилает полости органов.',
  },
  en: {
    ...modelPrompts.en,
    breathing: 'How do we breathe?', arm: 'How do we turn our palm?',
    muscles: 'Which muscles are involved?', bones: 'How do the bones move?',
    recall: 'Quiz me', diaphragm: 'What is the diaphragm?', cells: 'What is epithelium?',
    arrow: 'What does the arrow point to?', reveal: 'Show answer', attempt: 'Your answer',
    diagram: 'An arrow points to the dome below the lungs.',
    diaphragmAnswer: 'The diaphragm. It contracts and moves down as you breathe in, then relaxes and rises as you breathe out.',
    cellsAnswer: 'Epithelium covers the body surface and lines organ cavities.',
  },
  fr: {
    ...modelPrompts.fr,
    breathing: 'Comment respirons-nous ?', arm: 'Comment tourne la paume ?',
    muscles: 'Quels muscles interviennent ?', bones: 'Comment bougent les os ?',
    recall: 'Teste-moi', diaphragm: 'Quel est le rôle du diaphragme ?', cells: 'Qu’est-ce que l’épithélium ?',
    arrow: 'Que désigne la flèche ?', reveal: 'Voir la réponse', attempt: 'Votre réponse',
    diagram: 'La flèche indique la coupole sous les poumons.',
    diaphragmAnswer: 'Le diaphragme. Il se contracte et descend à l’inspiration, puis se relâche et remonte à l’expiration.',
    cellsAnswer: 'L’épithélium recouvre la surface du corps et tapisse les cavités des organes.',
  },
  ar: {
    ...modelPrompts.ar,
    breathing: 'كيف نتنفس؟', arm: 'كيف ندير راحة اليد؟',
    muscles: 'ما العضلات المشاركة؟', bones: 'كيف تتحرك العظام؟',
    recall: 'اختبرني', diaphragm: 'ما وظيفة الحجاب الحاجز؟', cells: 'ما هي الظهارة؟',
    arrow: 'إلى ماذا يشير السهم؟', reveal: 'إظهار الإجابة', attempt: 'إجابتك',
    diagram: 'يشير السهم إلى القبة أسفل الرئتين.',
    diaphragmAnswer: 'الحجاب الحاجز. ينقبض ويهبط عند الشهيق، ثم يرتخي ويرتفع عند الزفير.',
    cellsAnswer: 'تغطي الظهارة سطح الجسم وتبطن تجاويف الأعضاء.',
  },
}

export function lessonCopy(lang) { return prompts[lang] ?? prompts.en }

const keywords = {
  ...modelKeywords,
  breathing: ['вдох','выдох','дыхание','легкие','как дышать','lungs','breathing','poumons','التنفس'],
  arm: ['вращение предплечья','поворот ладони','предплечье','кости','пронация','супинация','покажи кости',
    'forearm','palm','pronation','supination','avant-bras','الساعد'],
  muscles: ['мышцы предплечья','мышцы пронации','forearm muscles','muscles de l’avant-bras','عضلات الساعد'],
  diaphragm: ['диафрагма','diaphragm','diaphragme','الحجاب الحاجز'],
  cells: ['эпителий','epithelium','épithélium','الظهارة'],
}

export function lessonEntries({lang,bank}) {
  const kind=bank?.split('-').includes('anatomy')?'anatomy':bank?.split('-')[0]
  const keys=kind==='anatomy' ? ['breathing','arm','recall','muscles','bones','diaphragm',...threeLessons,'pupil']
    : kind==='histology' ? ['cells','osteon'] : []
  const copy=lessonCopy(lang)
  return keys.map(key=>({
    id:'illustration/'+key,
    q:copy[key],
    shortcuts:true,
    a:copy[key+'Answer'] ?? copy[key],
    terms:[...Object.values(prompts).map(group=>group[key]),...keywords[key] ?? []],
  }))
}

export function lessonOf(message){
  const id=message?.cardId
  return typeof id==='string' && id.startsWith('illustration/') ? id.slice(13) : null
}

export function isArm(lesson) {
  return ['arm','muscles','bones'].includes(lesson)
}

export function relatedLesson(bank,id){
  const key=String(id).split('/').at(-1)
  if(bank?.startsWith('histology'))return key==='1.10'?'osteon':null
  if(!bank?.startsWith('anatomy'))return null
  if(bank.endsWith('/ru')||String(id).includes('/ru/')){
    return ({'2.1':'osteon','2.17':'atlas','2.20':'shoulder','2.21':'elbow','2.24':'hip','2.35':'breathing','3.27':'breathing','6.21':'pupil'})[key]
  }
  return ({'2.1':'osteon','2.19':'atlas','2.22':'shoulder','2.23':'elbow','2.26':'hip','2.38':'breathing','3.29':'breathing','6.27':'pupil'})[key]
}

export function anatomySuggestions(message,lang){
  const t=lessonCopy(lang)
  const kind=lessonOf(message)
  const related=relatedLesson('anatomy',message?.cardId)
  const movement=kind==='muscles'?t.bones:isArm(kind)?t.muscles:t.arm
  const first=t[related]??movement
  return [...new Set([first,movement,t.breathing,t.elbow,t.pupil,t.recall,t.shoulder,t.hip,t.atlas,t.osteon])].filter(q=>q!==message?.title)
}

export function recallMode(message,next,quiz){
  if(lessonOf(message)!=='recall')return
  if(lessonOf(next)==='diaphragm')return 'submitted'
  return message.id===quiz?'question':'revealed'
}
