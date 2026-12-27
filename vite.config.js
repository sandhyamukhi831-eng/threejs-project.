import { defineConfig } from 'vite';

// Relative asset paths, so the build also works from a subfolder (e.g. GitHub Pages).
export default defineConfig({
  base: './',
  build: { rollupOptions: { input: ['index.html', 'video.html', 'grain.html'] } },
});
