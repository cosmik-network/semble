import { beforeEach, describe, expect, it, vi } from 'vitest';
import type {
  ConnectionWithEndpointsAndCurator,
  GetCollectionPageResponse,
} from '@semble/types';
import * as cards from '@/features/cards/lib/dal';
import * as notes from '@/features/notes/lib/dal';
import { canvasKeys } from '@/features/canvas/lib/canvasKeys';
import { linkQuery } from '@/features/canvas/server/canvasServer';
import * as connections from '@/features/connections/lib/dal';
import * as collections from '@/features/collections/lib/dal';
import { apiCanvasServer } from '@/features/canvas/server/apiCanvasServer';
import { createSharedCanvasServer } from '@/features/canvas/server/sharedCanvasServer';
import { getAnnotationPageUrl } from '@/lib/utils/link';
import { testAnnotationCard } from '../harness/fakeServer';

vi.mock('@/features/cards/lib/dal');
vi.mock('@/features/connections/lib/dal');
vi.mock('@/features/notes/lib/dal');
vi.mock('@/features/collections/lib/dal');
vi.mock('@/features/platforms/bluesky/lib/dal');

const SOURCE = 'https://example.com/source';
const OTHER = 'https://example.com/other';
const curator = { id: 'did:plc:curator', name: 'Curator', handle: 'curator' };
const viewer = { id: 'did:plc:viewer', name: 'Viewer', handle: 'viewer' };

function cardConnection(
  id: string,
  cid: string,
  target: string,
): ConnectionWithEndpointsAndCurator {
  return {
    connection: {
      id,
      type: 'SUPPORTS',
      createdAt: '2026-10-01T00:00:00.000Z',
      updatedAt: '2026-10-01T00:00:00.000Z',
      curator,
    },
    source: { type: 'CARD', card: testAnnotationCard({ cid, url: SOURCE }) },
    target: {
      type: 'URL',
      url: target,
      metadata: { url: target },
      urlLibraryCount: 0,
    },
  };
}

beforeEach(() => {
  vi.resetAllMocks();
  vi.mocked(cards.getUrlMetadata).mockResolvedValue({
    metadata: { url: SOURCE, title: 'The source' },
  } as Awaited<ReturnType<typeof cards.getUrlMetadata>>);
});

describe('apiCanvasServer annotations', () => {
  it("should load an annotation's page as its passage, the viewer's note and only its own connections", async () => {
    // Arrange
    const annotation = testAnnotationCard({ url: SOURCE });
    const own = testAnnotationCard({
      id: 'own-card',
      url: SOURCE,
      note: 'My take',
      author: viewer,
    });
    vi.mocked(cards.getAnnotation).mockResolvedValue({
      annotation,
      cid: annotation.cid,
      exact: 'The passage quoted',
    });
    vi.mocked(cards.getAnnotationFromMyLibrary).mockResolvedValue({
      card: own,
    });
    vi.mocked(connections.getConnectionsForUrl).mockResolvedValue({
      connections: [
        cardConnection('mine', annotation.cid, OTHER),
        cardConnection('another passage', 'bafyother', OTHER),
      ],
      pagination: { hasMore: false },
    } as Awaited<ReturnType<typeof connections.getConnectionsForUrl>>);
    const url = getAnnotationPageUrl(annotation.cid);

    // Act
    const link = (await apiCanvasServer.getLinks([url])).get(url)!;

    // Assert
    expect(connections.getConnectionsForUrl).toHaveBeenCalledWith(
      expect.objectContaining({ url: SOURCE, anchorType: 'ANNOTATION' }),
    );
    expect(link).toMatchObject({
      url,
      metadata: { title: 'The source' },
      saved: true,
      note: { id: 'own-card', text: 'My take' },
      annotation: { id: 'own-card', cid: annotation.cid },
    });
    expect(link.connections).toEqual([
      expect.objectContaining({
        id: 'mine',
        sourceUrl: url,
        sourcePage: SOURCE,
        targetUrl: OTHER,
      }),
    ]);
  });

  it("should save an annotation to the viewer's library before connecting by it, when they have no card on it", async () => {
    // Arrange
    const annotation = testAnnotationCard({ url: SOURCE });
    vi.mocked(cards.getAnnotation).mockResolvedValue({
      annotation,
      cid: annotation.cid,
    });
    vi.mocked(cards.getAnnotationFromMyLibrary).mockResolvedValue({});
    vi.mocked(cards.addAnnotationToLibrary).mockResolvedValue({
      annotationCardId: 'saved-card',
    } as Awaited<ReturnType<typeof cards.addAnnotationToLibrary>>);
    vi.mocked(connections.createConnection).mockResolvedValue({
      connectionId: 'c1',
    } as Awaited<ReturnType<typeof connections.createConnection>>);

    // Act
    const id = await apiCanvasServer.createConnection({
      sourceUrl: getAnnotationPageUrl(annotation.cid),
      targetUrl: OTHER,
      type: 'SUPPORTS',
    });

    // Assert
    expect(id).toBe('c1');
    expect(cards.addAnnotationToLibrary).toHaveBeenCalledWith(
      SOURCE,
      annotation.selectors,
      {},
    );
    expect(connections.createConnection).toHaveBeenCalledWith(
      expect.objectContaining({
        source: { type: 'CARD', value: 'saved-card' },
        target: { type: 'URL', value: OTHER },
      }),
    );
  });

  it('should save an unsaved annotation once for connections drawn from it at once', async () => {
    // Arrange
    const annotation = testAnnotationCard({ url: SOURCE });
    vi.mocked(cards.getAnnotation).mockResolvedValue({
      annotation,
      cid: annotation.cid,
    });
    vi.mocked(cards.getAnnotationFromMyLibrary).mockResolvedValue({});
    vi.mocked(cards.addAnnotationToLibrary).mockResolvedValue({
      annotationCardId: 'saved-card',
    } as Awaited<ReturnType<typeof cards.addAnnotationToLibrary>>);
    vi.mocked(connections.createConnection).mockResolvedValue({
      connectionId: 'c1',
    } as Awaited<ReturnType<typeof connections.createConnection>>);
    const from = getAnnotationPageUrl(annotation.cid);

    // Act
    await Promise.all([
      apiCanvasServer.createConnection({
        sourceUrl: from,
        targetUrl: OTHER,
        type: 'SUPPORTS',
      }),
      apiCanvasServer.createConnection({
        sourceUrl: from,
        targetUrl: 'https://example.com/third',
        type: 'SUPPORTS',
      }),
    ]);

    // Assert
    expect(cards.addAnnotationToLibrary).toHaveBeenCalledTimes(1);
    expect(connections.createConnection).toHaveBeenCalledTimes(2);
    expect(cards.removeCardFromLibrary).not.toHaveBeenCalled();
  });

  it('should take back the save when the connection it was for is not made', async () => {
    // Arrange
    const annotation = testAnnotationCard({ url: SOURCE });
    vi.mocked(cards.getAnnotation).mockResolvedValue({
      annotation,
      cid: annotation.cid,
    });
    vi.mocked(cards.getAnnotationFromMyLibrary).mockResolvedValue({});
    vi.mocked(cards.addAnnotationToLibrary).mockResolvedValue({
      annotationCardId: 'saved-card',
    } as Awaited<ReturnType<typeof cards.addAnnotationToLibrary>>);
    vi.mocked(connections.createConnection).mockRejectedValue(
      new Error('Network down'),
    );

    // Act
    const made = apiCanvasServer.createConnection({
      sourceUrl: getAnnotationPageUrl(annotation.cid),
      targetUrl: OTHER,
      type: 'SUPPORTS',
    });

    // Assert
    await expect(made).rejects.toThrow('Network down');
    await vi.waitFor(() =>
      expect(cards.removeCardFromLibrary).toHaveBeenCalledWith('saved-card'),
    );
  });

  it("should fetch every page of a page's annotation connections, once for all its annotations on the board", async () => {
    // Arrange
    const first = testAnnotationCard({ cid: 'bafyfirst', url: SOURCE });
    const second = testAnnotationCard({ cid: 'bafysecond', url: SOURCE });
    vi.mocked(cards.getAnnotation).mockImplementation(async (cid) => ({
      annotation: cid === first.cid ? first : second,
      cid,
    }));
    vi.mocked(cards.getAnnotationFromMyLibrary).mockResolvedValue({});
    vi.mocked(connections.getConnectionsForUrl).mockImplementation(
      async ({ page }) =>
        ({
          connections:
            page === 1
              ? [cardConnection('c1', first.cid, OTHER)]
              : [cardConnection('c2', second.cid, OTHER)],
          pagination: { hasMore: page === 1 },
        }) as Awaited<ReturnType<typeof connections.getConnectionsForUrl>>,
    );
    const urls = [first, second].map((a) => getAnnotationPageUrl(a.cid));

    // Act
    const links = await apiCanvasServer.getLinks(urls);

    // Assert
    expect(connections.getConnectionsForUrl).toHaveBeenCalledTimes(2);
    expect(links.get(urls[0])!.connections!.map((c) => c.id)).toEqual(['c1']);
    expect(links.get(urls[1])!.connections!.map((c) => c.id)).toEqual(['c2']);
  });

  it("should find a shared board annotation's connections past the first page, with its author trimmed", async () => {
    // Arrange
    const annotation = testAnnotationCard({
      cid: 'bafyshared',
      url: SOURCE,
      author: { ...curator, description: 'Not kept on the board' },
    });
    vi.mocked(cards.getAnnotation).mockResolvedValue({
      annotation,
      cid: annotation.cid,
    });
    vi.mocked(connections.getConnectionsForUrl).mockImplementation(
      async ({ page }) =>
        ({
          connections:
            page === 1
              ? [cardConnection('other', 'bafyother', OTHER)]
              : [cardConnection('c1', annotation.cid, OTHER)],
          pagination: { hasMore: page === 1 },
        }) as Awaited<ReturnType<typeof connections.getConnectionsForUrl>>,
    );
    const url = getAnnotationPageUrl(annotation.cid);

    // Act
    const link = (
      await createSharedCanvasServer(viewer.id).getLinks([url])
    ).get(url)!;

    // Assert
    expect(link.connections!.map((c) => c.id)).toEqual(['c1']);
    expect(link.annotation!.author).toEqual(curator);
  });

  it("should keep a collection's annotations as entries named by their page", async () => {
    // Arrange
    const annotation = testAnnotationCard({ note: 'Why it matters' });
    vi.mocked(collections.getCollectionPage).mockResolvedValue({
      id: 'collection-1',
      name: 'Reading',
      author: curator,
      accessType: 'CLOSED',
      cardCount: 1,
      updatedAt: '2026-10-01T00:00:00.000Z',
      urlCards: [annotation],
      pagination: { hasMore: false },
    } as unknown as GetCollectionPageResponse);

    // Act
    const page = await apiCanvasServer.getCollection('collection-1', {
      page: 1,
      limit: 10,
    });

    // Assert
    expect(collections.getCollectionPage).toHaveBeenCalledWith(
      'collection-1',
      expect.objectContaining({ cardTypes: ['URL', 'ANNOTATION'] }),
    );
    expect(page!.entries).toEqual([
      {
        cardId: annotation.id,
        url: getAnnotationPageUrl(annotation.cid),
        author: expect.objectContaining({ id: annotation.author.id }),
        note: { id: annotation.id, text: 'Why it matters' },
      },
    ]);
  });

  it("should find annotations in the viewer's library as well as links", async () => {
    // Arrange
    const annotation = testAnnotationCard();
    vi.mocked(cards.getMyUrlCards).mockResolvedValue({
      cards: [annotation],
      pagination: { hasMore: false },
    } as unknown as Awaited<ReturnType<typeof cards.getMyUrlCards>>);

    // Act
    const { results } = await apiCanvasServer.searchLibrary('passage', 1);

    // Assert
    expect(cards.getMyUrlCards).toHaveBeenCalledWith(
      expect.objectContaining({ cardTypes: ['URL', 'ANNOTATION'] }),
    );
    expect(results).toEqual([
      {
        kind: 'annotation',
        url: getAnnotationPageUrl(annotation.cid),
        annotation,
      },
    ]);
  });

  it('should find annotations across Semble as well as links', async () => {
    // Arrange
    const annotation = testAnnotationCard();
    vi.mocked(connections.searchUrls).mockResolvedValue({
      results: [
        { ...annotation, cardType: 'ANNOTATION', similarity: 0.9 },
        {
          cardType: 'URL',
          url: OTHER,
          metadata: { url: OTHER, title: 'Other' },
          urlLibraryCount: 1,
        },
      ],
      pagination: { hasMore: false },
    } as Awaited<ReturnType<typeof connections.searchUrls>>);

    // Act
    const { results } = await apiCanvasServer.searchEveryone('passage', 1);

    // Assert
    expect(connections.searchUrls).toHaveBeenCalledWith(
      expect.objectContaining({ cardType: 'ALL' }),
    );
    expect(results).toEqual([
      {
        kind: 'annotation',
        url: getAnnotationPageUrl(annotation.cid),
        annotation,
      },
      {
        kind: 'link',
        url: OTHER,
        metadata: { url: OTHER, title: 'Other' },
      },
    ]);
  });
});

describe('shared canvas notes', () => {
  const owner = { id: 'did:plc:owner', name: 'Owner', handle: 'owner' };
  const server = createSharedCanvasServer(owner.id);
  const notesPage = (author: typeof owner, text: string, hasMore = false) =>
    ({
      notes: [{ id: `note-${author.handle}`, note: text, author }],
      pagination: { hasMore },
    }) as Awaited<ReturnType<typeof notes.getNoteCardsForUrl>>;

  beforeEach(() => {
    vi.mocked(connections.getConnectionsForUrl).mockResolvedValue({
      connections: [],
      pagination: { hasMore: false },
    } as unknown as Awaited<
      ReturnType<typeof connections.getConnectionsForUrl>
    >);
  });

  it("should show the owner's note on a link, past the first page of others'", async () => {
    // Arrange
    vi.mocked(notes.getNoteCardsForUrl).mockImplementation(
      async (_url, params) =>
        params?.page === 1
          ? notesPage(curator, 'Someone else', true)
          : notesPage(owner, 'My take'),
    );

    // Act
    const link = (await server.getLinks([OTHER])).get(OTHER)!;

    // Assert
    expect(link.note).toMatchObject({ text: 'My take', author: owner });
  });

  it('should show no note when only others have made one', async () => {
    // Arrange
    vi.mocked(notes.getNoteCardsForUrl).mockResolvedValue(
      notesPage(curator, 'Someone else'),
    );

    // Act
    const link = (await server.getLinks([OTHER])).get(OTHER)!;

    // Assert
    expect(link.note).toBeNull();
  });

  it('should still load a link whose notes fail to', async () => {
    // Arrange
    vi.mocked(notes.getNoteCardsForUrl).mockRejectedValue(new Error('down'));

    // Act
    const link = (await server.getLinks([OTHER])).get(OTHER)!;

    // Assert
    expect(link).toMatchObject({ url: OTHER, note: null });
  });

  it("should show the owner's note on an annotation", async () => {
    // Arrange
    const annotation = testAnnotationCard({ url: SOURCE });
    vi.mocked(cards.getAnnotation).mockResolvedValue({
      annotation,
      cid: annotation.cid,
      exact: 'The passage quoted',
    });
    vi.mocked(cards.getNotesForAnnotation).mockResolvedValue(
      notesPage(owner, 'On the passage'),
    );
    const url = getAnnotationPageUrl(annotation.cid);

    // Act
    const link = (await server.getLinks([url])).get(url)!;

    // Assert
    expect(cards.getNotesForAnnotation).toHaveBeenCalledWith(
      SOURCE,
      'The passage quoted',
      expect.objectContaining({ page: 1 }),
    );
    expect(link.note).toMatchObject({ text: 'On the passage', author: owner });
  });

  it("should cache shared links apart from the viewer's own", () => {
    expect(linkQuery(apiCanvasServer, OTHER).queryKey).toEqual(
      canvasKeys.link(OTHER),
    );
    expect(linkQuery(server, OTHER).queryKey).not.toEqual(
      canvasKeys.link(OTHER),
    );
  });
});
