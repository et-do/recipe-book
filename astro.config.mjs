// @ts-check
import { defineConfig } from 'astro/config';
import { satteri } from '@astrojs/markdown-satteri';
import { recipeSections, wikilinks } from './src/lib/wiki/markdown.ts';

// https://astro.build/config
export default defineConfig({
  site: 'https://recipes.ethan-domokos.ca',
  // Two content files with the same slug (or two pages with the same route)
  // fail the build instead of one silently winning.
  prerenderConflictBehavior: 'error',
  markdown: {
    processor: satteri({ mdastPlugins: [wikilinks, recipeSections] }),
  },
  server: {
    // Listen on all interfaces so the devcontainer's forwarded port works
    // (same as passing --host).
    host: true,
  },
  vite: {
    server: {
      // The workspace is a Windows bind mount; file-change events do not
      // reach the container, so poll instead.
      watch: { usePolling: true },
    },
  },
});
