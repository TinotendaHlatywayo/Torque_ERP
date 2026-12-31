import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import path from 'path'

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
    dedupe: ["react", "react-dom", "react-router-dom"],
  },
  optimizeDeps: {
    include: [
      '@designcodeio/threeui',
      '@gsap/react',
      '@radix-ui/react-dialog',
      '@radix-ui/react-dropdown-menu',
      '@radix-ui/react-popover',
      '@radix-ui/react-switch',
      '@radix-ui/react-tabs',
      '@radix-ui/react-tooltip',
      '@radix-ui/react-visually-hidden',
      '@tanstack/react-query',
      'axios',
      'class-variance-authority',
      'clsx',
      'cmdk',
      'embla-carousel-react',
      'framer-motion',
      'gsap',
      'lucide-react',
      'motion',
      'qrcode',
      'react',
      'react-dom',
      'react-router-dom',
      'sonner',
      'tailwind-merge',
      'three',
    ],
  },
  server: {
    host: '0.0.0.0',
    port: 5173,
    hmr: { overlay: false },
  },
  preview: {
    host: '0.0.0.0',
    port: 5173,
    allowedHosts: true,
  },
  build: {
    sourcemap: false,
  },
})
