// Allocate once per browser profile, including when two tabs open an invitation together.
let pending
export function expertDevice(){
  pending ??= identityTransaction('readwrite', (store, result) => {
    const get=store.get('secret')
    get.onsuccess=()=>{
      let secret=get.result
      if(!secret){
        secret=Array.from(crypto.getRandomValues(new Uint8Array(32)),b=>b.toString(16).padStart(2,'0')).join('')
        store.add(secret,'secret')
      }
      result(secret)
    }
  }).catch(error=>{pending=undefined;throw error})
  return pending
}

function identityTransaction(mode, operation){
  return new Promise((resolve,reject)=>{
    const req=indexedDB.open('21-expert-device',1)
    req.onupgradeneeded=()=>req.result.createObjectStore('identity')
    req.onerror=()=>reject(req.error)
    req.onsuccess=()=>{
      const db=req.result
      const tx=db.transaction('identity',mode)
      let value
      tx.oncomplete=()=>{db.close();resolve(value)}
      tx.onabort=()=>{db.close();reject(tx.error)}
      operation(tx.objectStore('identity'), result=>{value=result})
    }
  })
}

export function savedExpertKey(){
  return identityTransaction('readonly', (store, result)=>{
    const get=store.get('invitation')
    get.onsuccess=()=>result(get.result)
  })
}

export async function saveExpertKey(key){
  await identityTransaction('readwrite', store=>store.put(key,'invitation'))
  try {
    if(!await navigator.storage?.persisted?.()) await navigator.storage?.persist?.()
  } catch { /* IndexedDB can still work without persistent storage permission. */ }
}

export function clearExpertKey(key){
  return identityTransaction('readwrite', store=>{
    const get=store.get('invitation')
    get.onsuccess=()=>{if(get.result===key)store.delete('invitation')}
  })
}
