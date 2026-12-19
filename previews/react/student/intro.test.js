import test from 'node:test'
import assert from 'node:assert/strict'
import {introCopy} from './intro.js'

test('each reader language has a title, three short explanations and a start action',()=>{
  for(const lang of ['ru','en','fr','ar','fa']){
    assert.equal(introCopy[lang].length,5)
    assert.ok(introCopy[lang].every(line=>line.trim()))
  }
})

test('only starting dismisses the introduction, including on reload',async t=>{
  const data=new Map()
  const previous=Object.getOwnPropertyDescriptor(globalThis,'localStorage')
  Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{
    getItem:key=>data.get(key),setItem:(key,value)=>data.set(key,value),
  }})
  t.after(()=>{
    if(previous)Object.defineProperty(globalThis,'localStorage',previous)
    else delete globalThis.localStorage
  })
  const first=await import('./intro.js?first')
  assert.equal(first.needsIntro(),true)
  assert.equal(data.size,0)
  first.finishIntro()
  assert.equal((await import('./intro.js?reload')).needsIntro(),false)
  Object.defineProperty(globalThis,'localStorage',{configurable:true,get(){throw Error('disabled')}})
  const blocked=await import('./intro.js?blocked')
  assert.equal(blocked.needsIntro(),true)
  blocked.finishIntro()
  assert.equal(blocked.needsIntro(),false)
})
