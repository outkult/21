// Wheel events carry deltas, including momentum, but no finger-up event.
// Assign the whole burst one owner so axis noise cannot restart a card turn.
export function wheelGesture(getCard){
  let mode='pending', dx=0, dy=0, gesture, owner, timer, lastTime=-Infinity
  let peak=0, slowing=0, previous=0

  function clear(){
    clearTimeout(timer)
    mode='pending'
    dx=dy=peak=slowing=previous=0
    gesture=owner=null
  }
  function finish(){
    if(mode==='card' && getCard()?.id===owner) getCard().endPan(gesture)
    clear()
  }
  function wheel(event){
    const gap=event.timeStamp-lastTime
    lastTime=event.timeStamp
    if(mode==='scroll' && gap<=120) return
    if(gap>120) finish()
    const card=getCard()
    if(!card || (card.disabled && mode!=='tail') || event.ctrlKey || event.metaKey ||
       (mode==='pending' && event.target.closest('.review-actions,.review-bar,input,textarea')) ||
       (globalThis.visualViewport && globalThis.visualViewport.scale!==1)) return

    const unit=event.deltaMode===1 ? 16 : event.deltaMode===2 ? window.innerHeight : 1
    const shifted=event.shiftKey && !event.deltaX
    const x=(shifted ? event.deltaY : event.deltaX)*unit
    dx-=x
    dy-=(shifted ? 0 : event.deltaY)*unit

    if(mode==='pending'){
      if(!event.cancelable || (dy!==0 && Math.abs(dx)<=Math.abs(dy)*1.4)) mode='scroll'
      else if(Math.abs(dx)>=8 && Math.abs(dx)>Math.abs(dy)*1.4){
        mode='card'
        owner=card.id
        gesture=card.beginPan()
      }
    }
    if(mode==='scroll') return
    clearTimeout(timer)
    timer=setTimeout(finish,120)
    if(event.cancelable) event.preventDefault()
    if(mode!=='card') return
    if(card.id!==owner){mode='tail';return}

    // Hand a fast swipe to the exit spring while the moving face is still visible.
    const handoff=Math.max(gesture.threshold,gesture.width*.42)
    card.pan(gesture,Math.sign(dx)*Math.min(Math.abs(dx),handoff))
    const speed=Math.abs(x)
    peak=Math.max(peak,speed)
    slowing=speed<=previous && speed<peak*.45 ? slowing+1 : 0
    previous=speed
    if(Math.abs(dx)>=handoff || (slowing>=3 && Math.abs(dx)>=gesture.threshold)){
      mode='tail'
      card.endPan(gesture)
    }
  }
  return {wheel,clear}
}

// A fresh flick can accelerate out of the previous gesture's momentum tail.
export function programWheelGesture(width,move){
  let last=-Infinity, distance=0, axis=null, stepped=false, peak=0, tail=Infinity
  function reset(){
    distance=peak=0
    axis=null
    stepped=false
    tail=Infinity
  }
  return event=>{
    if(event.ctrlKey || event.metaKey)return
    if(event.timeStamp-last>120)reset()
    last=event.timeStamp

    const shifted=event.shiftKey && !event.deltaX
    const unit=event.deltaMode===1 ? 16 : event.deltaMode===2 ? width() : 1
    const x=(shifted ? event.deltaY : event.deltaX)*unit
    const y=shifted ? 0 : event.deltaY*unit
    const speed=Math.abs(x)
    if(stepped && speed>Math.abs(y)*1.25){
      if(speed>=Math.max(10,tail*3))reset()
      else if(speed<=peak*.25)tail=Math.min(tail,speed)
    }
    if(!axis && Math.max(speed,Math.abs(y))>=3){
      axis=speed>Math.abs(y)*1.25 ? 'horizontal' : 'vertical'
    }
    if(axis==='vertical')return
    if((axis==='horizontal' || speed>Math.abs(y)*1.25) && event.cancelable)event.preventDefault()
    if(axis!=='horizontal' || stepped)return
    peak=Math.max(peak,speed)
    distance+=x
    if(Math.abs(distance)<44)return
    stepped=true
    move(Math.sign(distance))
  }
}
