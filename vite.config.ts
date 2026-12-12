import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    port: 6061,
  },
  build: {
    // The game ships one self-contained app bundle; assets dominate payload.
    chunkSizeWarningLimit: 1000,
  },
})
