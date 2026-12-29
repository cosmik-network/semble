import express from 'express';
import request from 'supertest';
import type Redis from 'ioredis';
import { createAnonymousResponseCache } from '../middleware/AnonymousResponseCache';

/**
 * Minimal Redis stub backed by an in-memory Map so cache round-trips
 * actually work in-test.
 */
function createFakeRedis(options?: { failWith?: Error }) {
  const store = new Map<string, string>();

  const redis = {
    store,
    async get(key: string) {
      if (options?.failWith) throw options.failWith;
      return store.get(key) ?? null;
    },
    async setex(key: string, _ttl: number, value: string) {
      store.set(key, value);
    },
  } as unknown as Redis;

  return { redis, store };
}

/** Handler that counts fresh executions and echoes the request query. */
function buildApp(redis: Redis) {
  const app = express();
  let freshCalls = 0;
  app.use(createAnonymousResponseCache({ redis, ttlSeconds: 300 }));

  const handler = (req: express.Request, res: express.Response) => {
    freshCalls++;
    res.status(200).json({ ok: true, url: req.query.url, fresh: true });
  };

  app.get('/xrpc/network.cosmik.card.getUrlMetadata', handler);
  app.get('/api/network.cosmik.search.getSimilarUrls', handler);
  app.get('/xrpc/network.cosmik.card.listByUser', handler);
  app.get('/xrpc/network.cosmik.actor.getMyProfile', handler);

  return { app, freshCallCount: () => freshCalls };
}

const ANON_HEADERS = { 'fly-client-ip': '1.1.1.1' };

describe('AnonymousResponseCache', () => {
  it('serves the second identical anonymous request from cache', async () => {
    const { redis } = createFakeRedis();
    const { app, freshCallCount } = buildApp(redis);

    const first = await request(app)
      .get(
        '/xrpc/network.cosmik.card.getUrlMetadata?url=https://a.example&limit=16',
      )
      .set(ANON_HEADERS)
      .expect(200);
    expect(first.body.fresh).toBe(true);
    expect(first.headers['x-response-cache']).toBeUndefined();
    expect(freshCallCount()).toBe(1);

    const second = await request(app)
      .get(
        '/xrpc/network.cosmik.card.getUrlMetadata?url=https://a.example&limit=16',
      )
      .set(ANON_HEADERS)
      .expect(200);
    expect(second.body).toEqual(first.body);
    expect(second.headers['x-response-cache']).toBe('hit');
    // The cached response must come from the same shape the handler wrote,
    // including the query-derived fields
    expect(second.body.url).toBe('https://a.example');
    expect(freshCallCount()).toBe(1);
  });

  it('shares cache entries across differently-ordered query params', async () => {
    const { redis } = createFakeRedis();
    const { app, freshCallCount } = buildApp(redis);

    await request(app)
      .get(
        '/xrpc/network.cosmik.card.getUrlMetadata?url=https://a.example&limit=16',
      )
      .set(ANON_HEADERS)
      .expect(200);
    await request(app)
      .get(
        '/xrpc/network.cosmik.card.getUrlMetadata?limit=16&url=https://a.example',
      )
      .set(ANON_HEADERS)
      .expect(200)
      .expect('x-response-cache', 'hit');
    expect(freshCallCount()).toBe(1);
  });

  it('never caches credentialed requests (cookie, bearer, api key)', async () => {
    for (const headers of [
      { cookie: 'session=abc' },
      { authorization: 'Bearer sk_x' },
      { 'x-api-key': 'sk_x' },
    ]) {
      const { redis } = createFakeRedis();
      const { app, freshCallCount } = buildApp(redis);
      const send = () =>
        request(app)
          .get('/xrpc/network.cosmik.card.getUrlMetadata?url=https://a.example')
          .set({ ...ANON_HEADERS, ...headers });

      await send().expect(200);
      await send().expect(200);
      expect(freshCallCount()).toBe(2); // both went to the handler
    }
  });

  it('does not cache non-allowlisted routes or non-GET methods', async () => {
    const { redis } = createFakeRedis();
    const { app, freshCallCount } = buildApp(redis);

    // Route outside the allowlist
    await request(app)
      .get('/xrpc/network.cosmik.actor.getMyProfile')
      .set(ANON_HEADERS)
      .expect(200);
    await request(app)
      .get('/xrpc/network.cosmik.actor.getMyProfile')
      .set(ANON_HEADERS)
      .expect(200);
    expect(freshCallCount()).toBe(2);

    // POST on an allowlisted route name
    const app2 = express();
    let posts = 0;
    app2.use(createAnonymousResponseCache({ redis, ttlSeconds: 300 }));
    app2.post('/xrpc/network.cosmik.card.getUrlStats', (_req, res) => {
      posts++;
      res.status(200).json({ ok: true });
    });
    await request(app2)
      .post('/xrpc/network.cosmik.card.getUrlStats')
      .set(ANON_HEADERS)
      .expect(200);
    await request(app2)
      .post('/xrpc/network.cosmik.card.getUrlStats')
      .set(ANON_HEADERS)
      .expect(200);
    expect(posts).toBe(2);
  });

  it('does not cache non-200 responses', async () => {
    const { redis } = createFakeRedis();
    const app = express();
    app.use(createAnonymousResponseCache({ redis, ttlSeconds: 300 }));
    app.get('/xrpc/network.cosmik.card.getUrlMetadata', (_req, res) => {
      res.status(400).json({ error: 'InvalidRequest' });
    });

    await request(app)
      .get('/xrpc/network.cosmik.card.getUrlMetadata?url=x')
      .set(ANON_HEADERS)
      .expect(400);
    await request(app)
      .get('/xrpc/network.cosmik.card.getUrlMetadata?url=x')
      .set(ANON_HEADERS)
      .expect(400);
    // The cached-error test: second call must NOT be a hit
    const res = await request(app)
      .get('/xrpc/network.cosmik.card.getUrlMetadata?url=x')
      .set(ANON_HEADERS)
      .expect(400);
    expect(res.headers['x-response-cache']).toBeUndefined();
  });

  it('fails open when Redis errors', async () => {
    const { redis } = createFakeRedis({ failWith: new Error('redis down') });
    const { app, freshCallCount } = buildApp(redis);

    await request(app)
      .get('/xrpc/network.cosmik.card.getUrlMetadata?url=https://a.example')
      .set(ANON_HEADERS)
      .expect(200);
    await request(app)
      .get('/xrpc/network.cosmik.card.getUrlMetadata?url=https://a.example')
      .set(ANON_HEADERS)
      .expect(200);
    expect(freshCallCount()).toBe(2);
  });
});
