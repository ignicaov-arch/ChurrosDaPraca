import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    environment: 'node',
    fileParallelism: false,
    passWithNoTests: false,
    coverage: {
      provider: 'v8',
      all: false,
      reporter: ['text', 'json-summary', 'lcov'],
      include: [
        'src/shared/schemas.ts',
        'src/shared/formatters.ts',
        'src/domain/**',
        'src/infra/**',
        'src/worker/**'
      ],
      exclude: ['node_modules/**', 'dist/**', '**/*.d.ts', 'tests/**'],
      thresholds: {
        lines: 80,
        functions: 80,
        branches: 75,
        statements: 80
      }
    }
  }
});
