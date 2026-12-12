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

// Use the last stretch of a touch drag. A held card releases from rest.
export function touchReleaseSpeed(g,now){
  if(now-g.lastMove>80)return 0
  const speed=(g.dx-g.sampleX)*1000/Math.max(8,now-g.sampleTime)
  return Math.max(-2400,Math.min(2400,speed))
}
