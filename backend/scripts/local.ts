/**
 * Runs everything the backend needs on this machine: Supabase (Postgres, auth and storage)
 * and Redis, both in Docker.
 *
 *   npm run local:up                          start, write .env files, migrate, seed
 *   npm run local:up -- --host 192.168.1.20   same, reachable from a phone on your network
 *   npm run local:down                        stop, keeping all data
 *   npm run local:reset                       delete all local data and start again
 */
import { spawnSync } from 'child_process';
import path from 'path';
import { parseEnv, readEnvFile, updateEnvFile } from './env-file';

const backendDir = path.resolve(__dirname, '..');
const mobileDir = path.resolve(backendDir, '../mobile');
const backendEnv = path.join(backendDir, '.env');
const mobileEnv = path.join(mobileDir, '.env');

function run(command: string, args: string[], options: { capture?: boolean } = {}): string {
  const result = spawnSync(command, args, {
    cwd: backendDir,
    encoding: 'utf8',
    stdio: options.capture ? ['ignore', 'pipe', 'pipe'] : 'inherit',
    shell: process.platform === 'win32', // npx and docker are .cmd files on Windows
  });
  if (result.status !== 0) {
    if (options.capture) console.error(result.stderr);
    fail(`"${command} ${args.join(' ')}" failed`);
  }
  return result.stdout ?? '';
}

function fail(message: string): never {
  console.error(`\n✗ ${message}`);
  process.exit(1);
}

function step(message: string): void {
  console.log(`\n→ ${message}`);
}

function requireDocker(): void {
  const result = spawnSync('docker', ['info'], {
    stdio: 'ignore',
    shell: process.platform === 'win32',
  });
  if (result.status !== 0) {
    fail('Docker is not running. Install and start Docker Desktop, then try again.');
  }
}

function hostArgument(): string {
  const index = process.argv.indexOf('--host');
  if (index === -1) return '127.0.0.1';
  const host = process.argv[index + 1];
  if (!host || !/^[A-Za-z0-9.-]+$/.test(host)) {
    fail('--host needs an IP address or hostname, for example: --host 192.168.1.20');
  }
  return host;
}

function up(): void {
  const host = hostArgument();

  step('Starting Supabase (the first run downloads about 5 GB)');
  run('npx', ['supabase', 'start']);

  step('Starting Redis');
  run('docker', ['compose', 'up', '-d', '--wait', 'redis']);

  step('Writing .env files');
  const status = parseEnv(run('npx', ['supabase', 'status', '-o', 'env'], { capture: true }));
  for (const key of ['DB_URL', 'ANON_KEY', 'SERVICE_ROLE_KEY']) {
    if (!status[key]) fail(`"supabase status" did not report ${key}`);
  }

  const current = readEnvFile(backendEnv);
  const port = current.PORT || '8000';
  // Audio URLs are built from SUPABASE_URL and opened by the app, so a phone needs the real host.
  const supabaseUrl = `http://${host}:54321`;

  const backendBackup = updateEnvFile(backendEnv, `${backendEnv}.example`, {
    PORT: port,
    DATABASE_URL: status.DB_URL,
    SUPABASE_URL: supabaseUrl,
    SUPABASE_ANON_KEY: status.ANON_KEY,
    SUPABASE_SERVICE_KEY: status.SERVICE_ROLE_KEY,
    REDIS_HOST: '127.0.0.1',
    REDIS_PORT: '54379',
    REDIS_PASSWORD: '',
    // Only fill these in when missing: they are choices, not connection details.
    AI_MODE: current.AI_MODE || 'mock',
  });
  const mobileBackup = updateEnvFile(mobileEnv, `${mobileEnv}.example`, {
    EXPO_PUBLIC_SUPABASE_URL: supabaseUrl,
    EXPO_PUBLIC_SUPABASE_ANON_KEY: status.ANON_KEY,
    EXPO_PUBLIC_API_URL: `http://${host}:${port}`,
  });
  for (const backup of [backendBackup, mobileBackup]) {
    if (backup) console.log(`  Previous values saved to ${path.relative(process.cwd(), backup)}`);
  }

  step('Applying database migrations');
  run('npx', ['prisma', 'migrate', 'deploy']);

  step('Seeding popular feeds');
  run('npx', ['tsx', 'seed-popular-feeds.ts']);

  const aiMode = readEnvFile(backendEnv).AI_MODE;
  console.log(`
✓ Local stack is ready.

  Backend:  npm run dev                      (http://${host}:${port})
  App:      cd ../mobile && npm run web      (or npm start for a phone or emulator)
  Episode:  npm run episode -- you@test.dev  (after signing up in the app)

  AI mode is "${aiMode}"${aiMode === 'mock' ? ': summaries, scripts and audio are placeholders and cost nothing' : ''}.`);
}

function down(): void {
  step('Stopping Redis and Supabase (data is kept)');
  run('docker', ['compose', 'stop']);
  run('npx', ['supabase', 'stop']);
}

function reset(): void {
  step('Deleting all local data');
  run('docker', ['compose', 'down', '--volumes']);
  run('npx', ['supabase', 'stop', '--no-backup']);
  up();
}

const commands: Record<string, () => void> = { up, down, reset };
const command = commands[process.argv[2] ?? ''];
if (!command) fail('Usage: tsx scripts/local.ts <up|down|reset> [--host <ip>]');
requireDocker();
command();
