import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import fs from 'node:fs'
import path from 'node:path'

function swManifest() {
  const id = String(Date.now())
  const walk = (d, base) =>
    fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(path.join(d, e.name), base + e.name + '/') : [base + e.name]))
  return {
    name: 'sw-manifest',
    apply: 'build',
    closeBundle() {
      const src = path.resolve('public/sw.js')
      if (!fs.existsSync(src) || !fs.existsSync('dist')) return
      const files = fs.existsSync('dist/assets') ? walk(path.resolve('dist/assets'), '/assets/') : []
      const code = fs.readFileSync(src, 'utf8').replace("['__PRECACHE__']", JSON.stringify(files)).replace('__BUILD__', id)
      fs.writeFileSync(path.resolve('dist/sw.js'), code)
    }
  }
}

export default defineConfig({
  plugins: [react(), swManifest()],
  define: { __BUILD_ID__: JSON.stringify(String(Date.now())) },
  build: { target: 'es2020', sourcemap: false, chunkSizeWarningLimit: 700 }
})
