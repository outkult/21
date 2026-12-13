import test from 'node:test'
import assert from 'node:assert/strict'
import {languageNames,nextLanguage} from './languages.js'

test('globe cycles available languages in order and wraps without a mode option',()=>{
  const expert=Object.keys(languageNames)
  const chat=expert.filter(code=>code!=='fa')
  assert.deepEqual(expert.map(code=>nextLanguage(expert,code)),['en','fr','ar','fa','ru'])
  assert.deepEqual(chat.map(code=>nextLanguage(chat,code)),['en','fr','ar','ru'])
  assert.equal(nextLanguage(expert,'ar'),'fa')
  assert.equal(nextLanguage(expert,'fa'),'ru')
  assert.equal(nextLanguage(['ru','ar'],'ru'),'ar')
})

test('a second tap interrupts the dissolve without stale cleanup or lost input',async t=>{
  const {transitionLanguage}=await import('../textMotion.js')
  const swaps=[]
  const dataset={}
  const events=[]
  t.after(()=>{delete globalThis.document;delete globalThis.matchMedia})
  globalThis.document={documentElement:{dataset},startViewTransition(commit){
    const {promise,resolve}=Promise.withResolvers()
    const swap={finished:promise,finish:resolve,skipTransition(){events.push('skip');resolve()}}
    swaps.push(swap)
    queueMicrotask(commit)
    return swap
  }}
  globalThis.matchMedia=()=>({matches:false})
  const button={parentElement:{querySelectorAll:()=>[button]},getBoundingClientRect:()=>({left:0}),
    getAnimations:()=>[],animate:()=>{}}
  transitionLanguage(button,()=>events.push('en'))
  await Promise.resolve()
  transitionLanguage(button,()=>events.push('fr'))
  await Promise.resolve()
  assert.deepEqual(events,['en','skip','fr'])
  assert.equal(dataset.languageSwap,'')
  swaps[1].finish()
  await Promise.resolve()
  assert.equal(dataset.languageSwap,undefined)
})
