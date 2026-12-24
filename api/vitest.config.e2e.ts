import { defineConfig } from 'vitest/config';

export default defineConfig({
  resolve: { tsconfigPaths: true },
  test: {
    globals: true,
    root: './',
    globalSetup: './test/global-setup.ts',
    include: ['**/*.e2e-spec.ts'],
    env: {
      DB_HOST: 'localhost',
      DB_PORT: '5432',
      DB_USER: 'request_logger',
      DB_PASSWORD: 'request_logger',
      DB_NAME: 'request_logger_test',
      JWT_SECRET: 'segredo-usado-somente-nos-testes-e2e',
    },
  },
});
