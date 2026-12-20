// Shared by preview content and answer tint, including a canceled drag.
export function previewStrength(distance){
  const fraction=Math.min(1,Math.max(0,(Math.abs(distance)-12)/84))
  return fraction*fraction*(3-2*fraction)
}

// Positive travel pulls the previous face in. Negative travel moves the front face out.
export function edgePull(distance){
  const travel=Math.abs(distance)
  const resisted=travel<=150 ? travel*.16 : 24+12*Math.log1p((travel-150)/75)
  return Math.sign(distance)*resisted
}

export function panOrigin(front,back,available){
  if(back)return back
  if(!front || available(front<0 ? 1 : -1))return front
  const travel=Math.abs(front)
  return Math.sign(front)*(travel<=24 ? travel/.16 : 150+75*Math.expm1((travel-24)/12))
}

export function panPose(distance,width,available){
  const step=distance<0 ? 1 : -1
  const allowed=available(step)
  const back=step===-1 && allowed
  return {step,back:back ? Math.min(distance,width+8) : 0,
    front:back ? 0 : allowed ? distance : edgePull(distance)}
}

// Measure the stationary deck, since the current face may already be moving.
export function leadingGutter(bounds,viewport,direction){
  return Math.max(0,direction===1 ? bounds.left : viewport-bounds.right)
}

// A backward drag brings the previous card in over the stationary front.
// Both the drag preview and its released layer start from this position.
export function returnPosition(distance,width,gutter,direction){
  const span=width+8
  return direction*Math.min(0,(distance/span-1)*(span+gutter))
}

// Use the last stretch of a touch drag. A held card releases from rest.
export function touchReleaseSpeed(g,now){
  if(now-g.lastMove>80)return 0
  const speed=(g.dx-g.sampleX)*1000/Math.max(8,now-g.sampleTime)
  return Math.max(-2400,Math.min(2400,speed))
}
