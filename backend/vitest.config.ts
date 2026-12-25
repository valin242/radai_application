import dotenv from 'dotenv';
import { defineConfig } from 'vitest/config';
import { testDatabaseUrl } from './src/test/test-database';

dotenv.config();

export default defineConfig({
  test: {
    globals: true,
    environment: 'node',
    // All files share one database and one set of job queues
    fileParallelism: false,
    globalSetup: ['./src/test/global-setup.ts'],
    setupFiles: ['./src/test/setup.ts'],
    env: {
      // Keep tests away from development data, and from the job queues of a running backend
      DATABASE_URL: testDatabaseUrl(process.env),
      REDIS_DB: '15',
      // Never spend money on OpenAI calls
      AI_MODE: 'mock',
      LOG_LEVEL: process.env.LOG_LEVEL || 'silent',
    },
    coverage: {
      provider: 'v8',
      reporter: ['text', 'json', 'html'],
    },
  },
});
