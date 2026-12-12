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
