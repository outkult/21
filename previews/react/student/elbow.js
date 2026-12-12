import {BufferGeometry, BufferAttribute, DoubleSide, Group, Mesh, OrthographicCamera,
  Scene, ShaderMaterial, WebGLRenderer} from 'three'
import {structures} from './structures.js'
import {localPoint} from '../paper/arm.js'

// The first three records in arm.bin are the distal humerus, radius and ulna.
// Put the origin at the approximate centre of the humeral trochlea (mm).
export function elbowBones(bytes){
  const view=new DataView(bytes)
  let offset=0
  return [23130,23464,23467].map(id=>{
    if(view.getUint32(offset,true)!==id)throw Error('Unexpected arm geometry')
    const count=view.getUint32(offset+4,true),length=view.getUint32(offset+8,true)
    offset+=12
    const points=new Float32Array(count*3)
    const coords=new Int16Array(bytes,offset,points.length)
    for(let i=0;i<points.length;i+=3){
      const [x,y,z]=localPoint([coords[i]/10,coords[i+1]/10,coords[i+2]/10])
      points.set([x-14,y-233,z+2],i)
    }
    offset+=coords.byteLength
    const faces=new Uint16Array(bytes,offset,length)
    offset+=faces.byteLength
    const bone=new BufferGeometry()
    bone.setAttribute('position',new BufferAttribute(points,3))
    bone.setIndex(new BufferAttribute(faces,1))
    bone.computeVertexNormals()
    return bone
  })
}

export function flex(forearm,degrees){
  forearm.rotation.x=-degrees*Math.PI/180
}

// Hatch in bone coordinates so the pencil marks follow the moving surfaces.
const vertexShader=`
varying vec3 n, p;
void main(){
  n=normalMatrix*normal;
  p=position;
  gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
}`
const fragmentShader=`
varying vec3 n, p;
uniform float dark, tone, fade;
void main(){
  vec3 norm=normalize(n);
  float light=abs(dot(norm,normalize(vec3(-.5,.6,1.))));
  float edge=1.-smoothstep(.0,.42,abs(norm.z));
  float line=dot(p,vec3(.11,.61,.38));
  float hatch=smoothstep(.22,.85,sin(line*6.283))*(1.-smoothstep(.35,1.,fwidth(line)));
  float ink=clamp(.09+.45*edge+(.61+.28*hatch)*(1.-light)+min(tone,1.)*.17,0.,1.);
  vec3 paper=mix(vec3(.99,.97,.94),vec3(.14,.13,.12),dark);
  vec3 pigment=mix(vec3(.12,.10,.08),vec3(1.,.96,.89),dark);
  vec3 blue=mix(vec3(.03,.24,.56),vec3(.46,.72,1.),dark);
  if(tone==1.)pigment=blue;
  if(tone==2.)pigment=mix(vec3(.64,.16,.08),vec3(1.,.51,.35),dark);
  if(tone==3.)pigment=mix(pigment,blue,.45);
  if(tone==4.)ink=.94;
  gl_FragColor=vec4(mix(paper,pigment,ink),1.-fade*smoothstep(68.,92.,length(p)));
}`

function elbow(joint,materials,bytes){
  const forearm=new Group()
  joint.rotation.y=1.19
  joint.add(forearm)
  elbowBones(bytes).forEach((bone,index)=>{
    const parent=index===0?joint:forearm
    parent.add(new Mesh(bone,index===1?materials.blue:materials.bone))
  })
  return angle=>flex(forearm,angle)
}

export function modelRenderer(canvas,lesson,bytes){
  const scene=new Scene(),camera=new OrthographicCamera(-1,1,1,-1,.1,500)
  camera.position.z=200
  const root=new Group()
  scene.add(root)
  const dark={value:0}
  const fade={value:Number(lesson==='elbow')}
  const materials={}
  for(const [tone,name] of ['bone','blue','red','cartilage','ink'].entries()){
    materials[name]=new ShaderMaterial({vertexShader,fragmentShader,side:DoubleSide,transparent:!!fade.value,
      uniforms:{dark,tone:{value:tone},fade}})
  }
  const build=lesson==='elbow'?elbow:structures[lesson]
  const pose=build(root,materials,bytes)
  const renderer=new WebGLRenderer({canvas,alpha:true,antialias:true})
  const extent={elbow:95,shoulder:82,hip:92,atlas:76,osteon:82}[lesson]
  return {
    draw(value,night){
      dark.value=Number(night)
      pose(value)
      const scale=extent/Math.min(canvas.width,canvas.height)
      camera.right=canvas.width*scale
      camera.left=-camera.right
      camera.top=canvas.height*scale
      camera.bottom=-camera.top
      camera.updateProjectionMatrix()
      renderer.setViewport(0,0,canvas.width,canvas.height)
      renderer.render(scene,camera)
    },
    dispose(){
      root.traverse(node=>node.geometry?.dispose())
      for(const item of Object.values(materials))item.dispose()
      renderer.dispose()
    }
  }
}
