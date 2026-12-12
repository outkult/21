// Device memory is an optional coarse hint. Frame samples stay local to the deck.
export function motionBudget(memory, requestFrame, cancelFrame) {
  let light=Number.isFinite(memory) && memory>0 && memory<=2
  let frame=0,last=0,start=0,total=0,late=0,slowWindows=0
  function resetWindow(time){start=time;total=0;late=0}
  function sample(time){
    frame=0
    if(last && time-last<200){
      total++
      if(time-last>25)late++
    }
    last=time
    if(time-start>=360){
      if(total>=6)slowWindows=late/total>=.3 ? slowWindows+1 : 0
      last=0
    }else frame=requestFrame(sample)
  }
  function stop(){
    if(frame)cancelFrame(frame)
    frame=0;last=0
  }
  return {
    initial:light,
    begin(time){
      if(slowWindows>=3)light=true
      if(light){stop();return true}
      if(!frame){resetWindow(time);frame=requestFrame(sample)}
      return false
    },
    stop,
  }
}

export function retainedFaces(items,index,limit){
  const remaining=items.filter(item=>item.index!==index)
  if(remaining.length<=limit)return remaining
  // The deepest backing face covers the viewport until the incoming face arrives.
  const backing=remaining.reduce((a,b)=>a.index>b.index?a:b)
  return [backing,...remaining.filter(item=>item!==backing).slice(1-limit)]
}
