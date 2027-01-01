import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  base: process.env.VITE_BASE_PATH || '/admin/',
  plugins: [react(), tailwindcss()],
  server: {
    port: Number(process.env.PORT) || 5174,
    proxy: {
      '/api': {
        target: process.env.VITE_BACKEND_ORIGIN || 'http://localhost:5000',
        changeOrigin: true,
      },
    },
  },
  preview: {
    port: Number(process.env.PORT) || 4174,
  },
  build: {
    target: 'es2020',
  },
});
