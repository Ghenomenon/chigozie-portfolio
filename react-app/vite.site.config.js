import {writeFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {defineConfig} from 'vite';
import react from '@vitejs/plugin-react';

const path = file => fileURLToPath(new URL(file, import.meta.url));

// Netlify serves the repository as it is, so the built page is committed:
// sales-report.html beside the other pages, its files in assets/sales-report/.
const pageBesideTheOthers = {
  name: 'page-beside-the-others',
  enforce: 'post',
  generateBundle(_, bundle) {
    const page = bundle['sales-report.html'];
    writeFileSync(path('../sales-report.html'), page.source);
    delete bundle['sales-report.html'];
  },
};

export default defineConfig({
  root: path('.'),
  base: '/assets/sales-report/',
  plugins: [react(), pageBesideTheOthers],
  build: {
    outDir: path('../assets/sales-report'),
    assetsDir: '',
    emptyOutDir: true,
    rollupOptions: {input: path('sales-report.html')},
  },
});
