/**
 * Generate an episode for one user now, instead of waiting for the daily schedule.
 * The backend must be running, because its workers do the work.
 *
 *   npm run episode -- you@test.dev
 *   npm run episode -- you@test.dev --force    even if there is already one today
 */
import { PrismaClient } from '@prisma/client';
import dotenv from 'dotenv';

dotenv.config();

const TIMEOUT_MINUTES = 15;

async function main(): Promise<string | null> {
  const email = process.argv.slice(2).find((arg) => !arg.startsWith('--'));
  const force = process.argv.includes('--force');
  if (!email) return 'Usage: npm run episode -- <email> [--force]';

  const prisma = new PrismaClient();
  const { episodeQueue, episodeQueueEvents } = await import('../src/jobs/queue');
  const { startEpisodePipeline } = await import('../src/jobs/pipeline');

  const user = await prisma.user.findUnique({
    where: { email },
    select: { id: true, _count: { select: { feeds: true } } },
  });
  if (!user) return `No user with the email ${email}. Sign up in the app first.`;
  if (user._count.feeds === 0) return `${email} has no feeds yet. Add one in the app first.`;
  if ((await episodeQueue.getWorkersCount()) === 0) {
    return 'The backend is not running. Start it with "npm run dev", then try again.';
  }

  console.log(`Generating an episode for ${email}...`);
  const job = await startEpisodePipeline({ userIds: [user.id], force });
  const result = await job.waitUntilFinished(episodeQueueEvents, TIMEOUT_MINUTES * 60_000);

  if (result.failed > 0) return result.errors.join('\n');
  if (result.skipped > 0) {
    console.log('There is already an episode for today. Add --force to make another.');
    return null;
  }
  const episode = await prisma.episode.findFirst({
    where: { userId: user.id },
    orderBy: { createdAt: 'desc' },
    include: { _count: { select: { episodeArticles: true } } },
  });
  console.log(`✓ Episode ready: ${episode?._count.episodeArticles} articles, ${episode?.audioUrl}`);
  return null;
}

main()
  .catch((error: unknown) => (error instanceof Error ? error.message : String(error)))
  .then((problem) => {
    if (problem) console.error(`✗ ${problem}`);
    process.exit(problem ? 1 : 0);
  });
