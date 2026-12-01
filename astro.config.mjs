import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import svelte from '@astrojs/svelte';

export default defineConfig({
  site: 'https://liamshermanparris.ca',
  output: 'static',
  trailingSlash: 'always',
  integrations: [
    svelte(),
    sitemap({ filter: (page) => new URL(page).pathname !== '/work/' })
  ],
  compressHTML: true,
  build: {
    inlineStylesheets: 'always'
  },
  prefetch: {
    prefetchAll: false,
    defaultStrategy: 'viewport'
  },
  vite: {
    build: {
      cssMinify: 'lightningcss',
      target: ['chrome111', 'firefox113', 'safari16.4']
    }
  }
});
