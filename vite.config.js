import { defineConfig } from 'vite';

// Relative asset paths, so the build also works from a subfolder (e.g. GitHub Pages).
export default defineConfig({
  base: './',
  build: { rollupOptions: { input: { main: 'index.html', sword: 'sword.html' } } },
});
