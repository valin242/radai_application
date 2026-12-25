import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { parseRSSFeed } from './rss-parser';
import { startRssFixture, RssFixture } from '../test/rss-fixture';

describe('RSS Feed Parser', () => {
  let fixture: RssFixture;

  beforeAll(async () => {
    fixture = await startRssFixture();
  });

  afterAll(async () => {
    await fixture.close();
  });

  it('should parse a valid RSS feed and extract articles', async () => {
    const result = await parseRSSFeed(fixture.feedUrl);

    expect(result.success).toBe(true);
    expect(result.articles).toBeDefined();
    expect(result.articles.length).toBeGreaterThan(0);

    // Check first article has required fields
    const firstArticle = result.articles[0];
    expect(firstArticle.title).toBeDefined();
    expect(typeof firstArticle.title).toBe('string');
    expect(firstArticle.content).toBeDefined();
    expect(typeof firstArticle.content).toBe('string');
    expect(firstArticle.url).toBeDefined();
    expect(typeof firstArticle.url).toBe('string');
  });

  it('should handle invalid RSS feed URLs gracefully', async () => {
    const result = await parseRSSFeed(fixture.missingUrl);

    expect(result.success).toBe(false);
    expect(result.articles).toEqual([]);
    expect(result.error).toBeDefined();
    expect(result.error).toContain('Failed to parse RSS feed');
  });

  it('should handle malformed RSS feeds gracefully', async () => {
    const result = await parseRSSFeed(fixture.htmlUrl);

    expect(result.success).toBe(false);
    expect(result.articles).toEqual([]);
    expect(result.error).toBeDefined();
  });

  it('should extract title, content, publishedAt, and url from articles', async () => {
    const result = await parseRSSFeed(fixture.feedUrl);

    expect(result.success).toBe(true);
    expect(result.articles.length).toBeGreaterThan(0);

    result.articles.forEach((article) => {
      expect(article).toHaveProperty('title');
      expect(article).toHaveProperty('content');
      expect(article).toHaveProperty('publishedAt');
      expect(article).toHaveProperty('url');
    });
  });
});
