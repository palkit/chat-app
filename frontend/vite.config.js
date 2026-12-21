import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import process from 'node:process'

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), "")
  return {
    plugins: [react()],
    define: {
      "import.meta.env.BACKEND_URL": JSON.stringify(env.BACKEND_URL || ""),
    },
  }
})
