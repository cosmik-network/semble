import {
  CompositeMetadataService,
  DefaultServicePreference,
  UrlOverrideMetadataSource,
} from '../../infrastructure/CompositeMetadataService';
import { IMetadataService } from '../../domain/services/IMetadataService';
import { UrlMetadata } from '../../domain/value-objects/UrlMetadata';
import { URL } from '../../domain/value-objects/URL';
import { Result, ok, err } from '../../../../shared/core/Result';

const LIVTET_URL = URL.create(
  'https://www.livtet.com/book/did:plc:abc/xyz',
).unwrap();
const OTHER_URL = URL.create('https://example.com/article').unwrap();

/** IMetadataService fake that records calls and returns a fixed result. */
function fakeService(
  result: () => Result<UrlMetadata>,
): IMetadataService & { calls: () => number } {
  let count = 0;
  const service: IMetadataService & { calls: () => number } = {
    async fetchMetadata(_url: URL): Promise<Result<UrlMetadata>> {
      count++;
      return result();
    },
    async isAvailable() {
      return true;
    },
    calls: () => count,
  };
  return service;
}

const success = (): Result<UrlMetadata> =>
  ok(
    UrlMetadata.create({
      url: 'https://irrelevant.example',
      title: 'Some Title',
      retrievedAt: new Date(),
    }).unwrap(),
  );

describe('CompositeMetadataService exclusive overrides', () => {
  it('never calls the general services when an exclusive override handles the URL', async () => {
    const iframely = fakeService(success);
    const citoid = fakeService(success);
    const override: UrlOverrideMetadataSource = {
      name: 'Livtet',
      canHandle: (url) => url.value.includes('livtet.com'),
      service: fakeService(success),
      exclusive: true,
    };

    const composite = new CompositeMetadataService(iframely, citoid, {
      defaultService: DefaultServicePreference.IFRAMELY,
      urlOverrides: [override],
    });

    const result = await composite.fetchMetadata(LIVTET_URL, false, 'slow');

    expect(result.isOk()).toBe(true);
    expect(iframely.calls()).toBe(0);
    expect(citoid.calls()).toBe(0);
    // The override itself handled the URL
    expect(
      (override.service as unknown as { calls: () => number }).calls(),
    ).toBe(1);
  });

  it('returns the override failure as terminal when it fails', async () => {
    const iframely = fakeService(success);
    const citoid = fakeService(success);
    const failingOverride: UrlOverrideMetadataSource = {
      name: 'Livtet',
      canHandle: (url) => url.value.includes('livtet.com'),
      service: fakeService(() => err(new Error('no extractable title'))),
      exclusive: true,
    };

    const composite = new CompositeMetadataService(iframely, citoid, {
      defaultService: DefaultServicePreference.IFRAMELY,
      urlOverrides: [failingOverride],
    });

    const result = await composite.fetchMetadata(LIVTET_URL, false, 'slow');

    // No fallback to general services — the failure is the answer
    expect(result.isErr()).toBe(true);
    expect(result.isErr() ? result.error.message : '').toContain(
      'Livtet metadata unavailable',
    );
    expect(iframely.calls()).toBe(0);
    expect(citoid.calls()).toBe(0);
  });

  it('still routes non-matching URLs through the general services', async () => {
    const iframely = fakeService(success);
    const citoid = fakeService(success);
    const override: UrlOverrideMetadataSource = {
      name: 'Livtet',
      canHandle: (url) => url.value.includes('livtet.com'),
      service: fakeService(success),
      exclusive: true,
    };

    const composite = new CompositeMetadataService(iframely, citoid, {
      defaultService: DefaultServicePreference.IFRAMELY,
      urlOverrides: [override],
    });

    const result = await composite.fetchMetadata(OTHER_URL, false, 'slow');

    expect(result.isOk()).toBe(true);
    expect(iframely.calls()).toBe(1);
    expect(citoid.calls()).toBe(1);
  });
});
