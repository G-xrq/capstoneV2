import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import process from 'node:process'

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    react(),
    {
      name: 'deployment-revision',
      transformIndexHtml() {
        const revision = process.env.VERCEL_GIT_COMMIT_SHA;
        if (/^[0-9a-f]{40}$/i.test(revision || '')) {
          return [{ tag: 'meta', attrs: { name: 'revision', content: revision }, injectTo: 'head' }];
        }
      },
    },
  ],
  server: {
    port: 5173,
    proxy: {
      '/api': {
        target: 'http://localhost:3001',
        changeOrigin: true,
        secure: false
      }
    }
  }
})
