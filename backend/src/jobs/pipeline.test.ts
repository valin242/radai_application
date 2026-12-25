import { describe, it, expect, beforeAll, beforeEach, afterAll, afterEach, vi } from 'vitest';
import { prisma } from '../lib/prisma';
import { updateUserInterestProfile } from '../lib/interest-profile-manager';
import { SYSTEM_USER_EMAIL } from '../lib/system-user';
import { cleanupTestUser, createTestUser } from '../test/setup';
import { FIXTURE_ARTICLES, RssFixture, startRssFixture } from '../test/rss-fixture';
import { configureEpisodeSchedule, startEpisodePipeline } from './pipeline';
import { closeQueues, dailyPipelineQueue, episodeQueueEvents } from './queue';
import { closeWorkers } from './workers';

vi.mock('../lib/audio-storage', () => ({
  AudioStorage: vi.fn(),
  audioStorage: { uploadAudio: vi.fn().mockResolvedValue('https://audio.example/episode.mp3') },
}));

describe('Episode pipeline', () => {
  let fixture: RssFixture;
  let userIds: string[] = [];

  beforeAll(async () => {
    fixture = await startRssFixture();
  });

  afterAll(async () => {
    await fixture.close();
    await closeWorkers();
    await closeQueues();
  });

  beforeEach(() => {
    userIds = [];
  });

  afterEach(async () => {
    await Promise.all(userIds.map(cleanupTestUser));
  });

  async function userWithFeed(email?: string): Promise<string> {
    const user = await createTestUser(email);
    userIds.push(user.id);
    await prisma.feed.create({ data: { userId: user.id, url: fixture.feedUrl } });
    return user.id;
  }

  async function finishOnboarding(userId: string, topics: string[]): Promise<void> {
    await updateUserInterestProfile(userId, topics, []);
    await prisma.userPreferences.update({ where: { userId }, data: { onboardingCompleted: true } });
  }

  async function runPipeline(options: Parameters<typeof startEpisodePipeline>[0]) {
    const job = await startEpisodePipeline(options);
    return job.waitUntilFinished(episodeQueueEvents, 20_000);
  }

  async function episodeTitles(userId: string): Promise<string[]> {
    const episode = await prisma.episode.findFirstOrThrow({
      where: { userId },
      include: { episodeArticles: { include: { article: true } } },
    });
    return episode.episodeArticles.map(({ article }) => article.title).sort();
  }

  it('builds an episode from the articles that match the interest profile', async () => {
    const userId = await userWithFeed();
    await finishOnboarding(userId, ['technology']);

    const result = await runPipeline({ userIds: [userId] });

    expect(result).toEqual({ generated: 1, skipped: 0, failed: 0, errors: [] });
    expect(await episodeTitles(userId)).toEqual([
      FIXTURE_ARTICLES[0].title,
      FIXTURE_ARTICLES[1].title,
    ]);
    const stats = await prisma.filteringStatistics.findFirstOrThrow({ where: { userId } });
    expect(stats).toMatchObject({ includedArticles: 2, filteredOutArticles: 1 });
  }, 30_000);

  it('uses every article when there is no interest profile', async () => {
    const userId = await userWithFeed();

    await runPipeline({ userIds: [userId] });

    expect(await episodeTitles(userId)).toHaveLength(FIXTURE_ARTICLES.length);
  }, 30_000);

  it('makes one episode a day unless forced', async () => {
    const userId = await userWithFeed();

    await runPipeline({ userIds: [userId] });
    expect(await runPipeline({ userIds: [userId] })).toMatchObject({ generated: 0, skipped: 1 });
    expect(await runPipeline({ userIds: [userId], force: true })).toMatchObject({ generated: 1 });
  }, 30_000);

  it('does no work for the account that owns the feed catalog', async () => {
    const systemUserId = await userWithFeed(SYSTEM_USER_EMAIL);

    const result = await runPipeline({ userIds: [systemUserId] });

    expect(result).toEqual({ generated: 0, skipped: 0, failed: 0, errors: [] });
    expect(await prisma.article.count({ where: { feed: { userId: systemUserId } } })).toBe(0);
  }, 30_000);

  it('reports why an episode could not be made', async () => {
    const user = await createTestUser();
    userIds.push(user.id);
    await prisma.feed.create({ data: { userId: user.id, url: fixture.missingUrl } });

    const result = await runPipeline({ userIds: [user.id] });

    expect(result.failed).toBe(1);
    expect(result.errors[0]).toContain('No recent articles found');
  }, 30_000);

  it('adds, replaces and removes the daily schedule', async () => {
    await configureEpisodeSchedule('0 5 * * *', 'America/New_York');
    await configureEpisodeSchedule('30 6 * * *');
    const schedulers = await dailyPipelineQueue.getJobSchedulers();
    expect(schedulers.map((s) => s.pattern)).toEqual(['30 6 * * *']);

    await configureEpisodeSchedule('');
    expect(await dailyPipelineQueue.getJobSchedulers()).toEqual([]);
  });
});
