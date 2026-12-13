import {test} from 'node:test'
import assert from 'node:assert/strict'

test('only the requested model loads and elbow and forearm share one geometry fetch',async t=>{
  t.mock.module('../paper/render.js',{exports:{renderer(){}}})
  t.mock.module('./elbow.js',{exports:{modelRenderer(){}}})
  const bytes=new ArrayBuffer(16)
  const request=t.mock.method(globalThis,'fetch',async()=>({ok:true,arrayBuffer:async()=>bytes}))
  const {prepareReply,modelAssets}=await import('./modelAssets.js')
  assert.equal(prepareReply({cardId:'anatomy/1.1'}),false)
  assert.equal(prepareReply({cardId:'illustration/hip'}),true)
  assert.equal(request.mock.callCount(),0)
  assert.equal(prepareReply({cardId:'illustration/elbow'}),true)
  assert.equal(request.mock.callCount(),1)
  assert.equal((await modelAssets('arm'))[1],bytes)
  assert.equal((await modelAssets('elbow'))[1],bytes)
  assert.equal(request.mock.callCount(),1)
})
