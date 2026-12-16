import { describe, it, expect, vi, beforeEach } from 'vitest';
import express from 'express';
import request from 'supertest';

vi.mock('../db/index', () => ({
  db: {
    select: () => ({
      from: () => ({
        where: () => ({
          orderBy: () => ({
            limit: async () => [
              {
                slug: 'test-gaming-news',
                title: 'Test & Gaming News',
                excerpt: 'Summary <here>',
                publishedAt: new Date('2026-12-16T00:00:00Z'),
                updatedAt: new Date('2026-12-16T00:00:00Z'),
              },
            ],
          }),
        }),
      }),
    }),
  },
}));

import { seoRouter } from './seo';

describe('SEO & Syndication routes', () => {
  let app: express.Express;

  beforeEach(() => {
    app = express();
    app.use(seoRouter);
  });

  it('GET /sitemap.xml returns valid XML with static and article URLs', async () => {
    const res = await request(app).get('/sitemap.xml');
    expect(res.status).toBe(200);
    expect(res.headers['content-type']).toContain('application/xml');
    expect(res.text).toContain('<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">');
    expect(res.text).toContain('/discover</loc>');
    expect(res.text).toContain('/article/test-gaming-news</loc>');
  });

  it('GET /rss.xml returns valid RSS 2.0 XML with escaped entities', async () => {
    const res = await request(app).get('/rss.xml');
    expect(res.status).toBe(200);
    expect(res.headers['content-type']).toContain('application/rss+xml');
    expect(res.text).toContain('<rss version="2.0">');
    expect(res.text).toContain('<title>Test &amp; Gaming News</title>');
    expect(res.text).toContain('<description>Summary &lt;here&gt;</description>');
  });
});
