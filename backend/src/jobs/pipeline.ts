import { FlowProducer, Job } from 'bullmq';
import { redisOptions } from '../config/redis';
import { createLogger } from '../lib/logger';
import {
  JobType,
  articleFetchQueue,
  dailyPipelineQueue,
  embeddingQueue,
  episodeQueue,
  summarizationQueue,
} from './queue';

const logger = createLogger({ component: 'episode-pipeline' });
const SCHEDULER_ID = 'daily-episodes';

const flowProducer = new FlowProducer({ connection: redisOptions });

/**
 * Queue the full run: fetch articles, summarize them, embed them, then generate episodes.
 *
 * BullMQ runs a parent job only once its children are done, so the steps are nested with the
 * last one outermost. A failed step does not stop the ones after it: they work with whatever
 * articles are already stored.
 *
 * @param options.userIds - Only these users (default: everyone)
 * @param options.force - Generate even for users who already have an episode today
 * @returns the final job, which finishes when the episodes are ready
 */
export async function startEpisodePipeline(
  options: { userIds?: string[]; force?: boolean } = {}
): Promise<Job> {
  const { userIds, force } = options;
  const continueOnFailure = { ignoreDependencyOnFailure: true };

  const flow = await flowProducer.add(
    {
      name: JobType.GENERATE_EPISODES,
      queueName: JobType.GENERATE_EPISODES,
      data: { userIds, force },
      children: [
        {
          name: JobType.GENERATE_EMBEDDINGS,
          queueName: JobType.GENERATE_EMBEDDINGS,
          data: {},
          opts: continueOnFailure,
          children: [
            {
              name: JobType.SUMMARIZE_ARTICLES,
              queueName: JobType.SUMMARIZE_ARTICLES,
              data: {},
              opts: continueOnFailure,
              children: [
                {
                  name: JobType.FETCH_ARTICLES,
                  queueName: JobType.FETCH_ARTICLES,
                  data: { userIds },
                  opts: continueOnFailure,
                },
              ],
            },
          ],
        },
      ],
    },
    {
      // Flows do not pick up each queue's default options (retries, retention) by themselves
      queuesOptions: Object.fromEntries(
        [articleFetchQueue, summarizationQueue, embeddingQueue, episodeQueue].map((queue) => [
          queue.name,
          { defaultJobOptions: queue.opts.defaultJobOptions },
        ])
      ),
    }
  );

  return flow.job;
}

/**
 * Set when everyone's daily episode is generated. The schedule is stored in Redis, so passing
 * no pattern also removes one left over from an earlier run.
 *
 * @param cron - Cron expression, e.g. "0 5 * * *" for 5 a.m. Empty or missing turns it off.
 * @param timeZone - IANA time zone, e.g. "America/New_York" (default: the server's)
 */
export async function configureEpisodeSchedule(cron?: string, timeZone?: string): Promise<void> {
  if (!cron?.trim()) {
    await dailyPipelineQueue.removeJobScheduler(SCHEDULER_ID);
    logger.info('Daily episodes are off: EPISODE_SCHEDULE is not set');
    return;
  }

  await dailyPipelineQueue.upsertJobScheduler(SCHEDULER_ID, {
    pattern: cron.trim(),
    ...(timeZone?.trim() && { tz: timeZone.trim() }),
  });
  const scheduler = await dailyPipelineQueue.getJobScheduler(SCHEDULER_ID);
  logger.info('Daily episodes scheduled', {
    schedule: cron.trim(),
    nextRun: scheduler?.next && new Date(scheduler.next).toISOString(),
  });
}

export async function closePipeline(): Promise<void> {
  await flowProducer.close();
}
