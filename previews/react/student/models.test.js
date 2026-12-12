import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {Box3,Group,Vector3} from 'three'
import {structures} from './structures.js'
import {elbowBones,flex} from './elbow.js'
import {modelLabels,modelPrompts,modelKeywords,maxFlexion,pupilRadius,threeLessons,modelScales} from './models.js'

test('all models have prompts, controls, image descriptions and explanations in every language',()=>{
  for(const lang of ['ru','en','fr','ar','fa']){
    const labels=modelLabels[lang]
    for(const lesson of [...threeLessons,'pupil']){
      const {ends,control,image,notes}=labels[lesson]
      assert.equal(ends.length,2)
      assert.equal(notes.length,2)
      assert.ok(modelKeywords[lesson].length)
      for(const value of [modelPrompts[lang][lesson],control,image,...ends,...notes]){
        assert.ok(value.trim())
        if(lang==='ru')assert.doesNotMatch(value,/[ёЁ]/)
      }
    }
  }
})

test('increasing light closes the pupil progressively inside the fixed iris',()=>{
  let last=100
  for(let light=0;light<=100;light++){
    const r=pupilRadius(light)
    assert.ok(r>0 && r<last)
    last=r
  }
})

test('elbow crop reuses the three adjoining bones and flexes both forearm bones around one hinge',()=>{
  const data=readFileSync(new URL('../paper/arm.bin',import.meta.url))
  const bones=elbowBones(data.buffer.slice(data.byteOffset,data.byteOffset+data.byteLength))
  const [humerus,radius,ulna]=bones
  for(const bone of bones){
    bone.computeBoundingBox()
    assert.ok(bone.boundingBox.distanceToPoint(new Vector3())<15)
    assert.ok(bone.index.array.every(i=>i<bone.attributes.position.count))
  }
  assert.ok(humerus.boundingBox.max.y>80)
  const forearm=new Group()
  const distal=[radius,ulna].map(bone=>bone.boundingBox.min.clone())
  const separation=distal[0].distanceTo(distal[1])
  for(const angle of [0,90,maxFlexion]){
    flex(forearm,angle)
    const points=distal.map(p=>forearm.localToWorld(p.clone()))
    assert.ok(Math.abs(points[0].distanceTo(points[1])-separation)<1e-6)
    assert.deepEqual(forearm.localToWorld(new Vector3()).toArray(),[0,0,0])
    for(const point of points){
      if(angle===0)assert.ok(point.y<0)
      if(angle===90)assert.ok(point.z>200)
      if(angle===maxFlexion)assert.ok(point.y>0)
    }
  }
  for(const bone of bones)bone.dispose()
})

test('each procedural model moves relative to its anatomical reference',()=>{
  for(const lesson of threeLessons.filter(key=>key!=='elbow')){
    const root=new Group()
    const pose=structures[lesson](root,{})
    const poses=[]
    for(const value of [0,modelScales[lesson].max]){
      pose(value)
      root.updateMatrixWorld(true)
      assert.ok(!new Box3().setFromObject(root).isEmpty())
      const matrices=[]
      root.traverse(node=>{if(node.geometry)matrices.push(node.matrixWorld.clone())})
      poses.push(matrices)
    }
    const [before,after]=poses
    if(lesson==='shoulder'){
      // Both bones rotate during abduction, by different amounts.
      const relative=(bones)=>bones[0].clone().invert().multiply(bones.at(-1))
      assert.ok(!relative(before).equals(relative(after)))
    }else assert.ok(before.some((m,i)=>m.equals(after[i])),lesson)
    assert.ok(before.some((m,i)=>!m.equals(after[i])),lesson)
    root.traverse(node=>node.geometry?.dispose())
  }
})
