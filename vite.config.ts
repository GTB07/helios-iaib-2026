import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  // A relative base keeps the production build portable across GitHub Pages
  // project sites, Vercel, and plain static hosting.
  base: './',
  plugins: [react()],
})
