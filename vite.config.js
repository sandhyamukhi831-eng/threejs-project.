import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';

const page = (name) => fileURLToPath(new URL(name, import.meta.url));

// Relative asset paths, so the build also works from a subfolder (e.g. GitHub Pages).
export default defineConfig({
  base: './',
  build: { rollupOptions: { input: { film: page('index.html'), ocean: page('ocean.html') } } },
});
