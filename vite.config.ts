import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

const demo = (file: string) => fileURLToPath(new URL(`./src/demo/${file}`, import.meta.url))

// https://vite.dev/config/
export default defineConfig(({ mode }) => ({
  plugins: [react()],
  // Demo mode swaps Firebase for a local stand-in, so the app runs with no cloud project.
  resolve: mode === 'demo'
    ? { alias: { 'firebase/app': demo('app.ts'), 'firebase/auth': demo('auth.ts'), 'firebase/firestore': demo('firestore.ts') } }
    : undefined,
  server: { proxy: { '/api': 'http://127.0.0.1:8787' } },
}))
