const TEST_DATABASE = 'radiai_test';

/**
 * The database tests run against: TEST_DATABASE_URL if set, otherwise a separate database on
 * the local server. Tests create and delete rows, so a hosted database is never picked by itself.
 */
export function testDatabaseUrl(env: NodeJS.ProcessEnv): string {
  if (env.TEST_DATABASE_URL) return env.TEST_DATABASE_URL;

  if (!env.DATABASE_URL) {
    throw new Error('DATABASE_URL is not set. Run "npm run local:up" first.');
  }
  const url = new URL(env.DATABASE_URL);
  if (!['localhost', '127.0.0.1'].includes(url.hostname)) {
    throw new Error(
      `DATABASE_URL points at ${url.hostname}, not at this machine. ` +
        'Run "npm run local:up", or set TEST_DATABASE_URL to a database that tests may change.'
    );
  }
  url.pathname = `/${TEST_DATABASE}`;
  return url.toString();
}
