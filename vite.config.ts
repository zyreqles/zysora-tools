import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Relative base + hash routing = the built site works from any URL or
// subfolder with no server configuration.
export default defineConfig({
  base: './',
  plugins: [react()],
  build: { outDir: 'dist', chunkSizeWarningLimit: 900 },
});
