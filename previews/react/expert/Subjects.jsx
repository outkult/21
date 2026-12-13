import {activeCatalog} from '../catalog.js'
import {AnimatePresence,motion,useIsPresent,useReducedMotion} from 'motion/react'
import {isRTL} from './languages'
import {programWheelGesture} from './wheel.js'
import React,{useEffect,useId,useLayoutEffect,useRef,useState} from 'react'

const titles={
  'anatomy-year2-2026':{en:'Anatomy',fa:'کالبدشناسی',ru:'Анатомия',fr:'Anatomie',ar:'علم التشريح'},
  'histology-year2-2026':{en:'Histology',fa:'بافت‌شناسی',ru:'Гистология',fr:'Histologie',ar:'علم الأنسجة'},
}

const yearLabels={
  ru:['курс',n=>n+' курс'],
  en:['year',n=>'Year '+n],
  fr:['année',n=>n+(n===1?'re':'e')+' année'],
  ar:['السنة',n=>'السنة '+new Intl.NumberFormat('ar').format(n)],
  fa:['سال',n=>'سال '+new Intl.NumberFormat('fa').format(n)],
}

const programs={
  'Лечебное дело':{years:6,en:'Medicine',fr:'Médecine',ar:'الطب البشري',fa:'پزشکی'},
  'Педиатрия':{years:6,en:'Pediatrics',fr:'Pédiatrie',ar:'طب الأطفال',fa:'پزشکی کودکان'},
  'Стоматология':{years:5,en:'Dentistry',fr:'Odontologie',ar:'طب الأسنان',fa:'دندان‌پزشکی'},
  'Фармация':{years:5,en:'Pharmacy',fr:'Pharmacie',ar:'الصيدلة',fa:'داروسازی'}
}
const programLabels={ru:'специальность',en:'program',fr:'filière',ar:'التخصص',fa:'رشته'}
export function programTitle(program,lang){return programs[program]?.[lang]??program}
const sessionLabels={
  ru:['Зимняя сессия','Летняя сессия'],
  en:['Winter session','Summer session'],
  fr:['Session d’hiver','Session d’été'],
  ar:['امتحانات الشتاء','امتحانات الصيف'],
  fa:['امتحانات زمستان','امتحانات تابستان']
}
const seasonNames={ru:['зима','лето'],en:['winter','summer'],fr:['hiver','été'],ar:['الشتاء','الصيف'],fa:['زمستان','تابستان']}
const subjectLabels={ru:'предмет',en:'subject',fr:'matière',ar:'المادة',fa:'درس'}
const legacyCatalog=[
  {program:'Лечебное дело',year:2,semester:3,course:'anatomy',status:'ready',reader_course:'anatomy-year2-2026'},
  {program:'Стоматология',year:2,semester:3,course:'histology',status:'ready',reader_course:'histology-year2-2026'}
]

function ProgramSlider({names,program,lang,onChange}){
  const track=useRef(null)
  const index=names.indexOf(program)
  const count=names.length
  const direction=isRTL(lang) ? -1 : 1
  const label=programLabels[lang]
  const dragging=useRef(null)
  const destination=useRef(null)
  const wrap=index=>(index+count)%count
  const currentSlot=()=>{
    const viewport=track.current
    return Math.round(Math.abs(viewport.scrollLeft)/viewport.clientWidth)
  }
  function center(slot,behavior){
    const viewport=track.current
    viewport.scrollTo({left:direction*slot*viewport.clientWidth,behavior})
  }
  useLayoutEffect(()=>{
    const viewport=track.current
    const resize=()=>{
      destination.current=null
      center(count+index,'instant')
    }
    resize()
    const observer=new ResizeObserver(resize)
    observer.observe(viewport)
    return ()=>observer.disconnect()
  },[direction,count,index])
  function move(step){
    if(count<2)return
    let slot=(destination.current ?? currentSlot())+step
    if(slot<0 || slot>=count*3){
      const base=count+wrap(slot-step)
      center(base,'instant')
      slot=base+step
    }
    destination.current=slot
    center(slot,wheelBehavior())
  }
  useEffect(()=>{
    const viewport=track.current
    const onWheel=programWheelGesture(()=>viewport.clientWidth,step=>move(step*direction))
    viewport.addEventListener('wheel',onWheel,{passive:false})
    return ()=>viewport.removeEventListener('wheel',onWheel)
  },[count,direction])
  function settle(){
    if(!track.current.clientWidth)return
    destination.current=null
    const slot=currentSlot()
    const active=wrap(slot)
    if(slot!==count+active)center(count+active,'instant')
    if(active!==index)onChange(names[active])
  }
  const adjacent=step=>{
    const name=names[wrap(index+step)]
    return programs[name][lang] ?? name
  }
  return <div className="subject-program-slider" role="group" aria-label={label}>
    <button className="subject-program-step" type="button" disabled={count<2}
      aria-label={adjacent(-1)} onClick={()=>move(-1)}>
      <SubjectChevron/>
    </button>
    <div className="subject-program-track" ref={track} tabIndex={0} aria-label={label}
      onScrollEnd={settle}
      onKeyDown={event=>{
        const step=event.key==='ArrowRight' ? direction : event.key==='ArrowLeft' ? -direction : 0
        if(step){event.preventDefault();move(step)}
      }}
      onPointerDown={event=>{
        if(event.pointerType!=='mouse' || event.button!==0)return
        dragging.current=event.clientX
        event.currentTarget.setPointerCapture(event.pointerId)
      }}
      onPointerUp={event=>{
        if(dragging.current===null)return
        const distance=(event.clientX-dragging.current)*direction
        dragging.current=null
        if(Math.abs(distance)>=24)move(distance<0 ? 1 : -1)
      }}
      onLostPointerCapture={()=>{dragging.current=null}}>
      {[...names,...names,...names].map((name,slot)=><span key={slot} aria-hidden={slot!==count+index || undefined}>
        <bdi>{programs[name][lang] ?? name}</bdi>
      </span>)}
    </div>
    <button className="subject-program-step subject-program-next" type="button" disabled={count<2}
      aria-label={adjacent(1)} onClick={()=>move(1)}>
      <SubjectChevron/>
    </button>
  </div>
}

function SeasonIcon({winter,label}){
  return <svg className="subject-season-icon" width="16" height="16" viewBox="0 0 16 16" fill="none"
    stroke="currentColor" strokeWidth="1.25" strokeLinecap="round" strokeLinejoin="round" role="img" aria-label={label}>
    {winter
      ? <path d="M8 1.8v12.4M2.6 4.9l10.8 6.2m0-6.2L2.6 11.1M6.3 2.8 8 4.5l1.7-1.7m-3.4 10.4L8 11.5l1.7 1.7"/>
      : <><circle cx="8" cy="8" r="3"/><path d="M8 1.5v1.3m0 10.4v1.3M1.5 8h1.3m10.4 0h1.3M3.4 3.4l.9.9m7.4 7.4.9.9m0-9.2-.9.9m-7.4 7.4-.9.9"/></>}
  </svg>
}

function center(track,index,behavior='instant'){
  const option=track.querySelectorAll('[role=option]')[index]
  if(option)track.scrollTo({top:option.offsetTop+(option.offsetHeight-track.clientHeight)/2,behavior})
}

const wheelBehavior=()=>matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'

function CatalogWheel({options,label,initial,onChoose,examList=false,explicitSelection=false}){
  const id=useId()
  const track=useRef(null)
  const input=useRef(false)
  const [selected,setSelected]=useState(initial)
  function centeredOption(){
    const node=track.current
    const middle=node.scrollTop+node.clientHeight/2
    let closest=-1
    let distance=Infinity
    for(const [index,option] of [...node.querySelectorAll('[role=option]')].entries()){
      const delta=Math.abs(option.offsetTop+option.offsetHeight/2-middle)
      if(delta>=distance)break
      closest=index
      distance=delta
    }
    return closest
  }
  useLayoutEffect(()=>{
    if(options.length)center(track.current,initial)
  },[])
  function choose(index,commit=true){
    const option=options[index]
    if(!option || option.disabled)return
    input.current=false
    setSelected(index)
    center(track.current,index,wheelBehavior())
    if(commit)onChoose(option)
  }
  return <div className={examList ? "subject-track subject-track-exams" : "subject-track"}>
    <div className="subject-wheel" ref={track} role="listbox" aria-label={label}
      aria-activedescendant={options[selected] ? id+selected : undefined} tabIndex={0}
      onWheel={()=>{input.current=true}} onPointerDown={()=>{input.current=true}}
      onScroll={()=>setSelected(centeredOption())}
      onScrollEnd={()=>{
        const option=options[centeredOption()]
        if(!explicitSelection && input.current && option && !option.disabled)onChoose(option)
        input.current=false
      }}
      onKeyDown={event=>{
        if(explicitSelection && (event.key==='Enter' || event.key===' ')){
          event.preventDefault()
          choose(selected)
          return
        }
        const step=event.key==='ArrowDown' ? 1 : event.key==='ArrowUp' ? -1 : 0
        if(!step)return
        event.preventDefault()
        let next=selected+step
        while(options[next]?.disabled)next+=step
        if(options[next])choose(next,!explicitSelection)
      }}>
      {options.map((option,i)=><React.Fragment key={option.id}>
        {examList && option.term!==options[i-1]?.term && <div className="subject-wheel-season" aria-hidden="true">
          <span>{option.season}</span>
          <SeasonIcon winter={option.winter} label={option.sessionLabel}/>
        </div>}
        <div id={id+i} role="option" aria-label={examList ? [option.label,option.cohort,option.sessionLabel].filter(Boolean).join(' · ') : undefined}
          aria-selected={selected===i && !option.disabled} aria-disabled={option.disabled || undefined}
          onClick={()=>choose(i)}>
          <span className="subject-option-copy"><ExamOptionName option={option}/></span>
        </div>
      </React.Fragment>)}
    </div>
  </div>
}

const cohortSuffix=/ \(\d{4}\/\d{2}\)$/

function ExamOptionName({option}){
  return <>
    <bdi title={option.label}>{option.label}</bdi>
    {option.cohort && <bdi className="subject-cohort" dir="ltr">{option.cohort}</bdi>}
  </>
}

const examRollMotion={
  enter:direction=>({y:direction*16,opacity:0}),
  centered:{y:0,opacity:1},
  exit:direction=>({y:-direction*12,opacity:0}),
}

function SlidingExamWheel({direction,onChoose,...wheel}){
  const present=useIsPresent()
  const reduced=useReducedMotion()
  return <motion.div className="subject-exam-layer" inert={!present} aria-hidden={!present || undefined}
    variants={examRollMotion} custom={direction} initial={reduced ? false : 'enter'} animate="centered" exit="exit"
    transition={{duration:reduced ? 0 : .34,ease:[.22,.7,.25,1]}}>
    <CatalogWheel {...wheel} onChoose={option=>{if(present)onChoose(option)}} examList/>
  </motion.div>
}

function ExamCatalog({catalog,exam,lang,onSelect,layout,explicitSelection}){
  const entries=catalog.length ? activeCatalog(catalog) : legacyCatalog
  const names=catalog.length ? Object.keys(programs).filter(name=>!explicitSelection || entries.some(row=>row.program===name))
    : entries.map(row=>row.program)
  const yearsFor=name=>{
    const active=new Set(entries.filter(row=>row.program===name).map(row=>row.year))
    if(explicitSelection)return [...active].sort((a,b)=>a-b)
    const listed=new Set(catalog.filter(row=>row.program===name).map(row=>row.year))
    return Array.from({length:programs[name].years},(_,index)=>index+1)
      .filter(year=>!listed.has(year) || active.has(year))
  }
  const current=entries.find(row=>row.status==='ready' && row.reader_course===exam)
  const [program,setProgram]=useState(current?.program ?? names[0])
  const [year,setYear]=useState(current?.year ?? (explicitSelection ? yearsFor(names[0])[0] : 2))
  const [rollDirection,setRollDirection]=useState(1)
  const [yearLabel,formatYear]=yearLabels[lang]
  const number=new Intl.NumberFormat(lang)
  const visibleRows=entries.filter(row=>row.program===program && row.year===year)
  const exams=visibleRows.map(row=>{
    const term=(row.semester+1)%2
    const name=row.subject?.replace(cohortSuffix,'')
    const hasSibling=name && visibleRows.some(other=>other!==row && other.semester===row.semester &&
      other.subject?.replace(cohortSuffix,'')===name)
    const endYear=row.intake+row.year
    const cohort=hasSibling || cohortSuffix.test(row.subject ?? '') ? (endYear-1)+'/'+String(endYear%100).padStart(2,'0') : null
    return {
      id:JSON.stringify([row.semester,row.course,row.intake]),
      label:(row.titles?.[lang] ?? titles[row.reader_course]?.[lang] ?? row.subject).replace(cohortSuffix,''),
      term,winter:term===0,season:seasonNames[lang][term],sessionLabel:sessionLabels[lang][term],
      cohort,disabled:row.status!=='ready' || !row.reader_course,
      exam:row.reader_course
    }
  }).sort((a,b)=>a.term-b.term)
  const years=yearsFor(program)
  const chooseExam=entry=>{if(explicitSelection || entry.exam!==exam)onSelect(entry.exam)}
  const chooseYear=next=>{
    if(next===year)return
    setRollDirection(next>year ? 1 : -1)
    setYear(next)
  }
  const chooseProgram=name=>{
    setRollDirection(names.indexOf(name)>names.indexOf(program) ? 1 : -1)
    const availableYears=yearsFor(name)
    const nextYear=availableYears.includes(year) ? year : explicitSelection ? availableYears[0] : availableYears.at(-1)
    setProgram(name)
    setYear(nextYear)
    const ready=entries.filter(row=>row.program===name && row.year===nextYear && row.status==='ready' && row.reader_course)
    if(!explicitSelection && !ready.some(row=>row.reader_course===exam) && ready.length)onSelect(ready[0].reader_course)
  }
  return <>
    <div className="subject-controls">
      <ProgramSlider names={names} program={program} lang={lang} onChange={chooseProgram}/>
      {layout==='list' && catalog.length>0 && <div className="subject-years" role="group" aria-label={yearLabel}>
        <span aria-hidden="true">{yearLabel}</span>
        {years.map(value=><button key={value} type="button" aria-label={formatYear(value)}
          aria-pressed={year===value} onClick={()=>chooseYear(value)}>{number.format(value)}</button>)}
      </div>}
    </div>
    {layout==='rolls' ? <div className="subject-wheels">
      <CatalogWheel key={program} options={years.map(value=>({
        id:value,label:formatYear(value),disabled:!catalog.length && value!==2
      }))} label={yearLabel} initial={years.indexOf(year)} onChoose={option=>chooseYear(option.id)}/>
      <div className="subject-exam-stack">
        <AnimatePresence initial={false} custom={rollDirection}>
          <SlidingExamWheel key={program+year} direction={rollDirection} options={exams} label={subjectLabels[lang]} explicitSelection={explicitSelection}
            initial={Math.max(0,exams.findIndex(option=>option.exam===exam))} onChoose={chooseExam}/>
        </AnimatePresence>
      </div>
    </div> : <div key={program+year} className="subject-exams">
      {sessionLabels[lang].map((session,index)=>{
        const rows=exams.filter(row=>row.term===index)
        if(!rows.length)return null
        return <section className="subject-session" key={session} aria-label={session}>
          {rows.map(row=>{
            const selected=!row.disabled && row.exam===exam
            return <button className="subject-exam" type="button" key={row.id}
              disabled={row.disabled} aria-current={selected ? 'true' : undefined}
              onClick={()=>chooseExam(row)}>
              <SeasonIcon winter={row.winter} label={row.sessionLabel}/>
              <ExamOptionName option={row}/>
              {selected && <svg aria-hidden="true" width="16" height="16" viewBox="0 0 16 16" fill="none"
                stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"><path d="m3.5 8 3 3L12.5 5"/></svg>}
            </button>
          })}
        </section>
      })}
    </div>}
  </>
}

export function SubjectChevron(){
  return <svg aria-hidden="true" viewBox="0 0 16 16" fill="none" stroke="currentColor"
    strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d="m4 6.5 4 4 4-4"/></svg>
}
export default function Subjects({exam,lang,onSelect,open,setOpen,label,children,catalog,inComposer=false,disabled=false}){
  const id=useId()
  const trigger=useRef(null)
  const menu=useRef(null)
  const openedFrom=useRef(null)
  const [opening,setOpening]=useState(0)
  const rtl=isRTL(lang)
  const preview=!import.meta.env.VITE_READER_API_ORIGIN && ['127.0.0.1','localhost'].includes(location.hostname)
  const params=new URLSearchParams(location.search)
  const layout=preview && params.get('picker')==='list' ? 'list' : 'rolls'
  const backdrop=useRef(null)
  useLayoutEffect(()=>{
    if(!open || inComposer)return
    const header=trigger.current.closest('header')
    const shade=backdrop.current
    const sizeBackdrop=()=>{
      const edge=Math.max(0,header.getBoundingClientRect().bottom)+'px'
      shade.style.setProperty('--subject-header-edge',edge)
      menu.current?.style.setProperty('--subject-header-edge',edge)
    }
    const onKey=event=>{
      if(event.key!=='Escape' || event.defaultPrevented)return
      event.preventDefault()
      menu.current.close()
      trigger.current.focus({preventScroll:true})
    }
    const preventScroll=event=>event.preventDefault()
    const observer=new ResizeObserver(sizeBackdrop)
    observer.observe(header)
    sizeBackdrop()
    document.addEventListener('keydown',onKey)
    shade.addEventListener('wheel',preventScroll,{passive:false})
    return ()=>{
      observer.disconnect()
      document.removeEventListener('keydown',onKey)
      shade.removeEventListener('wheel',preventScroll)
    }
  },[open,inComposer])
  function show(){
    openedFrom.current={exam,top:window.scrollY}
    if(inComposer)menu.current.showModal()
    else menu.current.show()
    setOpening(n=>n+1)
    setOpen(true)
    if(!inComposer)window.scrollTo({top:openedFrom.current.top,behavior:'instant'})
  }
  function close(){
    setOpen(false)
    if(!inComposer && openedFrom.current?.exam===exam)window.scrollTo({top:openedFrom.current.top,behavior:'instant'})
  }
  function select(exam){
    if(inComposer)menu.current.close()
    onSelect(exam)
  }
  return <span className="subject-heading-control">
    <button className="subject-picker" type="button" ref={trigger} aria-haspopup="dialog"
      aria-expanded={open} aria-controls={id} aria-label={label} disabled={disabled} onClick={show}>
      {children}
    </button>
    <dialog ref={menu} id={id} dir={rtl?'rtl':'ltr'} className="subject-menu" data-layout={layout}
      data-origin={inComposer?'composer':undefined} aria-label={titles[exam]?.[lang] ?? label} onClose={close}
      onClick={event=>{if(inComposer && event.target===menu.current)menu.current.close()}}>
      <div className="subject-menu-scroll">
        <ExamCatalog key={opening+':'+Boolean(catalog.length)} catalog={catalog} exam={exam} lang={lang}
          onSelect={select} layout={layout} explicitSelection={inComposer}/>
        {preview && params.has('compare') && <a className="subject-compare" href={'?picker='+(layout==='rolls'?'list':'rolls')}
          target="_blank" rel="opener">{layout==='rolls'?'List':'Rolls'}</a>}
      </div>
    </dialog>
    {!inComposer && <span ref={backdrop} className="subject-backdrop" aria-hidden="true" onClick={()=>menu.current.close()}/>}
  </span>
}
