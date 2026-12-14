import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { viteSingleFile } from 'vite-plugin-singlefile'

export default defineConfig(({ mode }) => {
  // `npm run build:streamlit`: gộp toàn bộ JS/CSS vào 1 file HTML để nhúng vào Streamlit (xem streamlit_app.py)
  const streamlit = mode === 'streamlit'
  return {
    plugins: [react(), tailwindcss(), ...(streamlit ? [viteSingleFile()] : [])],
    resolve: { alias: { '@': new URL('./src', import.meta.url).pathname } },
    server: { host: true, port: 5173 },
    build: streamlit ? { outDir: 'web_build', emptyOutDir: true } : undefined,
  }
})
