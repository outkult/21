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
      labels.add(element.closest('.translated-copy') || element)
    }
    const visible=[...labels].filter(node=>{
      const rect=node.getBoundingClientRect()
      return rect.width && rect.height && rect.bottom>0 && rect.top<innerHeight &&
        rect.left<innerWidth && rect.right>0
    })
    for(const label of visible){
      fades.get(label)?.cancel()
      fades.set(label,label.animate([{opacity:.25},{}],{duration:210,easing:'ease-out'}))
    }
  })
  observer.observe(root,{characterData:true,childList:true,subtree:true})
  return ()=>observer.disconnect()
}
