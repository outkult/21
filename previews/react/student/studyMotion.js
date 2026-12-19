export function coverAt(map,index){
  return map.querySelector('[data-index="'+index+'"]')
}

export function locateCover(map,index,enteringTopic=false){
  const cover=coverAt(map,index)
  if(!cover)return
  const rail=cover.parentElement
  const row=rail.getBoundingClientRect()
  const bounds=map.getBoundingClientRect()
  const box=cover.getBoundingClientRect()
  if(box.left<row.left||box.right>row.right)
    rail.scrollLeft+=box.left+box.width/2-row.left-row.width/2
  const outside=box.bottom<=bounds.top||box.top>=bounds.bottom
  if(outside||enteringTopic&&(box.top<bounds.top+42||box.bottom>bounds.bottom-90))
    map.scrollTop+=box.top+box.height/2-bounds.top-bounds.height/2+24
}

// Fit the card inside its silhouette without cutting through its type or controls.
export function coverPose(from,to){
  const x=from.left+from.width/2-to.left-to.width/2
  const y=from.top+from.height/2-to.top-to.height/2
  return {x,y,scale:Math.min(from.width/to.width,from.height/to.height)}
}

// Zoom the real row and the reading page around one moving point. Equal
// increments multiply the scale so the fine detail arrives near the end.
export function zoomFrames(from,to){
  const {x,y,scale}=coverPose(from,to)
  const clamp=value=>Math.min(1,Math.max(0,value))
  return Array.from({length:13},(_,i)=>{
    const p=i/12
    return {
      row:{x:-x*p,y:-y*p,scale:scale**(-p),opacity:clamp(3-4*p)},
      card:{x:x*(1-p),y:y*(1-p),scale:scale**(1-p),opacity:clamp(4*p-1)},
    }
  })
}

function centeredFrames(frames,part,box,container){
  const origin=(box.left+box.width/2-container.left)+'px '+(box.top+box.height/2-container.top)+'px'
  return frames.map(frame=>{
    const {x,y,scale,opacity}=frame[part]
    return {transform:'translate('+x+'px,'+y+'px) scale('+scale+')',transformOrigin:origin,opacity}
  })
}

export async function zoomCard(map,layer,index,opening,reduced){
  const cover=coverAt(map,index)
  if(!cover||reduced||!layer?.animate)return
  const from=cover.getBoundingClientRect()
  const page=layer.querySelector('.study-round:not([inert])')
  if(!page)return
  const frame=page.getBoundingClientRect()
  const card=page.querySelector('.card-side').getBoundingClientRect()
  const top=Math.max(frame.top,card.top)
  const to={top,left:card.left,width:card.width,height:Math.min(card.bottom,frame.bottom)-top}
  if(!to.width||!from.width||to.height<=0||!from.height)return
  const frames=zoomFrames(from,to)
  const scale=frames[0].card.scale
  // Only the abstract silhouette changes proportions. Text scales uniformly.
  const fit='scale('+to.width*scale/from.width+','+to.height*scale/from.height+')'
  const options={duration:opening?460:400,direction:opening?'normal':'reverse',
    easing:'cubic-bezier(.42,0,.24,1)',fill:'both'}
  const row=centeredFrames(frames,'row',from,map.getBoundingClientRect())
  const detail=centeredFrames(frames,'card',to,layer.getBoundingClientRect())
  const animations=[map.animate(row,options),layer.animate(detail,options),
    cover.animate([{transform:'none'},{transform:fit,offset:.25},{transform:fit}],options)]
  await Promise.allSettled(animations.map(a=>a.finished))
  for(const a of animations)a.cancel()
}

// Keep native one-finger scrolling. An inward pinch dismisses an open card.
export function studyGestures(node,back){
  const controller=new AbortController()
  const options={passive:false,signal:controller.signal}
  const prevent=e=>{if(e.cancelable)e.preventDefault()}
  const span=touches=>Math.hypot(touches[1].clientX-touches[0].clientX,touches[1].clientY-touches[0].clientY)
  let pinch=0
  node.addEventListener('wheel',e=>{
    if(!e.ctrlKey)return
    prevent(e)
    if(e.deltaY>0)back?.(e.target)
  },options)
  node.addEventListener('touchstart',e=>{
    pinch=e.touches.length===2?span(e.touches):0
  },{...options,passive:true})
  node.addEventListener('touchmove',e=>{
    if(e.touches.length<2)return
    prevent(e)
    if(pinch&&span(e.touches)<pinch*.82){pinch=0;back?.(e.target)}
  },options)
  node.addEventListener('gesturestart',prevent,options)
  node.addEventListener('gesturechange',prevent,options)
  return ()=>controller.abort()
}

export async function travel(map,index,reduced){
  const before=map.scrollTop
  locateCover(map,index,true)
  const destination=map.scrollTop
  if(before===destination||reduced)return
  // Scroll real content between rows, including on the way back up.
  const distance=destination-before
  const origin=destination-Math.sign(distance)*Math.min(Math.abs(distance),map.clientHeight)
  map.scrollTop=origin
  const start=performance.now()
  await new Promise(resolve=>{
    function frame(time){
      const progress=Math.min(1,Math.max(0,(time-start)/270))
      map.scrollTop=origin+(destination-origin)*progress*progress*(3-2*progress)
      if(progress===1||!map.isConnected)resolve()
      else requestAnimationFrame(frame)
    }
    requestAnimationFrame(frame)
  })
}
