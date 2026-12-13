// The deployment selects the API origin at build time.
export function apiUrl(path) {
  const origin = import.meta.env?.VITE_READER_API_ORIGIN
  if (!origin) {
    if (globalThis.location?.hostname?.endsWith('.github.io')) {
      throw Error('license service unavailable')
    }
    return path
  }
  const url = new URL(origin)
  if (url.protocol !== 'https:' || url.origin !== origin || !path.startsWith('/') || path.startsWith('//')) {
    throw Error('Invalid reader API address')
  }
  return origin + path
}

// Only repeat reads. Each attempt builds a fresh signature and timeout.
export async function readerRequest(read, send) {
  for (let attempt=0;;attempt++) {
    const retry=read && attempt<2 && globalThis.navigator?.onLine!==false
    try {
      const response=await send()
      if (read && response.ok) {
        // A dropped connection can also truncate a successful response body.
        return {response,data:await response.json()}
      }
      if (!retry || ![429,502,503,504].includes(response.status)) return {response}
      await response.body?.cancel().catch(()=>{})
    } catch (error) {
      if (!retry || !(error instanceof TypeError || error instanceof SyntaxError || error.name==='TimeoutError')) throw error
    }
    await new Promise(resolve=>setTimeout(resolve,(attempt ? 1200 : 300)+Math.random()*180))
  }
}
