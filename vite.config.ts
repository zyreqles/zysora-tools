import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Relative base + hash routing = works on any GitHub Pages URL
// (user.github.io/repo-name/) with no extra configuration.
export default defineConfig({
  base: './',
  plugins: [react()],
  build: { outDir: 'dist', chunkSizeWarningLimit: 900 },
});
