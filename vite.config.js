import { defineConfig } from 'vite'

export default defineConfig({
 base: './',
 server: { host: '127.0.0.1', watch: { ignored: ['**/.browser-test/**'] } },
 optimizeDeps: { noDiscovery: true },
 build: {
  rollupOptions: { output: { manualChunks: id => id.includes('/node_modules/three/') ? 'three' : undefined } }
 }
})
