import test from 'node:test'
import assert from 'node:assert/strict'
import {glossaryPattern} from './glossary.js'

test('French elision is consumed with the noun in both apostrophe styles',()=>{
  const text="L’os est un organe. L'os long. Des os. Gros."
  assert.deepEqual([...text.matchAll(glossaryPattern('os','fr'))].map(m=>m[0]),['L’os',"L'os",'os'])
  assert.deepEqual([...text.matchAll(glossaryPattern('os','en'))].map(m=>m[0]),['os','os','os'])
})
