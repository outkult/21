const key='21.study.started'
let started=false

export function needsIntro(){
  if(started)return false
  try{return localStorage.getItem(key)!=='1'}catch{return true}
}

export function finishIntro(){
  started=true
  try{localStorage.setItem(key,'1')}catch{/* Keep this session usable without storage. */}
}

export const introCopy={
  ru:['как это работает',
    'Сверьтесь с ответом и выберите «знаю» или «повторить».',
    'Вытяните билет и ответьте на три вопроса за 20 минут.',
    'Выберите группу, чтобы увидеть даты экзаменов.',
    'начать'],
  en:['how it works',
    'Check your answer, then choose “got it” or “review again”.',
    'Draw a ticket and answer three questions in 20 minutes.',
    'Choose your group to see your exam dates.',
    'start'],
  fr:['comment ça marche',
    'Lisez la question et la réponse puis choisissez « acquis » ou « à revoir ».',
    'Tirez un sujet et répondez à trois questions en 20 minutes.',
    'Choisissez votre groupe pour voir les dates des examens.',
    'commencer'],
  ar:['كيف تدرس؟',
    'اقرأ السؤال والإجابة واختر «أعرفها» أو «أراجعها».',
    'اسحب بطاقة وأجب عن ثلاثة أسئلة في ٢٠ دقيقة.',
    'اختر مجموعتك لعرض مواعيد الامتحانات.',
    'ابدأ'],
  fa:['چطور مطالعه کنم؟',
    'پرسش و پاسخ را بخوان و «بلدم» یا «نیاز به مرور» را انتخاب کن.',
    'یک برگه بردار و در ۲۰ دقیقه به سه سوال پاسخ بده.',
    'برای دیدن تاریخ امتحان‌ها گروه خود را انتخاب کن.',
    'شروع'],
}
