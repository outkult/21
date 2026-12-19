import React,{useId} from 'react'

export function TicketNumber({number}){
  return <svg role="img" aria-label={String(number)} className="ticket-number" viewBox="0 0 48 52">
    <text x="24" y="36" textAnchor="middle" fill="currentColor"
      fontFamily="var(--book)" fontWeight="700" fontSize="36">{number}</text>
    <path d="M9 44Q21 40 39 42Q28 42 10 46Z" fill="var(--topic-accent,var(--pencil))"/>
  </svg>
}

export function Envelope({label}){
  const hatch=useId()
  return <svg className="envelope-art" aria-hidden="true" viewBox="0 0 340 260" stroke="currentColor"
    strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" fill="var(--surface)">
    <defs>
      <pattern id={hatch} width="4" height="4" patternUnits="userSpaceOnUse" patternTransform="rotate(32)">
        <path d="M0 0V4" strokeWidth="1.6"/>
      </pattern>
    </defs>
    <g transform="rotate(-6 170 130)">
      <path d="M43 103L159 22Q169 14 181 22L297 103V222H43Z" fill={'url(#'+hatch+')'}/>
      <g transform="rotate(13 163 127)">
        <rect x="79" y="47" width="177" height="148" rx="4"/>
        <path d="M98 68H147M98 80H211M98 92H228"/>
      </g>
      <g transform="rotate(-4 160 120)">
        <rect x="68" y="57" width="191" height="146" rx="4"/>
        {label?<g>
          <text direction="ltr" x="163" y="112" textAnchor="middle" fontSize={Math.min(50,224/label.length)}
            fontWeight="700" fontFamily="var(--book)" stroke="none" fill="currentColor">{label}</text>
          <path d="M99 126Q147 121 226 124" stroke="var(--pencil)" strokeWidth="3" fill="none"/>
        </g>:<>
        <text direction="ltr" x="91" y="120" fontSize="58" fontWeight="700" fontFamily="var(--book)" stroke="none" fill="currentColor">?</text>
        <path d="M88 128Q105 123 126 126" fill="none" stroke="var(--pencil)" strokeWidth="3"/>
        <path d="M147 88H232M147 101H215M147 114H229" strokeWidth="1.5"/>
        </>}
      </g>
      <path d="M43 103L170 183L297 103V226H43Z"/>
      <path d="M43 226L164 149Q170 145 177 149L297 226Z"/>
      <path d="M47 220L144 157L150 161Z" fill="currentColor" stroke="none"/>
      <path d="M49 232H284" strokeWidth="1"/>
    </g>
  </svg>
}
