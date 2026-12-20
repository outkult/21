// Each credential has its own encrypted record. The server supplies its deadline.
export async function offlineStore(secret) {
  const bytes = await crypto.subtle.digest('SHA-256', secret)
  const key = await crypto.subtle.importKey('raw', bytes, 'AES-GCM', false, ['encrypt','decrypt'])
  const digest = await crypto.subtle.digest('SHA-256', bytes)
  const id = Array.from(new Uint8Array(digest), b => b.toString(16).padStart(2,'0')).join('')
  const db = await new Promise((resolve,reject) => {
    const req = indexedDB.open('21-offline',1)
    req.onupgradeneeded = () => req.result.createObjectStore('leases')
    req.onsuccess = () => resolve(req.result)
    req.onerror = () => reject(req.error)
  })
  function transaction(mode, run) {
    return new Promise((resolve,reject) => {
      const tx = db.transaction('leases',mode)
      const req = run(tx.objectStore('leases'))
      tx.oncomplete = () => resolve(req.result)
      tx.onabort = () => reject(tx.error)
    })
  }
  const range=IDBKeyRange.bound(id+'/reviews/',id+'/reviews/\uffff')
  const bankPrefix=id+'/bank/'
  const slot = bank => bank ? bankPrefix+bank : id
  const clear = bank => transaction('readwrite',store => store.delete(slot(bank)))
  return {
    resumeSlot:id,
    async completedCards(bank){
      const prefix=id+'/study/'+bank+'/'
      const keys=await transaction('readonly',store=>store.getAllKeys(IDBKeyRange.bound(prefix,prefix+'\uffff')))
      return keys.map(key=>key.slice(prefix.length))
    },
    completeCard:(bank,card)=>transaction('readwrite',store=>store.put(true,id+'/study/'+bank+'/'+card)),
    position:()=>transaction('readonly',store=>store.get(id+'/position')),
    savePosition:view=>transaction('readwrite',store=>store.put(view,id+'/position')),
    clear,
    selectedBank:()=>transaction('readonly',store=>store.get(id+'/selection')),
    selectBank:bank=>transaction('readwrite',store=>store.put(bank,id+'/selection')),
    clearBanks:()=>transaction('readwrite',store=>{
      store.delete(id)
      store.delete(id+'/selection')
      return store.delete(IDBKeyRange.bound(bankPrefix,bankPrefix+'\uffff'))
    }),
    async chatHistory(scope) {
      const prefix=id+'/chat/'+scope+'/'
      const rows=await transaction('readonly',store=>store.getAll(IDBKeyRange.bound(prefix,prefix+'\uffff')))
      return Promise.all(rows.map(async row=>JSON.parse(new TextDecoder().decode(
        await crypto.subtle.decrypt({name:'AES-GCM',iv:row.iv},key,row.data)))))
    },
    async appendChat(scope,turn) {
      const prefix=id+'/chat/'+scope+'/'
      const iv=crypto.getRandomValues(new Uint8Array(12))
      const data=await crypto.subtle.encrypt({name:'AES-GCM',iv},key,new TextEncoder().encode(JSON.stringify(turn)))
      await transaction('readwrite',store=>{
        store.put({iv,data},prefix+Date.now()+'-'+crypto.randomUUID())
        const keys=store.getAllKeys(IDBKeyRange.bound(prefix,prefix+'\uffff'))
        keys.onsuccess=()=>keys.result.slice(0,-40).forEach(old=>store.delete(old))
        return keys
      })
    },
    async enqueue(op,until) {
      const iv=crypto.getRandomValues(new Uint8Array(12))
      const data=await crypto.subtle.encrypt({name:'AES-GCM',iv},key,new TextEncoder().encode(JSON.stringify(op)))
      await transaction('readwrite',store=>store.put({iv,data,until},id+'/reviews/'+op.op))
    },
    async queued() {
      const rows=await transaction('readonly',store=>store.getAll(range))
      const decoded=await Promise.all(rows.map(async row=>JSON.parse(new TextDecoder().decode(
        await crypto.subtle.decrypt({name:'AES-GCM',iv:row.iv},key,row.data)))))
      return decoded.sort((a,b)=>a.at-b.at || a.version-b.version || a.op.localeCompare(b.op))
    },
    async acknowledge(operations) {
      if(!operations.length)return
      await transaction('readwrite',store=>{
        let req
        for(const op of operations)req=store.delete(id+'/reviews/'+op)
        return req
      })
    },

    async read(bank) {
      const row = await transaction('readonly',store => store.get(slot(bank)))
      if (!row) return null
      if (row.until <= Date.now()) {await clear(bank);return null}
      const plain = await crypto.subtle.decrypt({name:'AES-GCM',iv:row.iv},key,row.data)
      const value = JSON.parse(new TextDecoder().decode(plain))
      return value.until > Date.now() ? value.data : null
    },
    async write(data,until,bank) {
      const iv = crypto.getRandomValues(new Uint8Array(12))
      const plain = new TextEncoder().encode(JSON.stringify({until,data}))
      const encrypted = await crypto.subtle.encrypt({name:'AES-GCM',iv},key,plain)
      await transaction('readwrite',store => store.put({iv,data:encrypted,until},slot(bank)))
    },
  }
}
