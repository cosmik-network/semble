import { LivtetMetadataService } from '../../infrastructure/LivtetMetadataService';
import { URL } from '../../domain/value-objects/URL';

const PAGE_HTML = `
<html><head>
<title>A Book About Mycology — Livtet</title>
<meta name="description" content="Curated by a mushroom enthusiast.">
<meta property="og:image" content="https://livtet.com/cover.jpg">
</head><body>app shell</body></html>
`;

function mockFetchResponse(props: {
  ok?: boolean;
  status?: number;
  contentType?: string;
  body?: string;
}) {
  return {
    ok: props.ok ?? true,
    status: props.status ?? 200,
    headers: {
      get: (name: string) =>
        name.toLowerCase() === 'content-type'
          ? (props.contentType ?? 'text/html; charset=utf-8')
          : null,
    },
    text: async () => props.body ?? '',
  } as unknown as Response;
}

function livtetUrl() {
  return URL.create(
    'https://www.livtet.com/book/did:plc:e2x3ihw2ntxt7pcgzmtu3abi/3n3ea6rmqn6xh',
  ).unwrap();
}

describe('LivtetMetadataService', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  describe('canHandle', () => {
    it('matches livtet.com and subdomains', () => {
      expect(LivtetMetadataService.canHandle('https://livtet.com/x')).toBe(
        true,
      );
      expect(
        LivtetMetadataService.canHandle('https://www.livtet.com/book/a'),
      ).toBe(true);
    });

    it('rejects other hosts and invalid URLs', () => {
      expect(LivtetMetadataService.canHandle('https://notlivtet.com/a')).toBe(
        false,
      );
      expect(LivtetMetadataService.canHandle('https://example.com')).toBe(
        false,
      );
      expect(LivtetMetadataService.canHandle('not a url')).toBe(false);
    });
  });

  describe('skip mode (the in-file default)', () => {
    it('declines immediately without any outbound fetch', async () => {
      const fetchSpy = jest.spyOn(global, 'fetch');

      const result = await new LivtetMetadataService().fetchMetadata(
        livtetUrl(),
      );

      expect(result.isErr()).toBe(true);
      expect(result.isErr() ? result.error.message : '').toContain(
        'LIVTET_METADATA_FETCH_MODE=skip',
      );
      expect(fetchSpy).not.toHaveBeenCalled();
    });
  });

  describe('fetchMetadata (direct mode)', () => {
    it('extracts title, description and og:image from the page', async () => {
      const fetchSpy = jest
        .spyOn(global, 'fetch')
        .mockResolvedValue(mockFetchResponse({ body: PAGE_HTML }));

      const result = await new LivtetMetadataService('direct').fetchMetadata(
        livtetUrl(),
      );

      expect(result.isOk()).toBe(true);
      const metadata = result.unwrap();
      expect(metadata.title).toBe('A Book About Mycology — Livtet');
      expect(metadata.description).toBe('Curated by a mushroom enthusiast.');
      expect(metadata.imageUrl).toBe('https://livtet.com/cover.jpg');
      expect(metadata.siteName).toBe('Livtet');
      // The direct fetch must carry a timeout signal (900ms budget,
      // folded into the signal by fetchWithTimeout)
      const initArg = fetchSpy.mock.calls[0]![1] as RequestInit;
      expect(initArg.signal).toBeDefined();
    });

    it('fails on non-200 responses without parsing', async () => {
      jest
        .spyOn(global, 'fetch')
        .mockResolvedValue(mockFetchResponse({ ok: false, status: 404 }));

      const result = await new LivtetMetadataService('direct').fetchMetadata(
        livtetUrl(),
      );
      expect(result.isErr()).toBe(true);
      expect(result.isErr() ? result.error.message : '').toContain('404');
    });

    it('fails on non-HTML content types', async () => {
      jest
        .spyOn(global, 'fetch')
        .mockResolvedValue(
          mockFetchResponse({ contentType: 'application/json' }),
        );

      const result = await new LivtetMetadataService('direct').fetchMetadata(
        livtetUrl(),
      );
      expect(result.isErr()).toBe(true);
      expect(result.isErr() ? result.error.message : '').toContain('non-HTML');
    });

    it('fails when the page has no extractable title or description', async () => {
      jest
        .spyOn(global, 'fetch')
        .mockResolvedValue(
          mockFetchResponse({
            body: '<html><body><div id="root"></div></body></html>',
          }),
        );

      const result = await new LivtetMetadataService('direct').fetchMetadata(
        livtetUrl(),
      );
      expect(result.isErr()).toBe(true);
      expect(result.isErr() ? result.error.message : '').toContain(
        'no extractable title',
      );
    });

    it('fails on fetch errors (timeout, network)', async () => {
      jest
        .spyOn(global, 'fetch')
        .mockRejectedValue(
          new Error('The operation was aborted due to timeout'),
        );

      const result = await new LivtetMetadataService('direct').fetchMetadata(
        livtetUrl(),
      );
      expect(result.isErr()).toBe(true);
      expect(result.isErr() ? result.error.message : '').toContain('aborted');
    });
  });
});
