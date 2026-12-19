import {createContext,useContext,useLayoutEffect,useRef,useState} from 'react'
import {useReducedMotion} from 'motion/react'

export const Paged=createContext(false)

// Keep the outgoing panel in its grid cell just long enough to recede.
// Activity (focus, timers, canvas work) still belongs to the selected tab.
export default function useScreen(ref,active,step){
  const paged=useContext(Paged)
  const [present,setPresent]=useState(active)
  const reduced=useReducedMotion()
  const last=useRef(false)
  const visibleStep=active?step:null
  useLayoutEffect(()=>{
    const panel=ref.current
    if(!panel)return
    if(!active && !last.current){setPresent(false);return}
    const previous=last.current
    last.current=active
    // The pager owns tab travel. Only animate a new round within a visible page.
    if(paged && (!active || !previous))return
    const layer=panel.matches('.chat')?panel.querySelector('.turns'):panel
    if(reduced || !layer?.animate){
      if(!paged)setPresent(active)
      return
    }
    const incoming=active && !previous
    // Keep the viewport fixed. A returning card can extend above its visible area.
    const target=layer.querySelector(':scope > .reader-card')??layer
    const scrolled=incoming && layer.scrollTop>0
    if(active&&!paged)setPresent(true)
    const from={opacity:0,transform:scrolled?'scaleX(.97)':'translateY(30px) scale(.97)'}
    const rest={opacity:1,transform:'none'}
    const away={opacity:0,transform:layer.scrollTop>0?'scaleX(.98)':'translateY(-10px) scale(.98)'}
    const animation=target.animate(active?[from,rest]:[rest,away],{
      duration:active?480:145,
      delay:incoming && previous===false ? 85 : 0,
      easing:active?'cubic-bezier(.22,.7,.25,1)':'ease-out',
      fill:'both'
    })
    animation.onfinish=()=>{
      if(active)animation.cancel()
      else setPresent(false)
    }
    return ()=>{
      animation.onfinish=null
      animation.cancel()
    }
  },[ref,active,visibleStep,reduced,paged])
  return {ref,hidden:!paged&&!active&&!present,inert:!active,'aria-hidden':!active||undefined}
}
