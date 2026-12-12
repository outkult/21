import {useLayoutEffect,useRef,useState} from 'react'
import {useReducedMotion} from 'motion/react'

// Keep the outgoing panel in its grid cell just long enough to recede.
// Activity (focus, timers, canvas work) still belongs to the selected tab.
export default function useScreen(ref,active,step){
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
    const layer=panel.matches('.chat')?panel.querySelector('.turns'):panel
    if(reduced || !layer?.animate){
      setPresent(active)
      return
    }
    const incoming=active && !previous
    const target=incoming || !active ? layer : layer.querySelector('.reader-card')??layer
    if(active)setPresent(true)
    const from={opacity:0,transform:'translateY(30px) scale(.97)'}
    const rest={opacity:1,transform:'none'}
    const away={opacity:0,transform:'translateY(-10px) scale(.98)'}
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
  },[ref,active,visibleStep,reduced])
  return {ref,hidden:!active&&!present,inert:!active}
}
