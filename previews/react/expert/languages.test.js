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
