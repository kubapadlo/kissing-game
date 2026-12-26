import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

export default defineConfig({
  // GitHub Pages podaje stronę z podkatalogu /<nazwa repo>/, więc ścieżki są względne.
  base: './',
  plugins: [react()],
  worker: { format: 'es' },
})
