import {fileURLToPath} from 'node:url';
import {defineConfig} from 'vite';
import react from '@vitejs/plugin-react';

// Built output goes to ../app-dist so it never mixes with the static site.
export default defineConfig({
  plugins: [react()],
  base: './',
  build: {
    outDir: '../app-dist',
    emptyOutDir: true,
    rollupOptions: {
      input: ['index.html', 'stock.html', 'sales-report.html'].map(file =>
        fileURLToPath(new URL(file, import.meta.url)),
      ),
    },
  },
});
