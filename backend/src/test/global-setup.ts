import { execFileSync } from 'child_process';
import dotenv from 'dotenv';
import { testDatabaseUrl } from './test-database';

/**
 * Bring the test database up to date before any test runs. Prisma creates it if it is missing.
 */
export default function setup(): void {
  dotenv.config();
  const url = testDatabaseUrl(process.env);
  try {
    execFileSync('npx', ['prisma', 'migrate', 'deploy'], {
      env: { ...process.env, DATABASE_URL: url },
      stdio: 'pipe',
      shell: process.platform === 'win32',
    });
  } catch (error) {
    const stderr = (error as { stderr?: Buffer }).stderr?.toString() ?? String(error);
    throw new Error(`Could not prepare the test database. Is "npm run local:up" running?\n${stderr}`);
  }
}
