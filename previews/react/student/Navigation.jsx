import React from 'react'
import {GlassTabBar} from './glass-tab-bar'

const labels={
  ru:['Учеба','Экзамен','Расписание'],
  en:['Study','Exam','Schedule'],
  fr:['Étude','Examen','Calendrier'],
  fa:['مطالعه','آزمون','برنامه'],
  ar:['الدراسة','الامتحان','الجدول'],
}
// A single drawing per tab keeps the silhouette and details fixed on selection.
export function TabIcon({index}){
  return <svg aria-hidden="true" viewBox="0 0 28 28" stroke="currentColor" strokeWidth="1.85"
    fill="var(--icon-fill)" strokeLinecap="round" strokeLinejoin="round">
    {index===0?<g>
      <path d="M14 7Q9 3 2 5V23Q9 21 14 25Q19 21 26 23V5Q19 3 14 7Z"/>
      <path d="M14 7V25" stroke="var(--icon-detail)"/>
    </g>:index===1?<g transform="rotate(-14 14 14)">
      <path d="M2.5 6H25.5V11A3 3 0 0 0 25.5 17V22H2.5V17A3 3 0 0 0 2.5 11Z"/>
      <path d="M17.5 8v1.6m0 3.6v1.6m0 3.6V20" stroke="var(--icon-detail)"/>
    </g>:<g>
      <rect x="3" y="5.5" width="22" height="19.5" rx="4"/>
      <path d="M8.5 3V7M19.5 3V7"/>
      <path d="M4 11H24M8.5 15.5h.3m5.1 0h.3m5.1 0h.3M8.5 20h.3m5.1 0h.3" stroke="var(--icon-detail)"/>
    </g>}
  </svg>
}

export function tabLabels(lang){
  return labels[lang].map(label=>label.toLocaleLowerCase(lang))
}

export default function Navigation({lang,tab,onSelect,...props}){
  const tabs=tabLabels(lang).map((label,i)=>({
    id:String(i),label,
    icon:<TabIcon index={i}/>
  }))
  return <GlassTabBar {...props} tabs={tabs} value={String(tab)} rtl={lang==='ar'||lang==='fa'}
    onChange={id=>onSelect(Number(id))}/>
}
