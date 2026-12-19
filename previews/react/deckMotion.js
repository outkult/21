export const deckSpring={type:'spring',stiffness:68,damping:17,mass:1.16,restDelta:.15}
export const cardTransition={...deckSpring,rotate:{...deckSpring,restDelta:.002,restSpeed:.02}}
export function cardPose(index,front,direction,viewport=window.innerWidth){
  if(index<front) return {x:-direction*(viewport+64),y:0,rotate:-direction*.85}
  if(index>front) return {x:0,y:5,rotate:0}
  return {x:0,y:0,rotate:0}
}
