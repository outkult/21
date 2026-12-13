// Coordinates for one half of the frontal diagram, in a 320 × 334 view.
// Positive volume widens the chest and lowers the dome. The carina stays fixed.
export function anatomy(volume){
  const v=Math.min(1,Math.max(0,volume))
  return {width:101+45*v, base:247+39*v, apex:69-10*v, dome:233+51*v}
}

export function cycleAt(t){
  const phase=((t%1)+1)%1
  const inhale=phase<.42
  const progress=inhale?phase/.42:(1-phase)/.58
  return {volume:(1-Math.cos(Math.PI*progress))/2,inhale}
}

// Invert the easing on the same half of the cycle when a hold ends.
export function phaseAt({volume,inhale}){
  const progress=Math.acos(1-2*volume)/Math.PI
  return inhale ? .42*progress : 1-.58*progress
}

export function lungDrag(start,x,y){
  const dx=(x-start.x)*start.side, dy=y-start.y
  if(!start.axis){
    if(Math.hypot(dx,dy)<4)return null
    // Lock the gesture so crossing a diagonal cannot flip the phase.
    start.axis=start.diaphragm || Math.abs(dy)>Math.abs(dx) ? 'y' : 'x'
  }
  const delta=start.axis==='y'?dy:dx
  return Math.max(0,Math.min(1,start.volume+delta/(start.height*.2)))
}

export function diaphragmTap(start,time){
  return start.diaphragm && !start.axis && time-start.time<250
}

export function brush(ctx){
  // A stable pigment texture, reused across all frames and both lungs.
  let seed=21
  function pigment(color){
    const tile=document.createElement('canvas')
    tile.width=tile.height=96
    const c=tile.getContext('2d')
    c.fillStyle=color
    c.fillRect(0,0,96,96)
    c.globalCompositeOperation='destination-out'
    for(let i=0;i<3600;i++){
      seed=seed*16807%2147483647
      c.globalAlpha=(seed%100)/100
      c.fillRect((seed>>8)%96,(seed>>17)%96,1.3,1.5)
    }
    const pattern=ctx.createPattern(tile,'repeat')
    pattern.setTransform(new DOMMatrix().scale(.65))
    return pattern
  }
  const ink=pigment('#121111'), chalk=pigment('#f7f3eb'), orange=pigment('#ff6800')
  ctx.lineJoin=ctx.lineCap='round'
  function stroke(path,color,w,alpha=1){
    ctx.globalAlpha=alpha
    ctx.strokeStyle=color
    ctx.lineWidth=w
    ctx.stroke(path)
  }
  function pencil(path,color,w){
    stroke(path,color,w*1.46,.26)
    stroke(path,color,w)
  }
  function contour({width:w,base:b,apex:a}){
    const path=new Path2D()
    path.moveTo(20,a+48)
    path.bezierCurveTo(25,a+24,21,a-8,46,a)
    path.bezierCurveTo(w*.72,a+13,w+6,154,w,b-42)
    path.bezierCurveTo(w-2,b+9,w-8,b+6,w-27,b-5)
    path.bezierCurveTo(w*.47,b-34,24,b-4,16,b-55)
    path.bezierCurveTo(10,b-97,14,137,20,a+48)
    path.closePath()
    return path
  }
  const outline=contour(anatomy(1))
  // Cache the tapered airways once. Breathing changes their coordinate
  // system, so neither lung needs to rebuild the branch tree on each frame.
  function airways(){
    const lines=new Map()
    function twig(x,y,angle,len,thickness,depth){
      const endX=x+len*Math.cos(angle), endY=y+len*Math.sin(angle)
      if(!lines.has(thickness))lines.set(thickness,new Path2D())
      const path=lines.get(thickness)
      path.moveTo(x,y)
      path.quadraticCurveTo(x+(endX-x)*.42,y+(endY-y)*.55,endX,endY)
      if(depth){
        twig(endX,endY,angle-.42,len*.61,thickness*.72,depth-1)
        twig(endX,endY,angle+.33,len*.7,thickness*.68,depth-1)
      }
    }
    twig(16,25,-.56,31,2.3,2)
    twig(20,30,.31,36,2.3,2)
    twig(0,5,.93,48,3.4,0)
    twig(29,43,1.58,34,2,2)
    twig(29,43,.83,44,2.4,0)
    twig(58,75,1.35,32,1.9,2)
    twig(58,75,.55,28,1.9,2)
    return lines
  }
  const lines=airways()
  function branches(color,w,b){
    const xScale=(w-24)/122,yScale=(b-111)/175
    const weight=1/Math.sqrt(xScale*yScale)
    ctx.save()
    ctx.translate(24,111)
    ctx.scale(xScale,yScale)
    for(const [thickness,path] of lines)stroke(path,color,thickness*weight,.98)
    ctx.restore()
  }
  const arrow=new Path2D('M-14 15Q7 6 16 -20M1 -14L16 -20L20 -4')
  const airway=new Path2D('M-11 12 Q0 17 11 12 L11 92 Q11 107 42 131 L36 139 L0 115 L-36 139 L-42 131 Q-11 107 -11 92Z')
  const rings=new Path2D()
  for(let y=25;y<100;y+=14){
    rings.moveTo(-10,y)
    rings.quadraticCurveTo(0,y+5,10,y)
  }
  return (volume,inhale,dark)=>{
    const shape=anatomy(volume)
    const {width:w,base:b,dome}=shape
    const black=dark?chalk:ink
    const boundary=contour(shape)
    ctx.setTransform(ctx.canvas.width/320,0,0,ctx.canvas.height/334,ctx.canvas.width/2,0)
    ctx.clearRect(-160,0,320,334)
    for(const side of [-1,1]){
      ctx.save()
      ctx.scale(side,1)
      ctx.setLineDash([2,5])
      stroke(outline,black,2,.22)
      ctx.setLineDash([])
      ctx.save()
      ctx.clip(boundary)
      branches(black,w,b)
      for(let j=0;j<5;j++){
        ctx.translate(-1.5,1.25)
        stroke(boundary,orange,2.2,volume*.55)
      }
      ctx.restore()
      pencil(boundary,black,3.4)
      ctx.save()
      ctx.translate(115+13*volume,78)
      if(!inhale)ctx.rotate(Math.PI)
      pencil(arrow,orange,3.8)
      ctx.restore()
      ctx.restore()
    }
    ctx.globalAlpha=1
    ctx.fillStyle=dark?'#242321':'#fff'
    ctx.fill(airway)
    pencil(airway,black,3.2)
    pencil(rings,black,2.8)
    const diaphragm=new Path2D()
    diaphragm.moveTo(-101,318)
    diaphragm.bezierCurveTo(-77,dome+10,-33,dome,0,dome)
    diaphragm.bezierCurveTo(33,dome,77,dome+10,101,318)
    pencil(diaphragm,orange,6.5)
    ctx.translate(0,5)
    stroke(diaphragm,orange,2.5,.7)
  }
}
