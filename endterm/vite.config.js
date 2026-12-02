import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';
import { astraPublicApi } from './api/vite-plugin-astra-api.js';
import { astraServiceWorker } from './sw/vite-plugin-service-worker.js';

export default defineConfig({
  // Relative base ensures seamless deployment on Vercel (/), Firebase Hosting (/),
  // and GitHub Pages subpaths (e.g. /react/endterm/) including PWA manifest & SW scope.
  base: './',
  build: {
    rollupOptions: {
      output: {
        manualChunks: {
          'react-vendor': ['react', 'react-dom', 'react-router-dom', '@reduxjs/toolkit', 'react-redux'],
          'firebase-auth': ['firebase/app', 'firebase/auth'],
          'firebase-firestore': ['firebase/firestore'],
        },
      },
    },
  },
  plugins: [
    react(),
    astraPublicApi(),
    astraServiceWorker(),
  ],
});
