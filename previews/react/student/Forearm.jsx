import React, {useState} from 'react'
import Arm from '../paper/Arm.jsx'
import './forearm.css'

const copy={
  fa:{
    ends:['سوپیناسیون','پروناسیون'],middle:'خنثی',control:'چرخش ساعد',
    image:'ساعد با کف دست رو به بالا در سمت چپ و مدل چرخان در سمت راست',
    error:'مدل بارگذاری نشد.',retry:'تلاش دوباره',unsupported:'این مدل به WebGL 2 نیاز دارد.',
    bones:['در سوپیناسیون استخوان زند زبرین به کنار زند زیرین بازمی‌گردد.',
      'در وضعیت خنثی شست مانند حالت دست دادن رو به بالاست.',
      'در پروناسیون زند زبرین همراه دست دور زند زیرین می‌چرخد.'],
    muscles:['عضلات سوپیناتور و دوسر بازویی کف دست را به بالا می‌چرخانند.',
      'عضلات پروناتور کف دست را به پایین و سوپیناتور و دوسر بازویی آن را به بالا می‌چرخانند.',
      'پروناتور گرد و پروناتور مربع کف دست را به پایین می‌چرخانند.'],
  },
  ru:{
    ends:['супинация','пронация'], middle:'нейтральное положение', control:'Поворот предплечья',
    image:'Слева предплечье в супинации, справа — модель поворота',
    error:'Не удалось загрузить модель.', retry:'Повторить', unsupported:'Для модели нужен WebGL 2.',
    bones:['При супинации лучевая кость возвращается в положение рядом с локтевой.',
      'В среднем положении большой палец направлен вверх, как при рукопожатии.',
      'При пронации лучевая кость поворачивается вокруг локтевой вместе с кистью.'],
    muscles:['Предплечье поворачивают супинатор и двуглавая мышца плеча.',
      'Пронаторы поворачивают ладонь вниз, а супинатор и бицепс — вверх.',
      'За пронацию отвечают круглый и квадратный пронаторы.'],
  },
  en:{
    ends:['supination','pronation'], middle:'neutral', control:'Forearm rotation',
    image:'Supinated forearm on the left and a rotating model on the right',
    error:'Could not load the model.', retry:'Retry', unsupported:'This model requires WebGL 2.',
    bones:['In supination, the radius moves back alongside the ulna.',
      'In the neutral position the thumb points up, as in a handshake.',
      'In pronation, the radius rotates around the ulna with the hand.'],
    muscles:['The supinator and biceps brachii turn the palm up.',
      'The pronators turn the palm down. The supinator and biceps turn it up.',
      'Pronator teres and pronator quadratus turn the palm down.'],
  },
  fr:{
    ends:['supination','pronation'], middle:'position neutre', control:'Rotation de l’avant-bras',
    image:'À gauche, avant-bras en supination. À droite, modèle en rotation.',
    error:'Impossible de charger le modèle.', retry:'Réessayer', unsupported:'Ce modèle nécessite WebGL 2.',
    bones:['En supination, le radius revient le long de l’ulna.',
      'En position neutre, le pouce pointe vers le haut, comme pour une poignée de main.',
      'En pronation, le radius tourne autour de l’ulna avec la main.'],
    muscles:['Le supinateur et le biceps brachial tournent la paume vers le haut.',
      'Les pronateurs tournent la paume vers le bas, le supinateur et le biceps vers le haut.',
      'Le rond pronateur et le carré pronateur assurent la pronation.'],
  },
  ar:{
    ends:['الاستلقاء','الكب'], middle:'الوضع المحايد', control:'دوران الساعد',
    image:'الساعد في وضع الاستلقاء يسارا ونموذج الدوران يمينا',
    error:'تعذر تحميل النموذج.', retry:'إعادة المحاولة', unsupported:'يتطلب النموذج WebGL 2.',
    bones:['عند الاستلقاء تعود الكعبرة إلى جانب الزند.',
      'في الوضع المحايد يتجه الإبهام إلى الأعلى كما في المصافحة.',
      'عند الكب تدور الكعبرة حول الزند مع اليد.'],
    muscles:['تدير العضلة المستلقية والعضلة ذات الرأسين العضدية راحة اليد إلى الأعلى.',
      'تدير العضلات الكابة الراحة إلى الأسفل، والمستلقية وذات الرأسين إلى الأعلى.',
      'تعمل العضلتان الكابة المدورة والكابة المربعة على كب الساعد.'],
  },
}

export default function Forearm({lang, muscles, position, rotate, active=true}){
  const t=copy[lang]
  const phase=position<.95?0:position>1.05?2:1
  const [attempt,setAttempt]=useState(0)
  const caption=phase===1?t.middle:t.ends[phase/2]
  return <div className="forearm" data-angle={phase}>
    <Arm key={attempt} position={position} muscles={muscles} rotate={rotate}
      labels={t} active={active} retry={()=>setAttempt(n=>n+1)}/>
    <div className="scale">
      <button type="button" onClick={()=>rotate(0)} aria-pressed={position===0}>{t.ends[0]}</button>
      <input type="range" aria-label={t.control} min="0" max="2" step="any"
        value={position} aria-valuetext={caption+' '+Math.round(Math.abs(position-1)*80)+'°'}
        onChange={e=>rotate(e.target.valueAsNumber)}/>
      <button type="button" onClick={()=>rotate(2)} aria-pressed={position===2}>{t.ends[1]}</button>
    </div>
    <p className="explanation" aria-live="polite">{(muscles?t.muscles:t.bones)[phase]}</p>
  </div>
}
