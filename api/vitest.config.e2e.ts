import { defineConfig } from 'vitest/config';

export default defineConfig({
  resolve: { tsconfigPaths: true },
  test: {
    globals: true,
    root: './',
    globalSetup: './test/global-setup.ts',
    include: ['**/*.e2e-spec.ts'],
    env: {
      DATABASE_URL:
        'postgres://request_logger:request_logger@localhost:5432/request_logger_test',
      JWT_SECRET: 'segredo-usado-somente-nos-testes-e2e',
    },
  },
});
