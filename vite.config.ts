import { defineConfig } from 'vitest/config'
import { fileURLToPath, URL } from 'node:url'
import { resolveHosting } from './build/repository'
import { siteFiles } from './build/site'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
export default defineConfig({
  base: './',
  plugins: [react(), tailwindcss(), siteFiles(resolveHosting(process.env))],
  optimizeDeps: {
    include: [
      'react',
      'react-dom/client',
      'react-router-dom',
      'motion/react',
      'zustand',
      'radix-ui',
      'lucide-react',
      'zod',
      'react-hook-form',
      '@hookform/resolvers/zod',
      '@fortawesome/react-fontawesome',
      '@fortawesome/free-solid-svg-icons',
      '@fortawesome/free-regular-svg-icons',
      'dexie',
      'dexie-react-hooks',
      'animejs',
      'date-fns',
      'recharts',
      'clsx',
      'class-variance-authority',
      'tailwind-merge',
    ],
  },
  resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
  test: { include: ['tests/**/*.test.ts'] },
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('node_modules/recharts') || id.includes('node_modules/d3-')) return 'charts'
          if (id.includes('node_modules/framer-motion') || id.includes('node_modules/motion-'))
            return 'motion'
          if (id.includes('node_modules/@radix-ui')) return 'primitives'
        },
      },
    },
  },
})
