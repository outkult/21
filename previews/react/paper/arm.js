// BodyParts3D coordinates in mm. Use the two joint centres as the longitudinal
// axis, so the radial head spins in place while the wrist describes an arc.
const wrist = [-240,-111,826]
const elbow = [-232,-68,1041]
const unit = v=>v.map(n=>n/Math.hypot(...v))
const cross = ([x,y,z],[a,b,c])=>[y*c-z*b,z*a-x*c,x*b-y*a]
const dot = (a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2]
const vertical=unit(elbow.map((v,i)=>v-wrist[i]))
const horizontal=unit(cross([0,1,0],vertical))
const depth=cross(horizontal,vertical)

export function localPoint(point){
  const p=point.map((v,i)=>v-wrist[i])
  return [dot(p,horizontal),dot(p,vertical),dot(p,depth)]
}

export function angleAt(position){
  return -position*80*Math.PI/180
}

// Motion weights approximate muscle attachment to the rotating radius.
// The bones themselves are rigid bodies.
function weight(id,x,y){
  const clamp=n=>Math.max(0,Math.min(n,1))
  if(id===23130 || id===23467)return 0
  if(id===38454)return clamp(-x/23)
  if(id===38513)return clamp((228-y)/65)
  if(id===38560 || id===38562)return clamp((220-y)/110)
  return 1
}

export function geometry(bytes){
  const vertices=[],indices=[]
  const view=new DataView(bytes)
  let offset=0,boneCount=0
  const read=()=>{offset+=4;return view.getUint32(offset-4,true)}
  while(offset<bytes.byteLength){
    const id=read(),count=read(),length=read()
    const points=new Int16Array(bytes,offset,count*3)
    offset+=count*6
    const faces=new Uint16Array(bytes,offset,length)
    offset+=length*2
    const base=vertices.length/8
    const group=id===23464?1:id===38513?3:id>=38000?2:0
    // Bone records precede the optional muscle layer in arm.bin.
    if(group<2)boneCount+=length
    for(let i=0;i<points.length;i+=3){
      const p=localPoint([points[i]/10,points[i+1]/10,points[i+2]/10])
      vertices.push(...p,0,0,0,weight(id,...p),group)
    }
    for(let i=0;i<length;i+=3){
      const a=base+faces[i],b=base+faces[i+1],c=base+faces[i+2]
      const edge=v=>[0,1,2].map(k=>vertices[v*8+k]-vertices[a*8+k])
      const n=cross(edge(b),edge(c))
      for(const v of [a,b,c])for(let k=0;k<3;k++)vertices[v*8+3+k]+=n[k]
      indices.push(a,b,c)
    }
  }
  return {boneCount,vertices:new Float32Array(vertices),indices:new Uint32Array(indices)}
}
