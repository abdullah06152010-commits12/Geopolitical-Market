import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    open: true,
    // Forward any /api/* request from the browser to the backend proxy (server.js).
    proxy: {
      '/api': 'http://localhost:3001'
    }
  }
})