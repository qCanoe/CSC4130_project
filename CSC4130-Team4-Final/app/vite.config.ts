import { defineConfig } from 'vitest/config';
import { viteSingleFile } from 'vite-plugin-singlefile';

// `npm run build`        → dist/ for hosting (GitHub Pages, Vercel, any static server)
// `npm run build:single` → dist-single/index.html, one self-contained file that opens by double-click
export default defineConfig(({ mode }) => ({
  base: './',
  plugins: mode === 'single' ? [viteSingleFile()] : [],
  build: { outDir: mode === 'single' ? 'dist-single' : 'dist' },
  server: { port: 5174 },
  test: { environment: 'jsdom', include: ['tests/**/*.test.ts'] },
}));
