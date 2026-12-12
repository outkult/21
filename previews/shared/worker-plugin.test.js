import test from 'node:test'
import assert from 'node:assert/strict'
import vm from 'node:vm'
import {readerWorker} from './worker-plugin.js'

test('the offline shell fetches the 3D model and renderer on first use only',async()=>{
  const plugin=readerWorker()
  plugin.configResolved({base:'/reader/'})
  let worker
  const bundle={
    'assets/main.js':{type:'chunk',moduleIds:['/react/main.jsx']},
    'assets/slide.webp':{type:'asset'},
    'assets/arm-42.bin':{type:'asset'},
    'assets/render-42.js':{type:'chunk',moduleIds:['/previews/react/paper/render.js','/node_modules/three/build/three.module.js']},
  }
  plugin.generateBundle.call({emitFile:f=>{worker=f.source}},null,bundle)
  const events={},files=new Map(),downloads=[]
  const cache={
    addAll(paths){for(const path of paths)files.set(path,'installed')},
    match(path){return files.get(path)},
    put(path,value){files.set(path,value)},
  }
  const origin='https://example.org'
  vm.runInNewContext(worker,{
    self:{location:{origin},addEventListener:(event,cb)=>events[event]=cb,skipWaiting(){}},
    caches:{open:async()=>cache},URL,
    fetch:async request=>{
      downloads.push(request.url)
      return {ok:true,status:200,clone:()=> 'stored'}
    },
  })
  await new Promise(resolve=>events.install({waitUntil:resolve}))
  assert.deepEqual([...files.keys()],['/reader/','/reader/assets/main.js','/reader/assets/slide.webp'])
  const load=path=>new Promise(resolve=>events.fetch({request:{url:origin+path,method:'GET'},respondWith:resolve}))
  for(const path of ['/reader/assets/arm-42.bin','/reader/assets/render-42.js']){
    await load(path)
    assert.equal(await load(path),'stored')
  }
  assert.equal(downloads.length,2)
})
