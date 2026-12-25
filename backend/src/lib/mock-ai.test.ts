import { describe, it, expect, afterEach, vi } from 'vitest';
import { computeSimilarity } from './content-filter';
import { isMockAI } from './ai-mode';
import { mockAudio, mockEmbedding, mockEpisodeScript, mockSummary } from './mock-ai';
import { getDefaultThreshold } from './user-preferences';
import { createInterestProfileText } from './interest-profile-manager';
import { FIXTURE_ARTICLES } from '../test/rss-fixture';

describe('isMockAI', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('uses real AI unless mock mode is asked for', () => {
    vi.stubEnv('AI_MODE', '');
    expect(isMockAI()).toBe(false);
    vi.stubEnv('AI_MODE', 'mock');
    expect(isMockAI()).toBe(true);
  });

  it('refuses mock mode in production', () => {
    vi.stubEnv('AI_MODE', 'mock');
    vi.stubEnv('NODE_ENV', 'production');
    expect(() => isMockAI()).toThrow('cannot be used');
  });

  it('rejects unknown modes', () => {
    vi.stubEnv('AI_MODE', 'fake');
    expect(() => isMockAI()).toThrow('"openai" or "mock"');
  });
});

describe('mockEmbedding', () => {
  const threshold = getDefaultThreshold() / 100;
  const [chips, , football] = FIXTURE_ARTICLES.map((a) => mockEmbedding(`${a.title}. ${a.content}`));

  it('has the dimensions the database expects and is repeatable', () => {
    expect(chips).toHaveLength(1536);
    expect(mockEmbedding('same text')).toEqual(mockEmbedding('same text'));
  });

  it.each([
    [['technology']],
    [['technology', 'finance']],
    [['technology', 'finance', 'health', 'politics']],
  ])('separates articles on and off topic for %j', (topics) => {
    const profile = mockEmbedding(createInterestProfileText(topics, []));
    expect(computeSimilarity(chips, profile)).toBeGreaterThan(threshold);
    expect(computeSimilarity(football, profile)).toBeLessThan(threshold);
  });

  it('never returns a zero vector', () => {
    expect(computeSimilarity(mockEmbedding(''), mockEmbedding(''))).toBeCloseTo(1);
  });
});

describe('mock text and audio', () => {
  it('summarizes with the first sentences, without HTML', () => {
    expect(mockSummary('Title', '<p>One.</p> <b>Two.</b> Three.')).toBe('One. Two.');
    expect(mockSummary('Title', '')).toBe('Title');
  });

  it('keeps scripts within the time limit', () => {
    const summaries = Array.from({ length: 50 }, (_, i) => ({
      title: `Story ${i}`,
      summary: 'word '.repeat(40).trim(),
    }));
    const script = mockEpisodeScript(summaries, 2);
    expect(script).toContain('Story 0');
    expect(script.split(/\s+/).length).toBeLessThanOrEqual(300);
  });

  it('returns MP3 audio about as long as the script', () => {
    const audio = mockAudio('word '.repeat(300)); // two minutes at 150 words per minute
    expect(audio.readUInt16BE(0) & 0xffe0).toBe(0xffe0); // MPEG frame sync
    const seconds = (audio.length * 8) / 32_000;
    expect(seconds).toBeGreaterThan(105);
    expect(seconds).toBeLessThan(135);
  });
});
