import {CatmullRomCurve3,ExtrudeGeometry,Group,LatheGeometry,Mesh,Path,Shape,
  SphereGeometry,TubeGeometry,Vector2,Vector3} from 'three'

function group(parent,x=0,y=0,z=0){
  const child=new Group()
  child.position.set(x,y,z)
  parent.add(child)
  return child
}

function part(parent,material,geometry,x=0,y=0,z=0){
  const mesh=new Mesh(geometry,material)
  mesh.position.set(x,y,z)
  parent.add(mesh)
  return mesh
}

function oval(parent,mat,x,y,z,w,h,d){
  const mesh=part(parent,mat,new SphereGeometry(1,w<2?10:32,w<2?6:20),x,y,z)
  mesh.scale.set(w,h,d)
  return mesh
}

function cord(parent,mat,radius,...points){
  const line=new CatmullRomCurve3(points.map(p=>new Vector3(...p)))
  return part(parent,mat,new TubeGeometry(line,32,radius,12))
}

function plate(parent,mat,shape,depth,z=0,bevel=1.5){
  const geo=new ExtrudeGeometry(shape,{depth,bevelSize:bevel,bevelThickness:bevel,bevelSegments:4})
  return part(parent,mat,geo,0,0,z-depth/2)
}

// A surface of revolution about the long axis, from a radius/height profile.
function lathe(parent,mat,profile,x=0,z=0){
  return part(parent,mat,new LatheGeometry(profile.map(p=>new Vector2(...p)),48),x,0,z)
}

function shoulder(root,m){
  const scapula=group(root),arm=group(root)
  const blade=new Shape()
  blade.moveTo(-20,12)
  blade.bezierCurveTo(-40,10,-61,27,-71,18)
  blade.bezierCurveTo(-75,-7,-66,-46,-56,-62)
  blade.bezierCurveTo(-48,-65,-39,-25,-20,-14)
  blade.quadraticCurveTo(-25,0,-20,12)
  plate(scapula,m.bone,blade,4,-4)
  cord(scapula,m.bone,4,[-69,4,-5],[-40,9,-7],[-24,22,-9],[-8,26,-4],[7,25,2])
  oval(scapula,m.bone,-23,0,0,5,16,10)
  lathe(scapula,m.cartilage,[[0,18],[6,17],[12,14],[14,12],[14,15],[7,20],[0,21]]).rotation.z=Math.PI/2
  oval(arm,m.blue,0,0,0,16,16,16)
  oval(arm,m.blue,13,0,0,8,11,11)
  lathe(arm,m.blue,[[0,-73],[7,-73],[6,-46],[6,-29],[8,-17],[11,-8],[11,1],[0,4]],10)
  root.rotation.y=-.23
  root.position.y=20
  return angle=>{
    arm.rotation.z=angle*Math.PI/180
    scapula.rotation.z=Math.max(0,angle-15)*.35*Math.PI/180
  }
}

function hip(root,m){
  const pelvis=group(root)
  const wing=new Shape()
  wing.moveTo(-18,-5)
  wing.bezierCurveTo(-35,13,-73,49,-49,63)
  wing.bezierCurveTo(-27,77,18,74,26,54)
  wing.bezierCurveTo(32,42,18,35,18,17)
  wing.bezierCurveTo(17,5,43,-17,40,-30)
  wing.bezierCurveTo(37,-49,-13,-57,-24,-40)
  wing.quadraticCurveTo(-30,-25,-18,-5)
  const opening=new Path()
  opening.absellipse(10,-31,20,10,.0,2*Math.PI,false,.21)
  wing.holes.push(opening)
  plate(pelvis,m.bone,wing,6,-23)
  // Oblique lateral view. The deep socket opens toward the observer.
  lathe(pelvis,m.cartilage,[[0,-20],[10,-17],[16,-11],[19,-4],[20,1],[23,1],[21,-16],[13,-22],[0,-23]]).rotation.x=Math.PI/2
  const femur=group(root)
  oval(femur,m.blue,0,0,0,17,17,17)
  cord(femur,m.blue,9,[0,-6,9],[0,-13,22],[0,-18,36])
  oval(femur,m.blue,0,-14,38,10,12,10)
  lathe(femur,m.blue,[[0,-76],[7,-76],[7,-37],[10,-23],[10,-13],[0,-10]],0,36)
  root.rotation.y=.62
  root.rotation.x=.12
  root.position.x=-6
  return angle=>{femur.rotation.z=angle*Math.PI/180}
}

function atlas(root,m){
  // Superior view, anterior at the top. Only the dens belongs to C2.
  const ring=group(root)
  const arch=new Shape()
  arch.moveTo(0,21)
  arch.bezierCurveTo(-26,18,-48,8,-47,-20)
  arch.bezierCurveTo(-46,-46,-22,-57,0,-60)
  arch.bezierCurveTo(22,-57,46,-46,47,-20)
  arch.bezierCurveTo(48,8,26,18,0,21)
  const canal=new Path()
  canal.moveTo(0,12)
  canal.bezierCurveTo(-32,10,-47,-44,0,-51)
  canal.bezierCurveTo(47,-44,32,10,0,12)
  arch.holes.push(canal)
  plate(ring,m.bone,arch,7)
  for(const side of [-1,1]){
    const x=side*33
    oval(ring,m.bone,x,-9,0,14,20,12)
    oval(ring,m.cartilage,x,-8,10,11,17,4).rotation.z=side*.28
    const process=new Shape()
    process.absellipse(side*50,-11,16,11,0,Math.PI*2)
    const hole=new Path()
    hole.absellipse(side*52,-11,6,5,0,Math.PI*2)
    process.holes.push(hole)
    plate(ring,m.bone,process,5)
  }
  cord(ring,m.red,3,[-28,-7,4],[-14,-10,4],[0,-13,4],[14,-10,4],[28,-7,4])
  oval(root,m.blue,0,0,0,9,10,20)
  root.rotation.x=-.48
  root.position.y=15
  return value=>{ring.rotation.z=(35-value)*Math.PI/180}
}

function osteon(root,m){
  const shells=[]
  for(let i=0;i<5;i++){
    const layer=group(root),r=13+i*8
    const section=new Shape()
    section.absarc(0,0,r+7.35,.4,5.25)
    section.absarc(0,0,r,5.25,.4,true)
    section.closePath()
    plate(layer,i%2?m.bone:m.cartilage,section,52,0,.24)
    for(let j=0;j<9;j++){
      const a=.58+j*.55
      oval(layer,m.ink,(r+5)*Math.cos(a),(r+5)*Math.sin(a),26.2,1.9,.75,.48).rotation.z=a+Math.PI/2
    }
    shells.push(layer)
  }
  for(const [x,r,mat] of [[-5,4,m.red],[5,3.2,m.blue]]){
    lathe(root,mat,[[r,-61],[r,61],[r-.9,61],[r-.9,-61],[r,-61]],x).rotation.x=-Math.PI/2
  }
  root.rotation.x=-.94
  root.rotation.z=.35
  return value=>shells.forEach((layer,i)=>{layer.position.z=(2-i)*value*.13})
}

export const structures={shoulder,hip,atlas,osteon}
