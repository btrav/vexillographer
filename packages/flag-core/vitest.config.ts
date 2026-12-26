import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: { name: 'flag-core', environment: 'node', include: ['test/**/*.test.ts', 'src/**/*.test.ts'] },
});
