import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vitejs.dev/config/
export default defineConfig({
  base: './',
  plugins: [react()],
  build: {
    // توجيه مكان بناء الملفات إلى مسار أندرويد مباشرة
    outDir: '../app/src/main/assets',
    emptyOutDir: false, // لا نريد مسح مسار asset بأكمله إن كان فيه ملفات أخرى هامة
    rollupOptions: {
      output: {
        entryFileNames: `js/[name].js`,
        chunkFileNames: `js/[name].js`,
        assetFileNames: `css/[name].[ext]`
      }
    }
  }
})
