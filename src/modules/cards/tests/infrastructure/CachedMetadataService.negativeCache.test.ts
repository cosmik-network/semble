import type Redis from 'ioredis';
import { CachedMetadataService } from '../../infrastructure/CachedMetadataService';
import { IMetadataService } from '../../domain/services/IMetadataService';
import { UrlMetadata } from '../../domain/value-objects/UrlMetadata';
import { URL } from '../../domain/value-objects/URL';
import { Result, ok, err } from '../../../../shared/core/Result';

function createFakeRedis() {
  const store = new Map<string, string>();
  const redis = {
    store,
    async get(key: string) {
      return store.get(key) ?? null;
    },
    async set(key: string, value: string) {
      store.set(key, value);
    },
    async setex(key: string, ttl: number, value: string) {
      expect(ttl).toBeGreaterThan(0);
      store.set(key, value);
    },
    async del(key: string) {
      store.delete(key);
    },
  } as unknown as Redis;
  return { redis, store };
}

const TEST_URL = URL.create('https://livtet.com/book/did:plc:abc/xyz').unwrap();

function makeUnderlying(failures: number) {
  let calls = 0;
  const service: IMetadataService = {
    async fetchMetadata(_url: URL): Promise<Result<UrlMetadata>> {
      calls++;
      if (calls <= failures) {
        return err(new Error('upstream 417: origin rate-limited the fetch'));
      }
      return ok(
        UrlMetadata.create({
          url: _url.value,
          title: 'A Book',
          retrievedAt: new Date(),
        }).unwrap(),
      );
    },
    async isAvailable() {
      return true;
    },
  };
  return { service, callCount: () => calls };
}

describe('CachedMetadataService negative caching', () => {
  it('caches a failed fetch and does not re-call the upstream for an hour', async () => {
    const { redis, store } = createFakeRedis();
    const { service, callCount } = makeUnderlying(/*failures*/ 99);

    const cached = new CachedMetadataService(service, redis, 'test', 3600);

    const first = await cached.fetchMetadata(TEST_URL);
    expect(first.isErr()).toBe(true);
    expect(callCount()).toBe(1);
    // A negative envelope was written
    expect(store.size).toBe(1);
    const entry = JSON.parse(Array.from(store.values())[0]!);
    expect(entry.__negative).toBe(true);

    // Second call: served from the negative cache, upstream untouched
    const second = await cached.fetchMetadata(TEST_URL);
    expect(second.isErr()).toBe(true);
    expect(second.isErr() ? second.error.message : '').toContain('417');
    expect(callCount()).toBe(1);
  });

  it('bypasses the negative entry when the caller requests a fresh fetch', async () => {
    const { redis } = createFakeRedis();
    // Fails once, then succeeds: the refresh should recover
    const { service, callCount } = makeUnderlying(/*failures*/ 1);
    const cached = new CachedMetadataService(service, redis, 'test', 3600);

    await cached.fetchMetadata(TEST_URL); // fail + negative-cache
    expect(callCount()).toBe(1);

    const refreshed = await cached.fetchMetadata(TEST_URL, true);
    expect(refreshed.isOk()).toBe(true);
    expect(callCount()).toBe(2);
  });

  it('still caches successes and serves them from cache', async () => {
    const { redis, store } = createFakeRedis();
    const { service, callCount } = makeUnderlying(/*failures*/ 0);
    const cached = new CachedMetadataService(service, redis, 'test', 3600);

    const first = await cached.fetchMetadata(TEST_URL);
    expect(first.isOk()).toBe(true);
    expect(callCount()).toBe(1);

    const second = await cached.fetchMetadata(TEST_URL);
    expect(second.isOk()).toBe(true);
    expect(second.isOk() ? second.value.title : '').toBe('A Book');
    expect(callCount()).toBe(1);
    // Successes are stored as plain metadata, never as negative envelopes
    const entry = JSON.parse(Array.from(store.values())[0]!);
    expect(entry.__negative).toBeUndefined();
  });
});
