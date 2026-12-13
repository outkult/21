import {isArm,lessonOf} from './lessons.js'
import {threeLessons} from './models.js'

// Both renderers read the same immutable geometry. Share the in-flight download
// and allow the visible card to retry if speculative loading failed.
let geometry
function armBytes(){
  return geometry ??= fetch(new URL('../paper/arm.bin',import.meta.url)).then(response=>{
    if(!response.ok)throw Error(response.statusText)
    return response.arrayBuffer()
  }).catch(error=>{geometry=undefined;throw error})
}

export function modelAssets(lesson){
  if(isArm(lesson))return Promise.all([import('../paper/render.js'),armBytes()])
  if(threeLessons.includes(lesson))return Promise.all([
    import('./elbow.js'),lesson==='elbow' ? armBytes() : undefined
  ])
}

export function prepareReply(result){
  const lesson=lessonOf(result)
  const assets=modelAssets(lesson)
  // Drawing and WebGL allocation still belong to the visible card.
  assets?.catch(()=>{})
  return Boolean(assets) || lesson==='breathing' || lesson==='pupil'
}
