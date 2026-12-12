import {createHash} from 'node:crypto'
import {readFileSync} from 'node:fs'

export function readerWorker() {
  let base
  return {
    name:'reader-offline-shell',
    enforce:'post',
    configResolved(config) { base = config.base },
    generateBundle(_,bundle) {
      const paths = Object.keys(bundle).filter(p=>p.startsWith('assets/')).sort()
      const deferred = paths.filter(path=>path.endsWith('.bin') ||
        bundle[path].moduleIds?.some(id=>id.includes('/node_modules/three/') || id.endsWith('/paper/render.js')))
      const worker = readFileSync(new URL('./worker-template.js',import.meta.url),'utf8')
      const version = createHash('sha256').update(JSON.stringify([paths,deferred,worker])).digest('hex').slice(0,16)
      this.emitFile({type:'asset',fileName:'reader-sw.js',source:
        'const base='+JSON.stringify(base)+',version='+JSON.stringify(version)+',assets='+JSON.stringify(paths)+
        ',deferred='+JSON.stringify(deferred)+'\n'+worker})
    },
  }
}
