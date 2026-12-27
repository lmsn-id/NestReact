import { defineConfig } from 'vitest/config';

const shared = {
  // membaca alias ~ dari tsconfig.json
  resolve: { tsconfigPaths: true },
};

export default defineConfig({
  test: {
    projects: [
      {
        ...shared,
        test: { name: 'unit', globals: true, include: ['src/**/*.spec.ts'] },
      },
      {
        ...shared,
        test: {
          name: 'e2e',
          globals: true,
          include: ['test/**/*.e2e.ts'],
          setupFiles: ['test/env.ts'],
          testTimeout: 30_000,
          hookTimeout: 60_000,
        },
      },
    ],
  },
});
