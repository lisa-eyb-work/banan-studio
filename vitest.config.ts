import { defineConfig } from 'vitest/config';

export default defineConfig({
  define: { __APP_VERSION__: '"test"', __BUILD_HASH__: '"test"' },
  test: {
    environment: 'node',
    include: ['tests/unit/**/*.test.ts'],
    coverage: {
      provider: 'v8',
      reporter: ['text', 'json-summary'],
      include: ['src/core/**', 'src/lib/**'],
      exclude: ['src/core/text/raster.ts'],
      thresholds: { lines: 85, functions: 85, statements: 85, branches: 75 },
    },
  },
});
