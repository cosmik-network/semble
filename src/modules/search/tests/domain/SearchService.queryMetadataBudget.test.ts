import { SearchService } from '../../domain/services/SearchService';
import { URL } from '../../../cards/domain/value-objects/URL';
import { Result, ok, err } from '../../../../shared/core/Result';

// The 2026-12-29 Livtet incident: a client polling getSimilarUrls with
// novel URLs blocked every request on iframely/citoid until the web
// process stopped accepting connections. The query-URL metadata fetch
// must respect a hard budget and fall back to querying on the URL text.
const QUERY_URL = 'https://livtet.example/book/did:plc:abc/3n3ea6rmqn6xh';

function makeService(metadata: { fetchMetadata: jest.Mock }) {
  const semanticSearchCards = jest.fn(
    async (_params: { query: string }) => ok([]) as Result<never[]>,
  );
  const vectorDatabase = { semanticSearchCards } as any;
  const cardQueryRepository = {
    getAnnotationCardsByPassages: jest.fn(async () => new Map()),
    getBatchUrlLibraryInfo: jest.fn(async () => new Map()),
    getUrlTypes: jest.fn(async () => new Map()),
  } as any;
  const service = new SearchService(
    vectorDatabase,
    metadata as any,
    cardQueryRepository,
  );
  return { service, semanticSearchCards };
}

describe('SearchService query-metadata budget', () => {
  it('falls back to the URL itself as query text when metadata exceeds the budget', async () => {
    // Never resolves: simulates a wedged iframely/citoid upstream
    const metadata = {
      fetchMetadata: jest.fn(() => new Promise(() => {})),
    };
    const { service, semanticSearchCards } = makeService(metadata);

    const start = Date.now();
    const result = await service.findSimilarCards(
      URL.create(QUERY_URL).unwrap(),
      { limit: 10 },
    );
    const elapsed = Date.now() - start;

    expect(result.isOk()).toBe(true);
    // Budget is 1s — the request must not block on the hung upstream
    expect(elapsed).toBeGreaterThanOrEqual(950);
    expect(elapsed).toBeLessThan(2500);
    expect(semanticSearchCards).toHaveBeenCalledTimes(1);
    expect(semanticSearchCards.mock.calls[0]![0].query).toBe(QUERY_URL);
  });

  it('uses metadata text as the query when it resolves within the budget', async () => {
    const metadata = {
      fetchMetadata: jest.fn(async () =>
        ok({
          title: 'Wild About Mushrooms',
          description: 'A Mycological Society cookbook',
        } as any),
      ),
    };
    const { service, semanticSearchCards } = makeService(metadata);

    const result = await service.findSimilarCards(
      URL.create(QUERY_URL).unwrap(),
      { limit: 10 },
    );

    expect(result.isOk()).toBe(true);
    expect(semanticSearchCards.mock.calls[0]![0].query).toBe(
      'Wild About Mushrooms A Mycological Society cookbook',
    );
  });

  it('treats a metadata error as no-metadata and queries on the URL', async () => {
    const metadata = {
      fetchMetadata: jest.fn(async () => err(new Error('upstream down'))),
    };
    const { service, semanticSearchCards } = makeService(metadata);

    const result = await service.findSimilarCards(
      URL.create(QUERY_URL).unwrap(),
      { limit: 10 },
    );

    expect(result.isOk()).toBe(true);
    expect(semanticSearchCards.mock.calls[0]![0].query).toBe(QUERY_URL);
  });
});
