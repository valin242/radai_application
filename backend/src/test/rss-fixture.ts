import http from 'http';
import { AddressInfo } from 'net';

/** Articles in the fixture feed: two about technology, one about sport. */
export const FIXTURE_ARTICLES = [
  {
    title: 'Chip maker unveils faster AI hardware',
    content:
      'A chip company has unveiled new AI hardware for data centers. Software developers say the technology will make apps faster.',
  },
  {
    title: 'Open source software project reaches milestone',
    content:
      'The programming community is celebrating a new software release. Developers can download the code today.',
  },
  {
    title: 'Local team wins championship match',
    content:
      'The football team won the championship after a late goal. The coach praised every player in the league.',
  },
];

function feedXml(): string {
  const items = FIXTURE_ARTICLES.map(
    ({ title, content }, i) => `
      <item>
        <title>${title}</title>
        <link>https://news.example/articles/${i}</link>
        <pubDate>${new Date(Date.now() - i * 3_600_000).toUTCString()}</pubDate>
        <description>${content}</description>
      </item>`
  ).join('');
  return `<?xml version="1.0"?><rss version="2.0"><channel><title>Fixture</title>${items}</channel></rss>`;
}

export interface RssFixture {
  /** A valid feed. Any path starting with /feed serves it, so tests can have several URLs. */
  feedUrl: string;
  /** An HTML page, not a feed */
  htmlUrl: string;
  /** Responds with 404 */
  missingUrl: string;
  close: () => Promise<void>;
}

/** Serve a small RSS feed locally, so tests do not depend on real news sites. */
export async function startRssFixture(): Promise<RssFixture> {
  const server = http.createServer((request, response) => {
    if (request.url?.startsWith('/feed')) {
      response.setHeader('content-type', 'application/rss+xml');
      response.end(feedXml());
    } else if (request.url === '/page') {
      response.setHeader('content-type', 'text/html');
      response.end('<!doctype html><html><body><p>Not a feed</body></html>');
    } else {
      response.statusCode = 404;
      response.end();
    }
  });
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  const base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;

  return {
    feedUrl: `${base}/feed`,
    htmlUrl: `${base}/page`,
    missingUrl: `${base}/missing`,
    close: () => new Promise((resolve) => server.close(() => resolve())),
  };
}
