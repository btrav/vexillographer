import react from '@vitejs/plugin-react';
import type { Plugin } from 'vite';
import { defineConfig } from 'vitest/config';
import { FEEDBACK_EMAIL, PITCH, SITE_NAME } from './src/config.ts';

/** Fills %SITE_NAME%, %PITCH% and %FEEDBACK_EMAIL% into the HTML pages, so that they are set in one place. */
const siteConfig: Plugin = {
  name: 'site-config',
  transformIndexHtml: (html) => html.replaceAll('%SITE_NAME%', SITE_NAME).replaceAll('%PITCH%', PITCH).replaceAll('%FEEDBACK_EMAIL%', FEEDBACK_EMAIL),
};

export default defineConfig({
  plugins: [react(), siteConfig],
  build: {
    rollupOptions: {
      input: { main: 'index.html', privacy: 'privacy.html' },
      // three.js comes as two files. Kept apart they load side by side, each under the size Vite warns about.
      output: { codeSplitting: { groups: [{ name: 'three-core', test: /three\.core\.js$/ }] } },
    },
  },
  test: {
    name: 'web',
    environment: 'node',
    include: ['src/**/*.test.{ts,tsx}', 'test/**/*.test.{ts,tsx}'],
  },
});
