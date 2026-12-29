import express from 'express';
import request from 'supertest';
import type Redis from 'ioredis';
import { createRateLimiter } from '../middleware/RateLimiter';

/**
 * Minimal Redis stub: supports the multi().incr().pexpire().exec() chain
 * the limiter uses, backed by an in-memory Map so counters actually work.
 */
function createFakeRedis(options?: { failWith?: Error }) {
  const counts = new Map<string, number>();

  const redis = {
    counts,
    multi() {
      const incrKeys: string[] = [];
      const chain = {
        incr(key: string) {
          incrKeys.push(key);
          return chain;
        },
        pexpire(_key: string, _ms: number) {
          return chain;
        },
        exec(): Promise<[Error | null, unknown][]> {
          if (options?.failWith) {
            return Promise.reject(options.failWith);
          }
          return Promise.resolve(
            incrKeys.map((key) => {
              const next = (counts.get(key) ?? 0) + 1;
              counts.set(key, next);
              return [null, next] as [Error | null, unknown];
            }),
          );
        },
      };
      return chain;
    },
  } as unknown as Redis;

  return { redis, counts };
}

function buildApp(redis: Redis) {
  const app = express();
  app.use(createRateLimiter({ redis, anonPerMin: 3, credPerMin: 5 }));

  const publicRouter = express.Router();
  publicRouter.get('/thing', (_req, res) => res.status(200).json({ ok: true }));
  app.use('/xrpc', publicRouter);
  app.use('/mcp', publicRouter);

  const apiRouter = express.Router();
  apiRouter.get('/thing', (_req, res) => res.status(200).json({ ok: true }));
  app.use('/api', apiRouter);

  return app;
}

describe('RateLimiter', () => {
  it('allows requests up to the anonymous limit and rejects the next one', async () => {
    const { redis } = createFakeRedis();
    const app = buildApp(redis);

    for (let i = 0; i < 3; i++) {
      await request(app)
        .get('/xrpc/thing')
        .set('fly-client-ip', '1.1.1.1')
        .expect(200);
    }

    const res = await request(app)
      .get('/xrpc/thing')
      .set('fly-client-ip', '1.1.1.1')
      .expect(429);
    expect(res.headers['retry-after']).toBeDefined();
    expect(res.body.error).toBe('TooManyRequests');
  });

  it('applies the higher credential tier when auth headers are present', async () => {
    const { redis } = createFakeRedis();
    const app = buildApp(redis);

    // 4 requests: over the anon limit (3) but under the cred limit (5)
    for (let i = 0; i < 4; i++) {
      await request(app)
        .get('/xrpc/thing')
        .set('fly-client-ip', '1.1.1.1')
        .set('Authorization', 'Bearer sk_something')
        .expect(200);
    }

    // Same IP without credentials hits its separate, lower window: three
    // pass (anon limit), the fourth is rejected
    for (let i = 0; i < 3; i++) {
      await request(app)
        .get('/xrpc/thing')
        .set('fly-client-ip', '1.1.1.1')
        .expect(200);
    }
    await request(app)
      .get('/xrpc/thing')
      .set('fly-client-ip', '1.1.1.1')
      .expect(429);
  });

  it('tracks windows per IP', async () => {
    const { redis } = createFakeRedis();
    const app = buildApp(redis);

    for (let i = 0; i < 3; i++) {
      await request(app)
        .get('/xrpc/thing')
        .set('fly-client-ip', '1.1.1.1')
        .expect(200);
    }
    // Different IP is unaffected
    await request(app)
      .get('/xrpc/thing')
      .set('fly-client-ip', '2.2.2.2')
      .expect(200);
    // Original IP is still over
    await request(app)
      .get('/xrpc/thing')
      .set('fly-client-ip', '1.1.1.1')
      .expect(429);
  });

  it('does not limit the authenticated /api surface', async () => {
    const { redis } = createFakeRedis();
    const app = buildApp(redis);

    for (let i = 0; i < 10; i++) {
      await request(app)
        .get('/api/thing')
        .set('fly-client-ip', '1.1.1.1')
        .expect(200);
    }
  });

  it('fails open when Redis errors', async () => {
    const { redis } = createFakeRedis({ failWith: new Error('quorum lost') });
    const app = buildApp(redis);

    for (let i = 0; i < 10; i++) {
      await request(app)
        .get('/xrpc/thing')
        .set('fly-client-ip', '1.1.1.1')
        .expect(200);
    }
  });
});
