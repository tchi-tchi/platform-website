// @ts-check
import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import tailwindcss from '@tailwindcss/vite';
import workerApiDev from './worker/dev-plugin.mjs';

// TODO (to confirm): final production domain. Keep in sync with src/config/site.ts
const SITE_URL = 'https://www.unlimora.com';

export default defineConfig({
  site: SITE_URL,
  trailingSlash: 'always',
  build: { format: 'directory' },
  integrations: [
    sitemap({
      filter: (page) => !page.includes('/404'),
      i18n: {
        defaultLocale: 'en',
        locales: { en: 'en', ar: 'ar' },
      },
    }),
  ],
  vite: {
    // workerApiDev: lets `npm run dev` answer /api/scan like the live Worker does
    plugins: [tailwindcss(), workerApiDev()],
  },
});
