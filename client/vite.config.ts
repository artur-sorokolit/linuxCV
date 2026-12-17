import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import { imagetools } from 'vite-imagetools';
import path from 'path';
import { fileURLToPath } from 'url';
import { seoFilesPlugin } from './seo/seoFilesPlugin';
import { prerenderPlugin } from './seo/prerenderPlugin';
import { siteContentPlugin } from './seo/siteContentPlugin';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), imagetools(), siteContentPlugin(), seoFilesPlugin(), prerenderPlugin()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, 'src'),
      '@shared': path.resolve(__dirname, '../shared'),
    },
  },
  server: {
    fs: {
      allow: [path.resolve(__dirname, '..')],
    },
  },
  optimizeDeps: {
    exclude: ['@shared'],
  },
  test: {
    environment: 'node',
    include: ['src/**/*.test.{ts,tsx}', 'seo/**/*.test.ts'],
  },
});
