let activeSwap

// Capture both rendered states once. Avoid a separate fade per changed row
// or a second animation on top of the incoming language.
export function transitionLanguage(button,commit) {
  activeSwap?.skipTransition()
  if(!document.startViewTransition || matchMedia('(prefers-reduced-motion: reduce)').matches){
    commit()
    return
  }
  const root=document.documentElement
  root.dataset.languageSwap=''
  const controls=[...button.parentElement.querySelectorAll(':scope > button')]
  const positions=controls.map(node=>node.getBoundingClientRect().left)
  const swap=document.startViewTransition(()=>{
    commit()
    if(activeSwap!==swap)return
    for(const node of controls)node.getAnimations().filter(a=>a.id==='language-slide').forEach(a=>a.cancel())
    const offsets=controls.map((node,i)=>positions[i]-node.getBoundingClientRect().left)
    const timing={duration:560,easing:'cubic-bezier(.42,0,.24,1)'}
    controls.forEach((node,i)=>{
      if(offsets[i])node.animate([{translate:offsets[i]+'px 0'},{translate:'0px 0'}],{...timing,id:'language-slide'})
    })
    button.animate([{scale:1},{scale:.91},{scale:1}],timing)
  })
  activeSwap=swap
  const finish=()=>{
    if(activeSwap!==swap)return
    activeSwap=undefined
    delete root.dataset.languageSwap
  }
  swap.finished.then(finish,finish)
}

// React changes existing text nodes in place. Animate the smallest visible
// label once per commit without remounting controls or moving focus.
export function observeText(root) {
  const reduced=matchMedia('(prefers-reduced-motion: reduce)')
  const fades=new WeakMap()
  const observer=new MutationObserver(records=>{
    if(reduced.matches)return
    const labels=new Set()
    for(const {type,target,addedNodes,removedNodes} of records){
      const element=type==='characterData' ? target.parentElement : target
      if(!element?.isConnected || !element.animate)continue
      if(type==='childList' && (!addedNodes.length ||
        ![...addedNodes,...removedNodes].some(node=>node.nodeType===3)))continue
      if(element.closest('svg,textarea,input,select,[contenteditable],[hidden],[inert],[role="timer"],.review-count'))continue
      if(activeSwap && !element.closest('.reader-nav,.subject-menu'))continue
      labels.add(element.closest('.translated-copy') || element)
    }
    const visible=[...labels].filter(node=>{
      const rect=node.getBoundingClientRect()
      return rect.width && rect.height && rect.bottom>0 && rect.top<innerHeight &&
        rect.left<innerWidth && rect.right>0
    })
    for(const label of visible){
      fades.get(label)?.cancel()
      fades.set(label,label.animate([{opacity:.5},{}],{duration:460,easing:'ease-in-out'}))
    }
  })
  observer.observe(root,{characterData:true,childList:true,subtree:true})
  return ()=>observer.disconnect()
}
