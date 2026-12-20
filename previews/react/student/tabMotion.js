// Run both orientations through the same gesture, hit testing and springs.
export function tabAxis(rect,{clientX,clientY},vertical){
  if(!vertical)return {rect,x:clientX,y:clientY}
  return {rect:{left:rect.top,right:rect.bottom,top:rect.left,bottom:rect.right,width:rect.height},
    x:clientY,y:clientX}
}

// The registry lens softens overtravel at both ends of the track.
export function track(value,max){
  if(value<0)return value*.3
  return value>max?max+(value-max)*.3:value
}

export function slotAt(rect,x,y){
  if(y<rect.top-10 || y>rect.bottom+10 || x<rect.left-10 || x>rect.right+10)return null
  return Math.max(0,Math.min(2,Math.floor((x-rect.left)*3/rect.width)))
}

// The detached book starts farther out than the expanded Study tab.
// Blend away that offset by the middle tab, then track one to one.
export function dragOffset({rect,start,slot,compact},x){
  const width=rect.width/3
  if(!compact)return (x-start)/width
  const middle=rect.left+rect.width/2
  const sign=slot===0?1:-1
  if(sign*(x-middle)>=0)return sign+(x-middle)/width
  return sign*(x-start)/(middle-start)
}

// Match the reader's card travel and flick threshold. Move one tab per release.
export function swipeTab(tab,dx,width,velocity,rtl){
  if(Math.abs(dx)<=Math.min(76,width*.16) &&
     !(Math.abs(dx)>24 && Math.sign(dx)*velocity>500))return tab
  return Math.max(0,Math.min(2,tab+Math.sign(dx)*(rtl?1:-1)))
}
