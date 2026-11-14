import { defineConfig } from 'vite';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = fileURLToPath(new URL('.', import.meta.url));

// Multi-page build: the homepage (index.html) plus the standalone campaign
// inquiry page (book-a-campaign/index.html), served at
// `/book-a-campaign/` (links keep the trailing slash so dev, preview and static hosts all resolve it).
// `appType: 'mpa'` disables the SPA fallback so unknown paths 404 instead of
// silently serving index.html — important here because the homepage "Launch a
// Campaign" buttons navigate to /book-a-campaign/ and must reach the right page.
export default defineConfig({
  appType: 'mpa',
  build: {
    rollupOptions: {
      input: {
        main: resolve(__dirname, 'index.html'),
        campaign: resolve(__dirname, 'book-a-campaign/index.html'),
        mediakit: resolve(__dirname, 'media-kit.html'),
      },
    },
  },
});
