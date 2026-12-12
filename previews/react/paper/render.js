import {
  WebGLRenderer, Scene, Camera, Mesh, BufferGeometry, BufferAttribute,
  InterleavedBuffer, InterleavedBufferAttribute, RawShaderMaterial, DoubleSide, GLSL3
} from 'three'
import {geometry,angleAt} from './arm.js'

const vertex = `layout(location=0) in vec3 p;
layout(location=1) in vec3 normal;
layout(location=2) in float weight;
layout(location=3) in float part;
uniform float angle, aspect, side;
out vec3 n;
out vec3 pos;
flat out float kind;
void main(){
  kind=part;
  float a=weight*angle;
  float s=sin(a),c=cos(a);
  mat2 turn=mat2(c,s,-s,c);
  pos=p;
  vec2 q=turn*p.xz;
  n=normal;
  n.xz=turn*n.xz;
  n=normalize(n);
  // Frame each hand independently, keeping the space between the wrists clear.
  gl_Position=vec4(side*.5+(q.x+20.*cos(angle)-6.)/(226.*aspect),
                   (p.y-45.)/226.,-q.y/200.,1.);
}`

const fragment = `precision highp float;
in vec3 n;
in vec3 pos;
flat in float kind;
uniform float dark, side, angle;
out vec4 color;
void main(){
  vec3 normal=normalize(n);
  float light=abs(dot(normal,normalize(vec3(-.45,.55,1.))));
  float rim=smoothstep(.0,.36,abs(normal.z));
  float ink=.14+.54*(1.-light)+.42*(1.-rim);
  float stroke=pos.y*.45+pos.x*.32+pos.z*.16;
  if(kind>1.5) stroke=pos.x*.77;
  float hatch=smoothstep(.25,.78,sin(stroke*6.28))*(1.-smoothstep(.3,1.,fwidth(stroke)));
  ink=clamp(ink+.27*hatch*(1.-light),.05,1.);
  vec3 pigment=mix(vec3(.12,.10,.08),vec3(1.,.96,.89),dark);
  if(kind==1. && side>0.){
    pigment=mix(vec3(.03,.24,.56),vec3(.46,.72,1.),dark);
    ink=.32+.68*ink;
  }
  if(kind>1.5){
    float activation=kind==3.?smoothstep(-1.7,-1.,angle):1.-smoothstep(-1.7,-1.,angle);
    pigment=mix(pigment,mix(vec3(.62,.16,.08),vec3(1.,.58,.39),dark),.35+.65*activation);
    ink=.3+.7*ink;
  }
  color=vec4(mix(mix(vec3(.99,.97,.94),vec3(.14,.13,.12),dark),pigment,ink),1.);
}`

export function renderer(canvas,bytes){
  const {vertices,indices,boneCount}=geometry(bytes)
  const engine=new WebGLRenderer({canvas,antialias:true,alpha:true})
  const scene=new Scene()
  const camera=new Camera()
  const model=new BufferGeometry()
  const data=new InterleavedBuffer(vertices,8)
  for(const [name,size,offset] of [['p',3,0],['normal',3,3],['weight',1,6],['part',1,7]]){
    model.setAttribute(name,new InterleavedBufferAttribute(data,size,offset))
  }
  model.setIndex(new BufferAttribute(indices,1))

  // The shader projects both poses directly to clip space.
  const arms=[-1,1].map(side=>{
    const material=new RawShaderMaterial({
      glslVersion:GLSL3, vertexShader:vertex, fragmentShader:fragment, side:DoubleSide,
      uniforms:{side:{value:side},angle:{value:0},dark:{value:0},aspect:{value:1}}
    })
    const arm=new Mesh(model,material)
    arm.frustumCulled=false
    scene.add(arm)
    return arm
  })
  scene.matrixWorldAutoUpdate=false
  engine.sortObjects=false
  return {
    draw(position,muscles,dark){
      if(!canvas.width || !canvas.height)return
      engine.setViewport(0,0,canvas.width,canvas.height)
      model.setDrawRange(0,muscles?indices.length:boneCount)
      for(const arm of arms){
        const u=arm.material.uniforms
        u.aspect.value=canvas.width/canvas.height
        u.dark.value=Number(dark)
      }
      arms[1].material.uniforms.angle.value=angleAt(position)
      engine.render(scene,camera)
    },
    dispose(){
      for(const arm of arms)arm.material.dispose()
      model.dispose()
      engine.dispose()
    }
  }
}
