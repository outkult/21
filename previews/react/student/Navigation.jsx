import React from 'react'
import {GlassTabBar} from './glass-tab-bar'

const labels={
  ru:['Учеба','Экзамен','Расписание'],
  en:['Study','Exam','Schedule'],
  fr:['Étude','Examen','Calendrier'],
  fa:['مطالعه','آزمون','برنامه'],
  ar:['الدراسة','الامتحان','الجدول'],
}
const icons=[
  ['M14 7Q8 2 1 5V23Q8 20 14 25Q20 20 27 23V5Q20 2 14 7V25',
    'M13.2 6.1C10 3.1 4.5 2.8 1 4.5Q0 4.9 0 6V23Q0 24.4 1.4 24C5.3 22.1 10 22.9 13.2 25.6ZM14.8 6.1C18 3.1 23.5 2.8 27 4.5Q28 4.9 28 6V23Q28 24.4 26.6 24C22.7 22.1 18 22.9 14.8 25.6Z'],
  ['M2 8L23 3L24 8Q19 11 26 15L27 20L6 25L5 20Q10 16 3 13Z',
    'M1 7.3L23.6 2L25.1 8.5C21.1 9.5 22.5 14.8 26.4 14L28 20.6L5.1 26L3.5 19.4C7.4 18.5 6.2 13.1 2.4 14ZM16 5.6L16.7 8.6L18.2 8.2L17.5 5.2ZM17.2 10.6L17.9 13.6L19.4 13.2L18.7 10.2ZM18.4 15.6L19.1 18.6L20.6 18.2L19.9 15.2ZM19.6 20.6L20 22.2L21.5 21.8L21.1 20.2Z'],
  ['M4 5H24Q26 5 26 7V24Q26 26 24 26H4Q2 26 2 24V7Q2 5 4 5ZM2 11H26M8 2V8M20 2V8',
    'M1 8Q1 4 5 4H7V2Q8 0 9 2V4H19V2Q20 0 21 2V4H23Q27 4 27 8V23Q27 27 23 27H5Q1 27 1 23ZM3 9V11H25V9ZM6 14V17H9V14ZM12.5 14V17H15.5V14ZM19 14V17H22V14ZM6 20V23H9V20ZM12.5 20V23H15.5V20Z'],
]

export default function Navigation({lang,tab,onSelect,...props}){
  const tabs=labels[lang].map((label,i)=>({
    id:String(i),label,
    icon:<svg aria-hidden="true" viewBox="0 0 28 28" fillRule="evenodd" strokeLinecap="round" strokeLinejoin="round">
      <path d={icons[i][0]} fill="none" stroke="currentColor" strokeWidth="2"/>
      <path d={icons[i][1]} fill="currentColor"/>
    </svg>
  }))
  return <GlassTabBar {...props} tabs={tabs} value={String(tab)} rtl={lang==='ar'||lang==='fa'}
    onChange={id=>onSelect(Number(id))}/>
}
