import {checkReader} from './shared/design.js'
import {readerWorker} from './shared/worker-plugin.js'
import { defineConfig } from 'vite'
import tailwind from '@tailwindcss/vite'
export default defineConfig({
  root: 'react',
  base: process.env.VITE_READER_API_ORIGIN ? '/21/' : '/',
  plugins: [{name:'reader-design',buildStart:checkReader},readerWorker(), tailwind()],
  build: { outDir: process.env.VITE_READER_API_ORIGIN ? '../dist/pages' : '../dist/react', emptyOutDir: false },
})
