import react from '@vitejs/plugin-react';
import type { Plugin } from 'vite';
import { defineConfig } from 'vitest/config';
import { FEEDBACK_EMAIL, PITCH, SITE_NAME } from './src/config.ts';

/**
 * The content security policy, as a tag in the built pages. A host that sends no headers of its own (GitHub Pages)
 * still gets it this way. public/_headers sends the same policy where headers are possible, and adds
 * frame-ancestors, which a tag cannot set. Left out of the dev server, whose live reload needs inline scripts.
 */
const POLICY =
  "default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self' data: blob:; font-src 'self' data:; connect-src 'self'; manifest-src 'self'; base-uri 'none'; form-action 'none'";

let building = false;

/** Fills %SITE_NAME%, %PITCH% and %FEEDBACK_EMAIL% into the HTML pages, so that they are set in one place. */
const siteConfig: Plugin = {
  name: 'site-config',
  configResolved: (config) => {
    building = config.command === 'build';
  },
  transformIndexHtml: (html) =>
    html
      .replaceAll('%SITE_NAME%', SITE_NAME)
      .replaceAll('%PITCH%', PITCH)
      .replaceAll('%FEEDBACK_EMAIL%', FEEDBACK_EMAIL)
      .replace('<meta charset="UTF-8" />', (tag) => (building ? `${tag}\n    <meta http-equiv="Content-Security-Policy" content="${POLICY}" />` : tag)),
};

export default defineConfig({
  // Relative, so that one build works at the root of a site and in a folder of one (benjamintravis.com/vexillographer/).
  base: './',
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
