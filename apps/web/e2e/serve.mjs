import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { execSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { preview } from 'vite';

const root = fileURLToPath(new URL('..', import.meta.url));

/** The headers of every page in public/_headers, so that the built site is tested under its real policy. */
function siteHeaders() {
  const [block] = readFileSync(`${root}/public/_headers`, 'utf8').split(/\n\n/);
  return Object.fromEntries(
    block
      .split('\n')
      .slice(1)
      .map((line) => /^\s*([\w-]+):\s*(.+)$/.exec(line).slice(1)),
  );
}

/** `vite preview` of the production build on a free port. */
export async function serve() {
  const server = await preview({ root, logLevel: 'warn', preview: { port: 4179, strictPort: false, headers: siteHeaders() } });
  return { url: server.resolvedUrls.local[0], close: () => server.close() };
}

/** Playwright is not a dependency of this project; a copy installed for the whole machine will do. */
export function playwright() {
  const require = createRequire(import.meta.url);
  try {
    return require('playwright');
  } catch {
    return require(`${execSync('npm root -g').toString().trim()}/playwright`);
  }
}

export const launch = () =>
  playwright().chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
