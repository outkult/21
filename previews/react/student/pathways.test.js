import test from 'node:test'
import assert from 'node:assert/strict'
import {pathways,progress,shorten} from './pathways.js'

test('path segments can branch, reverse and stop at their endpoints',()=>{
  assert.equal(progress(.1,.2,.6),0)
  assert.equal(progress(.8,.2,.6),1)
  assert.equal(progress(.25,0,1,true),.75)
  const paths=[{role:'accent',d:'M1 1L2 2 M3 3L4 4'}]
  assert.equal(pathways('3.18',{paths}).length,2)
  assert.equal(pathways('14',{paths})[0][0].trim(),'M1 1L2 2')
  assert.deepEqual(pathways('other',{paths}),[])
})

test('contraction moves both ends inwards without shortening either filament',()=>{
  const paths=[{d:'M16 28v85 M127 28v85'},...Array(5).fill({d:'M16 36h42 M127 36h-42'}),{d:'thick'}]
  const end=shorten({paths},1)
  assert.equal(end.paths[1].d,'M28 36h42 M115 36h-42')
  assert.equal(end.paths[6],paths[6])
  assert.deepEqual(shorten({paths},0).paths,paths)
})
