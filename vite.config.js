import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig } from 'vite'

// Base must match the repo name for project Pages:
// https://hashibux.github.io/daily-standup-generator/
export default defineConfig({
  base: '/daily-standup-generator/',
  plugins: [react(), tailwindcss()],
})
