import { describe, it, expect } from 'vitest';
import express from 'express';
import request from 'supertest';
import { createRateLimiter, securityHeaders } from './rate-limit';

describe('Rate limiter & security headers', () => {
  it('sets security headers and enforces rate limit', async () => {
    const app = express();
    app.use(securityHeaders);
    app.use(createRateLimiter({ windowMs: 60_000, max: 2 }));
    app.get('/ping', (_req, res) => res.json({ ok: true }));

    const r1 = await request(app).get('/ping');
    expect(r1.status).toBe(200);
    expect(r1.headers['x-content-type-options']).toBe('nosniff');
    expect(r1.headers['x-ratelimit-remaining']).toBe('1');

    const r2 = await request(app).get('/ping');
    expect(r2.status).toBe(200);
    expect(r2.headers['x-ratelimit-remaining']).toBe('0');

    const r3 = await request(app).get('/ping');
    expect(r3.status).toBe(429);
    expect(r3.body.error).toBe('rate_limit_exceeded');
  });
});
