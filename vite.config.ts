import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// GitHub Pages serves project sites under /<repo>/, the local app stays at /.
export default defineConfig(() => ({
  plugins: [react()],
  base: process.env.GITHUB_PAGES ? '/helios-solar-system/' : '/',
}))
