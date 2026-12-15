import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    port: 5173,
    // 5173 が使えないときは、別ポートに逃げずにエラーで終了する
    strictPort: true,
    // 開発中は /api をバックエンド(Spring Boot)へ中継する
    proxy: {
      '/api': 'http://127.0.0.1:8080',
    },
  },
})
