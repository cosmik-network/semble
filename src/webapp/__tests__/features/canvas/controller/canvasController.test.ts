import { afterEach, describe, expect, it, onTestFinished, vi } from 'vitest';
import { focusManager } from '@tanstack/react-query';
import {
  cardNotes,
  savedPageBounds,
} from '@/features/canvas/shapes/linkCard/cardNotes';
import {
  DefaultColorStyle,
  DefaultDashStyle,
  createShapeId,
  toRichText,
  type TLArrowShape,
  type TLFrameShape,
  type TLNoteShape,
  type TLShapeId,
} from 'tldraw';
import { CONNECTION_TYPE_MENU } from '@/features/canvas/controller/connectionEdits';
import { COLLECTION_NOT_FOUND } from '@/features/canvas/controller/collectionFrames';
import {
  LINK_CHANGES_CHANNEL,
  type LinkChange,
} from '@/features/canvas/lib/linkChanges';
import { canvasKeys } from '@/features/canvas/lib/canvasKeys';
import {
  arrowMiddle,
  arrowPhases,
} from '@/features/canvas/shapes/connectionArrow/connectionArrows';
import { CONNECTION_TYPES } from '@/features/connections/const/connectionTypes';
import { cardKeys } from '@/features/cards/lib/cardKeys';
import {
  linkSearchQuery,
  type CollectionEntry,
  type LinkConnection,
  type LinkInfo,
} from '@/features/canvas/server/canvasServer';
import type { LinkCardShape } from '@/features/canvas/shapes/linkCard/LinkCardShapeUtil';
import { detailLevel } from '@/features/canvas/shapes/detailLevel';
import {
  LINK_CARD_TYPE,
  entryCardOf,
  linkCardPreview,
} from '@/features/canvas/model/linkCards';
import { getAnnotationPageUrl, getCollectionPageUrl } from '@/lib/utils/link';
import type {
  CanvasDocument,
  CanvasStorage,
} from '@/features/canvas/storage/canvasStorage';
import { createTestBoard, type TestBoard } from '../harness/createTestBoard';
import {
  APP_ORIGIN,
  FakeServer,
  VIEWER_DID,
  testAnnotationCard,
  testAnnotationLink,
  testCollection,
  testLink,
  testPost,
} from '../harness/fakeServer';

const NEWER_DOCUMENT: CanvasDocument = {
  schema: { schemaVersion: 2, sequences: { 'semble.shape.link-card': 1 } },
  store: {},
};

// Opens the board in a newer app's tab, takes it over and saves; the caller
// closes it
async function saveFromNewerApp(storage: CanvasStorage, canvasId: string) {
  const newerApp = storage.openBoard(
    canvasId,
    {
      ownerDid: 'did:plc:tester',
      runningSchema: NEWER_DOCUMENT.schema,
      source: {
        getDocument: () => NEWER_DOCUMENT,
        getSession: () => ({ editor: {} }),
        getThumbnail: async () => null,
        reportPendingChanges() {},
      },
    },
    {
      onLoad() {},
      onRemoteSave() {},
      onRoleChange() {},
      onTakenOver() {},
      onSaveError() {},
    },
  );
  await newerApp.opened;
  await newerApp.takeOver();
  newerApp.documentChanged();
  return newerApp;
}

let board: TestBoard;
// A second tab on the same board, when a test opens one
let otherTab: TestBoard | undefined;

afterEach(async () => {
  await board?.dispose();
  await otherTab?.dispose();
  otherTab = undefined;
  vi.unstubAllEnvs();
});

// ─────────────────────────────────────────────
// attachCanvasController
// ─────────────────────────────────────────────
// As a change made in another tab arrives
function fromAnotherTab(change: LinkChange) {
  const channel = new BroadcastChannel(LINK_CHANGES_CHANNEL);
  channel.postMessage(change);
  channel.close();
}

describe('attachCanvasController', () => {
  it('should let the user sketch without calling the server', async () => {
    // Arrange
    board = await createTestBoard();

    // Act
    board.editor.createShapes([
      { type: 'note', x: 0, y: 0 },
      { type: 'text', x: 300, y: 0 },
      { type: 'frame', x: 0, y: 400, props: { w: 400, h: 300 } },
    ]);
    board.editor.setCurrentTool('draw');
    board.drag([600, 600], [700, 650]);

    // Assert
    const types = board.editor
      .getCurrentPageShapes()
      .map((shape) => shape.type)
      .sort();
    expect(types).toEqual(['draw', 'frame', 'note', 'text']);
    expect(board.server.calls).toEqual([]);
  });

  it('should restore shapes, camera and selection when the board is reopened', async () => {
    // Arrange
    const first = await createTestBoard();
    const noteId = createShapeId();
    first.editor.createShape({ id: noteId, type: 'note', x: 40, y: 80 });
    first.editor.select(noteId);
    first.editor.setCamera({ x: -120, y: 60, z: 1.5 });
    await first.dispose();

    // Act
    board = await createTestBoard({
      storage: first.storage,
      canvasId: first.canvasId,
    });

    // Assert
    expect(board.status).toBe('ready');
    expect(board.editor.getShape(noteId)).toMatchObject({ x: 40, y: 80 });
    expect(board.editor.getSelectedShapeIds()).toEqual([noteId]);
    expect(board.editor.getCamera()).toMatchObject({ x: -120, y: 60, z: 1.5 });
  });

  it('should save changes that did not come from the user', async () => {
    // Arrange
    const first = await createTestBoard();
    const noteId = createShapeId();

    // Act
    first.editor.store.mergeRemoteChanges(() => {
      first.editor.createShape({ id: noteId, type: 'note' });
    });
    await first.dispose();
    board = await createTestBoard({
      storage: first.storage,
      canvasId: first.canvasId,
    });

    // Assert
    expect(board.editor.getShape(noteId)).toBeDefined();
  });

  it('should not save a board that was only opened', async () => {
    // Arrange
    const first = await createTestBoard();
    first.editor.createShape({ type: 'note' });
    await first.dispose();
    const [saved] = await first.storage.listCanvases('did:plc:tester');

    // Act
    board = await createTestBoard({
      storage: first.storage,
      canvasId: first.canvasId,
    });
    await board.dispose();
    const [reopened] = await first.storage.listCanvases('did:plc:tester');

    // Assert
    expect(reopened.updatedAt).toBe(saved.updatedAt);
  });

  it('should leave a board saved by a newer app untouched', async () => {
    // Arrange
    const first = await createTestBoard();
    await first.dispose();
    const newerApp = await saveFromNewerApp(first.storage, first.canvasId);
    await newerApp.close();

    // Act
    board = await createTestBoard({
      storage: first.storage,
      canvasId: first.canvasId,
    });
    board.editor.createShape({ type: 'note' });
    await board.dispose();

    // Assert
    expect(board.status).toBe('newer-version');
    expect(
      await first.storage.openCanvas(first.canvasId, NEWER_DOCUMENT.schema),
    ).toMatchObject({ document: NEWER_DOCUMENT });
  });
  it('should list a thumbnail of the board once it is left', async () => {
    // Arrange
    const first = await createTestBoard();
    const empty = await createTestBoard({ storage: first.storage });
    first.editor.createShape({ type: 'note' });

    // Act
    await first.dispose();
    await empty.dispose();
    const listed = await first.storage.listCanvases('did:plc:tester');

    // Assert
    const thumbnailOf = (id: string) =>
      listed.find((canvas) => canvas.id === id)?.thumbnail;
    expect(thumbnailOf(first.canvasId)).toMatch(/^data:image\/jpeg;base64,/);
    expect(thumbnailOf(empty.canvasId)).toBeNull();
  });

  it('should open a board already open in another tab as read-only', async () => {
    // Arrange
    board = await createTestBoard();

    // Act
    otherTab = await board.openInAnotherTab();

    // Assert
    expect(board.editor.getIsReadonly()).toBe(false);
    expect(otherTab.editor.getIsReadonly()).toBe(true);
  });

  it("should show the writer's saves in a read-only tab", async () => {
    // Arrange
    board = await createTestBoard();
    otherTab = await board.openInAnotherTab();
    const noteId = createShapeId();

    // Act
    board.editor.createShape({ id: noteId, type: 'note', x: 40, y: 80 });

    // Assert
    await vi.waitFor(() =>
      expect(otherTab!.editor.getShape(noteId)).toMatchObject({ x: 40, y: 80 }),
    );
  });

  it("should apply only what changed in the writer's saves to a read-only tab", async () => {
    // Arrange
    board = await createTestBoard();
    const keptId = createShapeId();
    const deletedId = createShapeId();
    board.editor.createShapes([
      { id: keptId, type: 'note', x: 0, y: 0 },
      { id: deletedId, type: 'note', x: 300, y: 0 },
    ]);
    otherTab = await board.openInAnotherTab();
    await vi.waitFor(() =>
      expect(otherTab!.editor.getShape(deletedId)).toBeDefined(),
    );
    const keptBefore = otherTab.editor.getShape(keptId);

    // Act
    board.editor.deleteShape(deletedId);

    // Assert
    await vi.waitFor(() =>
      expect(otherTab!.editor.getShape(deletedId)).toBeUndefined(),
    );
    expect(otherTab.editor.getShape(keptId)).toBe(keptBefore);
  });

  it('should hand writing to a tab that takes over, leaving the former writer read-only', async () => {
    // Arrange
    board = await createTestBoard();
    otherTab = await board.openInAnotherTab();
    const keptId = createShapeId();
    const refusedId = createShapeId();

    // Act
    await otherTab.takeOver();
    await vi.waitFor(() => expect(board.editor.getIsReadonly()).toBe(true));
    otherTab.editor.createShape({ id: keptId, type: 'note' });
    board.editor.store.mergeRemoteChanges(() => {
      board.editor.createShape({ id: refusedId, type: 'note' });
    });
    const takenOver = otherTab;
    const formerWriter = board;
    await takenOver.dispose();
    await board.dispose();
    board = await createTestBoard({
      storage: board.storage,
      canvasId: board.canvasId,
    });

    // Assert
    expect(takenOver.editor.getIsReadonly()).toBe(false);
    expect(formerWriter.timesTakenOver).toBe(1);
    expect(board.editor.getShape(keptId)).toBeDefined();
    expect(board.editor.getShape(refusedId)).toBeUndefined();
  });

  it('should stop showing a board a newer app has saved since', async () => {
    // Arrange
    board = await createTestBoard();
    otherTab = await board.openInAnotherTab();

    // Act
    const newerApp = await saveFromNewerApp(
      board.storageInAnotherTab(),
      board.canvasId,
    );

    // Assert
    await vi.waitFor(() => expect(otherTab!.status).toBe('newer-version'));
    await vi.waitFor(() => expect(board.status).toBe('newer-version'));
    expect(board.editor.getIsReadonly()).toBe(true);
    await newerApp.close();
  });
});

// ─────────────────────────────────────────────
// Link cards
// ─────────────────────────────────────────────
describe('link cards', () => {
  const linkOf = (url: string) =>
    board.queryClient.getQueryData<LinkInfo>(canvasKeys.link(url));

  it('should place a pasted link at the centre of the view', async () => {
    // Arrange
    board = await createTestBoard();
    board.editor.setCamera({ x: -400, y: 250, z: 1 });

    // Act
    await board.pasteUrl('https://example.com/article');
    const [placed] = board.linkCards();
    await vi.waitFor(() =>
      expect(board.editor.getShape(placed.id)!.props).not.toMatchObject({
        h: placed.props.h,
      }),
    );

    // Assert
    const [card] = board.linkCards();
    expect(card.props.url).toBe('https://example.com/article');
    const center = board.editor.getShapePageBounds(card)!.center;
    const viewCenter = board.editor.getViewportPageBounds().center;
    expect(center.x).toBeCloseTo(viewCenter.x);
    expect(center.y).toBeCloseTo(viewCenter.y);
  });

  it('should place a dropped link where it was dropped', async () => {
    // Arrange
    board = await createTestBoard();

    // Act
    await board.dropUrl('https://example.com/article', { x: 900, y: -300 });

    // Assert
    const [card] = board.linkCards();
    const center = board.editor.getShapePageBounds(card)!.center;
    expect(center.x).toBeCloseTo(900);
    expect(center.y).toBeCloseTo(-300);
  });

  it('should match links the way the server does', async () => {
    // Arrange
    board = await createTestBoard();

    // Act
    await board.pasteUrl('https://example.com');
    await board.pasteUrl('  https://example.com/ ');
    await board.pasteText('https://example.com\n');
    await board.pasteUrl('https://example.com/article/');

    // Assert
    expect(board.linkCards().map((card) => card.props.url)).toEqual([
      'https://example.com/',
      'https://example.com/',
      'https://example.com/',
      'https://example.com/article/',
    ]);
  });

  describe('annotations', () => {
    const SOURCE = 'https://example.com/source';

    it('should place a pasted annotation link as one card per annotation, apart from its page', async () => {
      // Arrange
      const server = new FakeServer();
      const link = testAnnotationLink({ url: SOURCE });
      server.links.set(link.url, link);
      board = await createTestBoard({ server });

      // Act
      await board.pasteUrl(SOURCE);
      await board.pasteUrl(`${link.url}/`);
      await board.pasteUrl(`${link.url}?ref=share`);

      // Assert
      expect(board.linkCards().map((card) => card.props.url)).toEqual([
        SOURCE,
        link.url,
        link.url,
      ]);
      await vi.waitFor(() =>
        expect(linkCardPreview(linkOf(link.url))).toEqual({
          kind: 'annotation',
          quote: 'The passage quoted',
        }),
      );
    });

    it('should size an annotation card to its whole passage', async () => {
      // Arrange
      const server = new FakeServer();
      const passage = (cid: string, exact: string) => {
        const link = testAnnotationLink({
          cid,
          selectors: [{ type: 'TextQuoteSelector', exact }],
        });
        server.links.set(link.url, link);
        return link.url;
      };
      const urls = [
        passage('short', 'Short'),
        passage('long', 'A longer passage. '.repeat(30)),
        passage('longer', 'A longer passage. '.repeat(60)),
      ];
      board = await createTestBoard({ server });

      // Act
      for (const url of urls) await board.pasteUrl(url);

      // Assert
      await vi.waitFor(() => {
        const [short, long, longer] = board
          .linkCards()
          .map((card) => card.props.h);
        expect(short).toBeLessThan(long);
        expect(long).toBeLessThan(longer);
      });
    });
  });

  it('should place links without saving them', async () => {
    // Arrange
    board = await createTestBoard();

    // Act
    await board.pasteUrl('https://example.com/article');
    await board.dropUrl('https://example.com/other', { x: 0, y: 0 });
    await vi.waitFor(() =>
      expect(linkOf('https://example.com/other')).toBeDefined(),
    );

    // Assert
    const methods = board.server.calls.map((call) => call.method);
    expect(methods.length).toBeGreaterThan(0);
    expect(new Set(methods)).toEqual(new Set(['getLinks']));
  });

  it('should fetch links placed together in one call', async () => {
    // Arrange
    board = await createTestBoard();

    // Act
    await Promise.all([
      board.pasteUrl('https://example.com/one'),
      board.pasteUrl('https://example.com/two'),
    ]);
    await vi.waitFor(() =>
      expect(linkOf('https://example.com/two')).toBeDefined(),
    );

    // Assert
    expect(board.server.calls).toEqual([
      {
        method: 'getLinks',
        args: [['https://example.com/one', 'https://example.com/two']],
      },
    ]);
  });

  it('should turn pasted plain text into a sticky note', async () => {
    // Arrange
    board = await createTestBoard();

    // Act
    await board.pasteText('Compare these two');

    // Assert
    const shapes = board.editor.getCurrentPageShapes();
    expect(shapes).toHaveLength(1);
    expect(shapes[0].type).toBe('note');
    expect((shapes[0] as TLNoteShape).props.richText).toEqual(
      toRichText('Compare these two'),
    );
  });

  it('should refuse pasted images and files', async () => {
    // Arrange
    board = await createTestBoard();
    const image = new File(['png'], 'photo.png', { type: 'image/png' });
    const pdf = new File(['pdf'], 'paper.pdf', { type: 'application/pdf' });

    // Act
    await board.pasteFiles([image]);
    await board.pasteFiles([pdf]);

    // Assert
    expect(board.editor.getCurrentPageShapes()).toEqual([]);
    expect(board.timesFilesRefused).toBe(2);
  });

  it('should show whether each link is in the library', async () => {
    // Arrange
    const server = new FakeServer();
    server.links.set(
      'https://example.com/saved',
      testLink('https://example.com/saved', { saved: true }),
    );
    board = await createTestBoard({ server });

    // Act
    await board.pasteUrl('https://example.com/saved');
    await board.pasteUrl('https://example.com/unsaved');

    // Assert
    await vi.waitFor(() => {
      expect(linkOf('https://example.com/saved')?.saved).toBe(true);
      expect(linkOf('https://example.com/unsaved')?.saved).toBe(false);
    });
  });

  it('should show a save made elsewhere in the webapp', async () => {
    // Arrange
    board = await createTestBoard();
    await board.pasteUrl('https://example.com/article');
    await vi.waitFor(() =>
      expect(linkOf('https://example.com/article')?.saved).toBe(false),
    );

    // Act
    board.server.links.set(
      'https://example.com/article',
      testLink('https://example.com/article', { saved: true }),
    );
    await board.queryClient.invalidateQueries({ queryKey: cardKeys.all() });

    // Assert
    await vi.waitFor(() =>
      expect(linkOf('https://example.com/article')?.saved).toBe(true),
    );
  });

  it('should size cards by their content and not let them be resized', async () => {
    // Arrange
    const server = new FakeServer();
    const author = { id: 'did:plc:tester', name: 'Tester', handle: 'tester' };
    server.links.set(
      'https://example.com/noted',
      testLink('https://example.com/noted', {
        saved: true,
        note: { id: 'note-1', text: 'Worth a read', author },
      }),
    );
    board = await createTestBoard({ server });

    // Act
    await board.pasteUrl('https://example.com/plain');
    await board.pasteUrl('https://example.com/noted');

    // Assert
    const [plain, noted] = board.linkCards();
    const heightOf = (id: typeof plain.id) =>
      board.editor.getShapePageBounds(id)!.height;
    await vi.waitFor(() =>
      expect(heightOf(noted.id)).toBeGreaterThan(heightOf(plain.id)),
    );
    expect(board.editor.getShapeUtil(noted).canResize(noted)).toBe(false);
  });

  it('should size the note to its text, up to four lines', async () => {
    // Arrange
    const server = new FakeServer();
    const author = { id: 'did:plc:tester', name: 'Tester', handle: 'tester' };
    const withNote = (url: string, text: string) =>
      server.links.set(url, testLink(url, { note: { id: url, text, author } }));
    withNote('https://example.com/short', 'Short');
    withNote('https://example.com/long', 'A longer thought. '.repeat(20));
    withNote('https://example.com/longer', 'A longer thought. '.repeat(40));
    board = await createTestBoard({ server });

    // Act
    for (const url of ['short', 'long', 'longer']) {
      await board.pasteUrl(`https://example.com/${url}`);
    }

    // Assert
    await vi.waitFor(() => {
      const [short, long, longer] = board
        .linkCards()
        .map((card) => card.props.h);
      expect(short).toBeLessThan(long);
      expect(long).toBe(longer);
    });
  });

  it('should undo a pasted link in one step once its content has sized it', async () => {
    // Arrange
    const server = new FakeServer();
    server.links.set(
      'https://example.com/article',
      testLink('https://example.com/article', {
        metadata: {
          url: 'https://example.com/article',
          title: 'An article',
          description: 'What it says',
        },
      }),
    );
    board = await createTestBoard({ server });
    await board.pasteUrl('https://example.com/article');
    const [card] = board.linkCards();
    const placedHeight = card.props.h;
    await vi.waitFor(() =>
      expect(board.editor.getShape(card.id)!.props).not.toMatchObject({
        h: placedHeight,
      }),
    );

    // Act
    board.editor.undo();

    // Assert
    expect(board.linkCards()).toEqual([]);
  });

  it('should keep a card sized to its content through undo and redo', async () => {
    // Arrange
    board = await createTestBoard();
    await board.pasteUrl('https://example.com/article');
    const [placed] = board.linkCards();
    await vi.waitFor(() =>
      expect(board.editor.getShape(placed.id)!.props).not.toMatchObject({
        h: placed.props.h,
      }),
    );
    const sizedHeight = board.linkCards()[0].props.h;

    // Act
    board.editor.undo();
    board.editor.redo();

    // Assert
    await vi.waitFor(() =>
      expect(board.linkCards()[0].props.h).toBe(sizedHeight),
    );
  });

  it('should ignore pasted text that is only whitespace', async () => {
    // Arrange
    board = await createTestBoard();

    // Act
    await board.pasteText('  \n\t ');

    // Assert
    expect(board.editor.getCurrentPageShapes()).toEqual([]);
  });

  it('should remember links the query cache has since dropped', async () => {
    // Arrange
    const first = await createTestBoard();
    await first.pasteUrl('https://example.com/dropped');
    await vi.waitFor(() =>
      expect(
        first.queryClient.getQueryData(
          canvasKeys.link('https://example.com/dropped'),
        ),
      ).toBeDefined(),
    );
    first.queryClient.removeQueries({
      queryKey: canvasKeys.link('https://example.com/dropped'),
    });
    await first.pasteUrl('https://example.com/kept');
    await vi.waitFor(() =>
      expect(
        first.queryClient.getQueryData(
          canvasKeys.link('https://example.com/kept'),
        ),
      ).toBeDefined(),
    );
    await first.dispose();
    const server = new FakeServer();
    const respond = server.holdResponses();

    // Act
    board = await createTestBoard({
      storage: first.storage,
      canvasId: first.canvasId,
      server,
    });

    // Assert
    expect(linkOf('https://example.com/dropped')).toBeDefined();
    expect(linkOf('https://example.com/kept')).toBeDefined();
    respond();
  });

  it('should show a reopened board from what it last knew before any fetch returns', async () => {
    // Arrange
    const first = await createTestBoard();
    first.server.links.set(
      'https://example.com/article',
      testLink('https://example.com/article', { saved: true }),
    );
    await first.pasteUrl('https://example.com/article');
    await vi.waitFor(() =>
      expect(
        first.queryClient.getQueryData(
          canvasKeys.link('https://example.com/article'),
        ),
      ).toBeDefined(),
    );
    await first.dispose();
    const server = new FakeServer();
    const respond = server.holdResponses();

    // Act
    board = await createTestBoard({
      storage: first.storage,
      canvasId: first.canvasId,
      server,
    });

    // Assert
    expect(linkOf('https://example.com/article')).toMatchObject({
      saved: true,
      metadata: { title: 'Title of https://example.com/article' },
    });
    respond();
  });
});

// ─────────────────────────────────────────────
// Link previews
// ─────────────────────────────────────────────
describe('link previews', () => {
  const linkOf = (url: string) =>
    board.queryClient.getQueryData<LinkInfo>(canvasKeys.link(url));
  const THUMBNAIL = 'https://img.example.com/thumb.jpg';

  // Pastes the link and waits for its card to be sized to it
  async function placedHeight(url: string) {
    await board.pasteUrl(url);
    await vi.waitFor(() =>
      expect(
        board.queryClient.getQueryData(canvasKeys.link(url)),
      ).toBeDefined(),
    );
    const card = board.linkCards().find((card) => card.props.url === url)!;
    return board.editor.getShape<LinkCardShape>(card.id)!.props.h;
  }

  it('should show a YouTube video thumbnail at 16:9 across a taller card', async () => {
    // Arrange
    const server = new FakeServer();
    const video = 'https://www.youtube.com/watch?v=dQw4w9WgXcQ';
    const article = 'https://example.com/article';
    for (const url of [video, article]) {
      server.links.set(
        url,
        testLink(url, {
          metadata: { url, title: 'A title', imageUrl: THUMBNAIL },
        }),
      );
    }
    board = await createTestBoard({ server });

    // Act
    const videoHeight = await placedHeight(video);
    const articleHeight = await placedHeight(article);

    // Assert
    expect(linkCardPreview(linkOf(video))).toEqual({
      kind: 'video',
      imageUrl: THUMBNAIL,
    });
    // A 189px thumbnail, its margin and the domain and title lines, against
    // the plain card's 75px image
    expect(videoHeight - articleHeight).toBe(171);
  });

  it('should fit a title to the lines it wraps to, up to two', async () => {
    // Arrange
    const server = new FakeServer();
    const titled = (path: string, title: string) => {
      const url = `https://example.com/${path}`;
      server.links.set(url, testLink(url, { metadata: { url, title } }));
      return url;
    };
    const short = titled('short', 'Short');
    const long = titled('long', 'A long title '.repeat(20));
    board = await createTestBoard({ server });

    // Act
    const shortHeight = await placedHeight(short);
    const longHeight = await placedHeight(long);

    // Assert
    expect(longHeight - shortHeight).toBe(25);
  });

  it.each([
    ['https://open.spotify.com/track/4uLU6hMCjMI75M1A2tKUQC', 'Spotify'],
    ['https://soundcloud.com/an-artist/a-track', 'SoundCloud'],
    ['https://an-artist.bandcamp.com/album/an-album', 'Bandcamp'],
    ['https://plyr.fm/track/42', 'plyr.fm'],
  ])(
    'should show the artwork of %s as a square with its platform label',
    async (url, label) => {
      // Arrange
      const server = new FakeServer();
      const article = 'https://example.com/article';
      for (const each of [url, article]) {
        server.links.set(
          each,
          testLink(each, {
            metadata: { url: each, title: 'A title', imageUrl: THUMBNAIL },
          }),
        );
      }
      board = await createTestBoard({ server });

      // Act
      const audioHeight = await placedHeight(url);
      const articleHeight = await placedHeight(article);

      // Assert
      expect(linkCardPreview(linkOf(url))).toEqual({
        kind: 'audio',
        imageUrl: THUMBNAIL,
        label,
      });
      // Larger than the plain card's 75px image
      expect(audioHeight).toBeGreaterThan(articleHeight);
    },
  );

  describe('Bluesky posts', () => {
    const POST = 'https://bsky.app/profile/poster.bsky.social/post/3kpost';
    const IMAGE = 'https://cdn.bsky.app/img/feed_thumbnail/plain/a@jpeg';
    const imagesEmbed = {
      $type: 'app.bsky.embed.images#view',
      images: [
        { thumb: IMAGE, fullsize: IMAGE, alt: 'A cat' },
        { thumb: 'https://cdn.bsky.app/second', fullsize: '', alt: '' },
      ],
    };

    it("should show a post's author, text and every image", async () => {
      // Arrange
      const server = new FakeServer();
      server.links.set(
        POST,
        testLink(POST, { post: testPost({ embed: imagesEmbed }) }),
      );
      board = await createTestBoard({ server });

      // Act
      await placedHeight(POST);

      // Assert
      expect(linkCardPreview(linkOf(POST))).toEqual({
        kind: 'post',
        author: {
          name: 'A Poster',
          avatarUrl:
            'https://cdn.bsky.app/img/avatar/plain/did:plc:poster/a@jpeg',
        },
        text: 'What the post says',
        media: {
          kind: 'images',
          images: [
            { url: IMAGE, alt: 'A cat' },
            { url: 'https://cdn.bsky.app/second', alt: '' },
          ],
          // Cropped to 16:9 across the card's 336px inner width
          height: 189,
        },
        quote: null,
        mediaHiddenBecause: null,
      });
    });

    it("should size a post's only image by its own ratio, no taller than 16:9", async () => {
      // Arrange
      const server = new FakeServer();
      const single = (width: number, height: number) => ({
        $type: 'app.bsky.embed.images#view',
        images: [
          {
            thumb: IMAGE,
            fullsize: IMAGE,
            alt: '',
            aspectRatio: { width, height },
          },
        ],
      });
      const wide = 'https://bsky.app/profile/poster.bsky.social/post/3kwide';
      const tall = 'https://bsky.app/profile/poster.bsky.social/post/3ktall';
      server.links.set(
        wide,
        testLink(wide, { post: testPost({ embed: single(3, 1) }) }),
      );
      server.links.set(
        tall,
        testLink(tall, { post: testPost({ embed: single(1, 2) }) }),
      );
      board = await createTestBoard({ server });

      // Act
      await placedHeight(wide);
      await placedHeight(tall);

      // Assert
      expect(linkCardPreview(linkOf(wide))).toMatchObject({
        media: { height: 112 },
      });
      expect(linkCardPreview(linkOf(tall))).toMatchObject({
        media: { height: 189 },
      });
    });

    it("should fit a post's text to the lines it wraps to, up to three", async () => {
      // Arrange
      const server = new FakeServer();
      const post = (slug: string, text: string) => {
        const url = `https://bsky.app/profile/poster.bsky.social/post/${slug}`;
        server.links.set(url, testLink(url, { post: testPost({ text }) }));
        return url;
      };
      const short = post('3kshort', 'OUT NOW');
      const twoParagraphs = post('3kbreak', 'OUT NOW\n\nOn every platform');
      const long = post('3klong', 'word '.repeat(200));
      board = await createTestBoard({ server });

      // Act
      const shortHeight = await placedHeight(short);
      const breakHeight = await placedHeight(twoParagraphs);
      const longHeight = await placedHeight(long);

      // Assert
      // The blank line between paragraphs counts, at 25px a line
      expect(breakHeight - shortHeight).toBe(50);
      expect(longHeight - shortHeight).toBe(50);
    });

    it('should make a post with an image taller than one without', async () => {
      // Arrange
      const server = new FakeServer();
      const withImage = POST;
      const withoutImage =
        'https://bsky.app/profile/poster.bsky.social/post/3ktext';
      server.links.set(
        withImage,
        testLink(withImage, { post: testPost({ embed: imagesEmbed }) }),
      );
      server.links.set(
        withoutImage,
        testLink(withoutImage, { post: testPost() }),
      );
      board = await createTestBoard({ server });

      // Act
      const imageHeight = await placedHeight(withImage);
      const textHeight = await placedHeight(withoutImage);

      // Assert
      expect(imageHeight).toBeGreaterThan(textHeight);
    });

    it("should show a link in a post as the webapp's compact link card, with or without a thumbnail", async () => {
      // Arrange
      const server = new FakeServer();
      const external = (thumb?: string) => ({
        $type: 'app.bsky.embed.external#view',
        external: {
          uri: 'https://open.spotify.com/track/4uLU6hMCjMI75M1A2tKUQC',
          title: 'A song',
          description: 'By an artist',
          thumb,
        },
      });
      const withThumb = POST;
      const withoutThumb =
        'https://bsky.app/profile/poster.bsky.social/post/3knothumb';
      server.links.set(
        withThumb,
        testLink(withThumb, { post: testPost({ embed: external(IMAGE) }) }),
      );
      server.links.set(
        withoutThumb,
        testLink(withoutThumb, { post: testPost({ embed: external() }) }),
      );
      board = await createTestBoard({ server });

      // Act
      const thumbHeight = await placedHeight(withThumb);
      const noThumbHeight = await placedHeight(withoutThumb);

      // Assert
      expect(linkCardPreview(linkOf(withThumb))).toMatchObject({
        media: {
          kind: 'link',
          url: 'https://open.spotify.com/track/4uLU6hMCjMI75M1A2tKUQC',
          title: 'A song',
          thumbUrl: IMAGE,
          height: 72,
        },
      });
      expect(linkCardPreview(linkOf(withoutThumb))).toMatchObject({
        media: { kind: 'link', thumbUrl: null },
      });
      expect(noThumbHeight).toBe(thumbHeight);
    });

    it('should show a quoted post as a card under the media the quote adds', async () => {
      // Arrange
      const server = new FakeServer();
      const quoted = {
        $type: 'app.bsky.embed.record#viewRecord',
        uri: 'at://did:plc:quoted/app.bsky.feed.post/3kquoted',
        cid: 'bafyquoted',
        author: {
          did: 'did:plc:quoted',
          handle: 'quoted.bsky.social',
          avatar: 'https://cdn.bsky.app/img/avatar/plain/did:plc:quoted/b@jpeg',
        },
        value: {
          $type: 'app.bsky.feed.post',
          text: 'The quoted words',
          createdAt: '2026-09-01T00:00:00.000Z',
        },
        indexedAt: '2026-09-01T00:00:00.000Z',
      };
      const quote = POST;
      const quoteWithMedia =
        'https://bsky.app/profile/poster.bsky.social/post/3kquotemedia';
      server.links.set(
        quote,
        testLink(quote, {
          post: testPost({
            embed: { $type: 'app.bsky.embed.record#view', record: quoted },
          }),
        }),
      );
      server.links.set(
        quoteWithMedia,
        testLink(quoteWithMedia, {
          post: testPost({
            embed: {
              $type: 'app.bsky.embed.recordWithMedia#view',
              record: { record: quoted },
              media: imagesEmbed,
            },
          }),
        }),
      );
      board = await createTestBoard({ server });

      // Act
      const quoteHeight = await placedHeight(quote);
      const withMediaHeight = await placedHeight(quoteWithMedia);

      // Assert
      const quotedCard = {
        author: {
          name: 'quoted.bsky.social',
          avatarUrl:
            'https://cdn.bsky.app/img/avatar/plain/did:plc:quoted/b@jpeg',
        },
        text: 'The quoted words',
      };
      expect(linkCardPreview(linkOf(quote))).toMatchObject({
        media: null,
        quote: quotedCard,
      });
      expect(linkCardPreview(linkOf(quoteWithMedia))).toMatchObject({
        media: { kind: 'images' },
        quote: quotedCard,
      });
      // The 189px grid and the gap above it
      expect(withMediaHeight - quoteHeight).toBe(199);
    });

    describe('labelled media', () => {
      const LABEL = {
        src: 'did:plc:ar7c4by46qjdydhdevvrndac',
        uri: 'at://did:plc:poster/app.bsky.feed.post/3kpost',
        val: 'porn',
        cts: '2026-10-01T00:00:00.000Z',
      };
      const labelledPost = () =>
        testLink(POST, {
          post: testPost({ embed: imagesEmbed, labels: [LABEL] }),
        });

      it("should hide a labelled post's media behind the webapp's notice, keeping its text and the card's height", async () => {
        // Arrange
        const server = new FakeServer();
        const unlabelled =
          'https://bsky.app/profile/poster.bsky.social/post/3kplain';
        server.links.set(POST, labelledPost());
        server.links.set(
          unlabelled,
          testLink(unlabelled, { post: testPost({ embed: imagesEmbed }) }),
        );
        board = await createTestBoard({ server });

        // Act
        const labelledHeight = await placedHeight(POST);
        const unlabelledHeight = await placedHeight(unlabelled);

        // Assert
        expect(linkCardPreview(linkOf(POST))).toMatchObject({
          kind: 'post',
          text: 'What the post says',
          mediaHiddenBecause: 'Adult content',
        });
        expect(labelledHeight).toBe(unlabelledHeight);
      });

      it('should hide nothing on a labelled post with no media', async () => {
        // Arrange
        const server = new FakeServer();
        server.links.set(
          POST,
          testLink(POST, { post: testPost({ labels: [LABEL] }) }),
        );
        board = await createTestBoard({ server });

        // Act
        await placedHeight(POST);

        // Assert
        expect(linkCardPreview(linkOf(POST))).toMatchObject({
          mediaHiddenBecause: null,
        });
      });

      it("should show one copy's media, and hide it again, without changing the board", async () => {
        // Arrange
        const server = new FakeServer();
        server.links.set(POST, labelledPost());
        board = await createTestBoard({ server });
        await placedHeight(POST);
        await board.pasteUrl(POST);
        const [shown, other] = board.linkCards();
        const before = board.editor.store.getStoreSnapshot('document');

        // Act
        board.mediaReveals.toggle(shown.id);

        // Assert
        expect(board.mediaReveals.isRevealed(shown.id)).toBe(true);
        expect(board.mediaReveals.isRevealed(other.id)).toBe(false);
        expect(board.editor.store.getStoreSnapshot('document')).toEqual(before);
        board.mediaReveals.toggle(shown.id);
        expect(board.mediaReveals.isRevealed(shown.id)).toBe(false);
      });

      it('should hide shown media again when the board is reopened', async () => {
        // Arrange
        const first = await createTestBoard();
        first.server.links.set(POST, labelledPost());
        board = first;
        await placedHeight(POST);
        const [card] = first.linkCards();
        first.mediaReveals.toggle(card.id);
        await first.dispose();

        // Act
        board = await createTestBoard({
          storage: first.storage,
          canvasId: first.canvasId,
        });

        // Assert
        expect(board.mediaReveals.isRevealed(card.id)).toBe(false);
      });
    });

    it('should show a post that could not be loaded as a plain link', async () => {
      // Arrange
      const server = new FakeServer();
      server.links.set(POST, testLink(POST, { post: null }));
      board = await createTestBoard({ server });

      // Act
      await placedHeight(POST);

      // Assert
      expect(linkCardPreview(linkOf(POST))).toEqual({ kind: 'plain' });
    });

    it('should show a reopened board its post previews before any fetch returns', async () => {
      // Arrange
      const first = await createTestBoard();
      first.server.links.set(
        POST,
        testLink(POST, { post: testPost({ embed: imagesEmbed }) }),
      );
      board = first;
      const height = await placedHeight(POST);
      await first.dispose();
      const server = new FakeServer();
      const respond = server.holdResponses();

      // Act
      board = await createTestBoard({
        storage: first.storage,
        canvasId: first.canvasId,
        server,
      });

      // Assert
      expect(linkCardPreview(linkOf(POST))).toMatchObject({
        kind: 'post',
        media: { images: [{ url: IMAGE }, {}] },
      });
      expect(board.linkCards()[0].props.h).toBe(height);
      respond();
    });
  });
});

describe('quick-add', () => {
  it('should place a link picked in quick-add where the canvas was double-clicked', async () => {
    // Arrange
    board = await createTestBoard();
    board.doubleClick([300, 200]);

    // Act
    board.quickAdd.place('https://example.com/article');

    // Assert
    const [card] = board.linkCards();
    expect(card.props.url).toBe('https://example.com/article');
    const center = board.editor.getShapePageBounds(card)!.center;
    expect(center.x).toBeCloseTo(300);
    expect(center.y).toBeCloseTo(200);
    expect(board.quickAdd.placeAt.get()).toBeNull();
  });

  it('should place a link picked in quick-add opened with / at the centre of the view', async () => {
    // Arrange
    board = await createTestBoard();
    board.editor.setCamera({ x: -400, y: 250, z: 1 });
    board.runAction('quick-add');

    // Act
    board.quickAdd.place('  https://example.com ');

    // Assert
    const [card] = board.linkCards();
    expect(card.props.url).toBe('https://example.com/');
    const center = board.editor.getShapePageBounds(card)!.center;
    const viewCenter = board.editor.getViewportPageBounds().center;
    expect(center.x).toBeCloseTo(viewCenter.x);
    expect(center.y).toBeCloseTo(viewCenter.y);
  });

  it('should not open quick-add on a double-click on a shape', async () => {
    // Arrange
    board = await createTestBoard();
    await board.dropUrl('https://example.com/article', { x: 300, y: 200 });

    // Act
    board.doubleClick([300, 200]);

    // Assert
    expect(board.quickAdd.placeAt.get()).toBeNull();
    expect(board.editor.getCurrentPageShapes()).toHaveLength(1);
  });

  it('should place nothing when quick-add is closed', async () => {
    // Arrange
    board = await createTestBoard();
    board.doubleClick([300, 200]);

    // Act
    board.quickAdd.close();
    board.quickAdd.place('https://example.com/article');

    // Assert
    expect(board.quickAdd.placeAt.get()).toBeNull();
    expect(board.editor.getCurrentPageShapes()).toHaveLength(0);
  });

  it('should leave quick-add open on text that is not a link', async () => {
    // Arrange
    board = await createTestBoard();
    board.runAction('quick-add');

    // Act
    board.quickAdd.place('climate reading');

    // Assert
    expect(board.quickAdd.placeAt.get()).not.toBeNull();
    expect(board.editor.getCurrentPageShapes()).toHaveLength(0);
  });

  it('should place a link found in the library', async () => {
    // Arrange
    board = await createTestBoard();
    board.server.library = [
      { url: 'https://example.com/climate', title: 'Climate reading' },
    ];
    board.runAction('quick-add');

    // Act
    const {
      pages: [
        {
          results: [result],
        },
      ],
    } = await board.queryClient.fetchInfiniteQuery(
      linkSearchQuery(board.server, 'mine', 'climate'),
    );
    board.quickAdd.place(result.url);

    // Assert
    expect(board.linkCards().map((card) => card.props.url)).toEqual([
      'https://example.com/climate',
    ]);
    expect(board.server.calls).toContainEqual({
      method: 'searchLibrary',
      args: ['climate', 1],
    });
  });

  it('should place a link found across Semble that is not in the library', async () => {
    // Arrange
    board = await createTestBoard();
    board.server.everyone = [
      { url: 'https://example.com/climate', title: 'Climate reading' },
    ];
    board.runAction('quick-add');

    // Act
    const mine = await board.queryClient.fetchInfiniteQuery(
      linkSearchQuery(board.server, 'mine', 'climate'),
    );
    const {
      pages: [
        {
          results: [result],
        },
      ],
    } = await board.queryClient.fetchInfiniteQuery(
      linkSearchQuery(board.server, 'everyone', 'climate'),
    );
    board.quickAdd.place(result.url);

    // Assert
    expect(mine.pages[0].results).toEqual([]);
    expect(board.linkCards().map((card) => card.props.url)).toEqual([
      'https://example.com/climate',
    ]);
    expect(board.server.calls).toContainEqual({
      method: 'searchEveryone',
      args: ['climate', 1],
    });
  });

  it('should place an annotation found across Semble as an annotation card', async () => {
    // Arrange
    board = await createTestBoard();
    const annotation = testAnnotationCard({
      selectors: [{ type: 'TextQuoteSelector', exact: 'Climate passage' }],
    });
    board.server.everyone = [annotation];
    board.runAction('quick-add');

    // Act
    const {
      pages: [
        {
          results: [result],
        },
      ],
    } = await board.queryClient.fetchInfiniteQuery(
      linkSearchQuery(board.server, 'everyone', 'climate'),
    );
    board.quickAdd.place(result.url);

    // Assert
    expect(result).toMatchObject({ kind: 'annotation', annotation });
    expect(board.linkCards().map((card) => card.props.url)).toEqual([
      getAnnotationPageUrl(annotation.cid),
    ]);
  });

  it('should list nothing from Semble until there is a query', async () => {
    // Arrange
    board = await createTestBoard();
    board.server.everyone = [
      { url: 'https://example.com/climate', title: 'Climate reading' },
    ];

    // Act
    const results = await board.queryClient.fetchInfiniteQuery(
      linkSearchQuery(board.server, 'everyone', ''),
    );

    // Assert
    expect(results.pages[0].results).toEqual([]);
    expect(board.server.calls.map((call) => call.method)).not.toContain(
      'searchEveryone',
    );
  });

  it('should start on the library and keep the scope picked while the board is open', async () => {
    // Arrange
    board = await createTestBoard();
    expect(board.quickAdd.scope.get()).toBe('mine');
    board.runAction('quick-add');
    board.quickAdd.setScope('everyone');

    // Act
    board.quickAdd.close();
    board.doubleClick([300, 200]);

    // Assert
    expect(board.quickAdd.placeAt.get()).not.toBeNull();
    expect(board.quickAdd.scope.get()).toBe('everyone');
  });

  it('should not open quick-add in a read-only tab', async () => {
    // Arrange
    board = await createTestBoard();
    otherTab = await board.openInAnotherTab();

    // Act
    otherTab.doubleClick([300, 200]);
    otherTab.runAction('quick-add');

    // Assert
    expect(otherTab.quickAdd.placeAt.get()).toBeNull();
    expect(otherTab.editor.getCurrentPageShapes()).toHaveLength(0);
  });
});

describe('open in canvas from a link', () => {
  const A = 'https://example.com/a';
  const B = 'https://example.com/b';
  const C = 'https://example.com/c';
  const D = 'https://example.com/d';
  // Long enough for a fetch to reach the fake server and its answer to land
  const settle = () => new Promise((resolve) => setTimeout(resolve, 20));
  const connection = (
    id: string,
    sourceUrl: string,
    targetUrl: string,
  ): LinkConnection => ({
    id,
    type: 'RELATED',
    sourceUrl,
    targetUrl,
    curatorId: 'did:plc:someone',
  });
  const centreOf = (card: LinkCardShape) =>
    board.editor.getShapePageBounds(card)!.center;
  const cardOf = (url: string) =>
    board.linkCards().find((card) => card.props.url === url)!;

  it('should place the link in the middle with the links it is connected to in a ring around it', async () => {
    // Arrange
    const server = new FakeServer();
    server.connections = [
      connection('c1', A, B),
      connection('c2', C, A),
      connection('c3', A, D),
      connection('c4', B, C),
    ];

    // Act
    board = await createTestBoard({ server, seedUrl: A });

    // Assert
    await vi.waitFor(() =>
      expect(
        board
          .linkCards()
          .map((card) => card.props.url)
          .sort(),
      ).toEqual([A, B, C, D]),
    );
    const middle = centreOf(cardOf(A));
    const distances = [B, C, D].map((url) =>
      Math.round(centreOf(cardOf(url)).dist(middle)),
    );
    expect(new Set(distances).size).toBe(1);
    const bounds = board
      .linkCards()
      .map((card) => board.editor.getShapePageBounds(card)!);
    bounds.forEach((one, i) =>
      bounds
        .slice(i + 1)
        .forEach((other) => expect(one.collides(other)).toBe(false)),
    );
    const view = board.editor.getViewportPageBounds();
    expect(bounds.every((card) => view.contains(card))).toBe(true);
  });

  it('should keep tall cards in the ring from touching', async () => {
    // Arrange
    const server = new FakeServer();
    const image = 'https://cdn.bsky.app/img/feed_thumbnail/plain/a@jpeg';
    const author = { id: 'did:plc:tester', name: 'Tester', handle: 'tester' };
    // A post with text, images, a quote and a note: the tallest a card gets
    const tallLink = (url: string) =>
      testLink(url, {
        note: {
          id: `note-${url}`,
          text: 'Worth a read for anyone following the debate. '.repeat(6),
          author,
        },
        post: testPost({
          text: 'Long enough to wrap onto every line the card shows. '.repeat(
            4,
          ),
          embed: {
            $type: 'app.bsky.embed.recordWithMedia#view',
            record: {
              record: {
                $type: 'app.bsky.embed.record#viewRecord',
                uri: 'at://did:plc:quoted/app.bsky.feed.post/3kquoted',
                cid: 'bafyquoted',
                author: { did: 'did:plc:quoted', handle: 'quoted.bsky.social' },
                value: {
                  $type: 'app.bsky.feed.post',
                  text: 'The quoted words',
                  createdAt: '2026-09-01T00:00:00.000Z',
                },
                indexedAt: '2026-09-01T00:00:00.000Z',
              },
            },
            media: {
              $type: 'app.bsky.embed.images#view',
              images: [{ thumb: image, fullsize: image, alt: '' }],
            },
          },
        }),
      });
    const neighbours = Array.from(
      { length: 8 },
      (_, i) => `https://example.com/n${i}`,
    );
    for (const url of [A, ...neighbours]) server.links.set(url, tallLink(url));
    server.connections = neighbours.map((url, i) =>
      connection(`c${i}`, A, url),
    );

    // Act
    board = await createTestBoard({ server, seedUrl: A });

    // Assert
    await vi.waitFor(() => expect(board.linkCards()).toHaveLength(9));
    const bounds = board
      .linkCards()
      .map((card) => board.editor.getShapePageBounds(card)!);
    expect(Math.min(...bounds.map((card) => card.h))).toBeGreaterThan(560);
    bounds.forEach((one, i) =>
      bounds
        .slice(i + 1)
        .forEach((other) => expect(one.collides(other)).toBe(false)),
    );
  });

  describe('more than one ring', () => {
    const neighbours = Array.from(
      { length: 20 },
      (_, i) => `https://example.com/n${i}`,
    );
    const seededWithTwenty = async () => {
      const server = new FakeServer();
      server.connections = neighbours.map((url, i) =>
        connection(`c${i}`, A, url),
      );
      board = await createTestBoard({ server, seedUrl: A });
      await vi.waitFor(() => expect(board.linkCards()).toHaveLength(9));
    };
    const distanceOf = (url: string) =>
      Math.round(centreOf(cardOf(url)).dist(centreOf(cardOf(A))));

    it('should place the first 8 links and select the link so more can be placed', async () => {
      // Act
      await seededWithTwenty();

      // Assert
      expect(board.linkCards().map((card) => card.props.url)).toEqual(
        expect.arrayContaining([A, ...neighbours.slice(0, 8)]),
      );
      expect(board.popupCard.get()?.id).toBe(cardOf(A).id);
      expect(board.linkSeed.ringsOf(cardOf(A).id)).not.toBeNull();
      expect(board.linkSeed.unplaced(cardOf(A).id)).toEqual(
        neighbours.slice(8),
      );
    });

    it('should not select the link when every connected link is placed', async () => {
      // Arrange
      const server = new FakeServer();
      server.connections = [connection('c1', A, B)];

      // Act
      board = await createTestBoard({ server, seedUrl: A });
      await vi.waitFor(() => expect(board.linkCards()).toHaveLength(2));

      // Assert
      expect(board.editor.getSelectedShapeIds()).toEqual([]);
      expect(board.linkSeed.unplaced(cardOf(A).id)).toEqual([]);
    });

    it('should place the rest in a second ring outside the first, without touching it', async () => {
      // Arrange
      await seededWithTwenty();

      // Act
      await board.linkSeed.placeMore(cardOf(A).id);

      // Assert
      expect(board.linkCards()).toHaveLength(21);
      const [first, ...otherFirst] = neighbours.slice(0, 8).map(distanceOf);
      const [second, ...otherSecond] = neighbours.slice(8).map(distanceOf);
      expect(new Set(otherFirst)).toEqual(new Set([first]));
      expect(new Set(otherSecond)).toEqual(new Set([second]));
      expect(second).toBeGreaterThan(first);
      const bounds = board
        .linkCards()
        .map((card) => board.editor.getShapePageBounds(card)!);
      bounds.forEach((one, i) =>
        bounds
          .slice(i + 1)
          .forEach((other) => expect(one.collides(other)).toBe(false)),
      );
      expect(board.linkSeed.unplaced(cardOf(A).id)).toEqual([]);
    });

    it('should place links connected since in a new ring, even when the outer one has room', async () => {
      // Arrange
      const server = new FakeServer();
      server.connections = neighbours
        .slice(0, 5)
        .map((url, i) => connection(`c${i}`, A, url));
      board = await createTestBoard({ server, seedUrl: A });
      const before = board
        .linkCards()
        .map((card) => ({ id: card.id, x: card.x, y: card.y }));
      server.connections = neighbours
        .slice(0, 10)
        .map((url, i) => connection(`c${i}`, A, url));
      board.timedRefresh();
      await vi.waitFor(() =>
        expect(board.linkSeed.unplaced(cardOf(A).id)).toEqual(
          neighbours.slice(5, 10),
        ),
      );

      // Act
      await board.linkSeed.placeMore(cardOf(A).id);

      // Assert
      expect(board.linkCards()).toHaveLength(11);
      expect(
        board
          .linkCards()
          .slice(0, 6)
          .map((card) => ({ id: card.id, x: card.x, y: card.y })),
      ).toEqual(before);
      const [first] = neighbours.slice(0, 5).map(distanceOf);
      const [second, ...others] = neighbours.slice(5, 10).map(distanceOf);
      expect(new Set(others)).toEqual(new Set([second]));
      expect(second).toBeGreaterThan(first);
    });

    it('should take back a ring placed with one undo', async () => {
      // Arrange
      await seededWithTwenty();
      await board.linkSeed.placeMore(cardOf(A).id);

      // Act
      board.editor.undo();

      // Assert
      expect(board.linkCards()).toHaveLength(9);
      expect(board.linkSeed.unplaced(cardOf(A).id)).toEqual(
        neighbours.slice(8),
      );
    });

    it('should offer again a link deleted from a ring, but not one already on the board', async () => {
      // Arrange
      await seededWithTwenty();
      board.editor.deleteShape(cardOf(neighbours[0]).id);
      await board.pasteUrl(neighbours[8]);
      expect(board.linkSeed.unplaced(cardOf(A).id)).toEqual([
        neighbours[0],
        ...neighbours.slice(9),
      ]);

      // Act
      await board.linkSeed.placeMore(cardOf(A).id);

      // Assert
      const urls = board.linkCards().map((card) => card.props.url);
      expect(urls.filter((url) => url === neighbours[0])).toHaveLength(1);
      expect(urls.filter((url) => url === neighbours[8])).toHaveLength(1);
      expect(urls).toHaveLength(21);
    });

    it('should give a copy of the middle card rings of its own', async () => {
      // Arrange
      await seededWithTwenty();
      const middle = cardOf(A).id;
      board.runAction('duplicate');
      const copy = board.editor.getOnlySelectedShape()!.id;

      // Act
      await board.linkSeed.placeMore(copy);

      // Assert
      expect(copy).not.toBe(middle);
      expect(board.linkSeed.ringsOf(copy)).not.toBeNull();
      expect(board.linkSeed.unplaced(middle)).toEqual(neighbours.slice(16));
      expect(board.linkCards()).toHaveLength(18);
    });
  });

  it('should finish loading only once the links are placed', async () => {
    // Arrange
    const server = new FakeServer();
    server.connections = [connection('c1', A, B)];
    const respond = server.holdResponses();
    let opened = false;

    // Act
    const opening = createTestBoard({ server, seedUrl: A }).then((board) => {
      opened = true;
      return board;
    });
    await vi.waitFor(() => expect(server.calls).toHaveLength(1));
    const openedBeforeResponse = opened;
    respond();
    board = await opening;

    // Assert
    expect(openedBeforeResponse).toBe(false);
    expect(board.linkCards()).toHaveLength(2);
  });

  it('should say what it is loading until the links are placed', async () => {
    // Arrange
    const server = new FakeServer();
    server.connections = [connection('c1', A, B), connection('c2', C, A)];
    const respondWithLink = server.holdResponses();
    const opening = createTestBoard({ server, seedUrl: A });
    await vi.waitFor(() => expect(server.calls).toHaveLength(1));

    // Act
    const respondWithRing = server.holdResponses();
    respondWithLink();
    await vi.waitFor(() => expect(server.calls).toHaveLength(2));
    respondWithRing();
    board = await opening;

    // Assert
    expect(board.seedProgress).toEqual([
      { step: 'link', url: A },
      { step: 'ring', count: 2 },
      null,
    ]);
  });

  it('should say nothing more once a link with no connections is loaded', async () => {
    // Act
    board = await createTestBoard({ seedUrl: A });

    // Assert
    expect(board.seedProgress).toEqual([{ step: 'link', url: A }, null]);
  });

  it('should show the arrows of the connections between the links it placed', async () => {
    // Arrange
    const server = new FakeServer();
    server.connections = [
      connection('c1', A, B),
      connection('c2', C, A),
      connection('c3', B, C),
    ];

    // Act
    board = await createTestBoard({ server, seedUrl: A });

    // Assert
    await vi.waitFor(() =>
      expect(
        board
          .arrows()
          .map((arrow) => arrow.connectionId)
          .sort(),
      ).toEqual(['c1', 'c2', 'c3']),
    );
    expect(board.arrows()).toContainEqual(
      expect.objectContaining({
        connectionId: 'c2',
        from: cardOf(C).id,
        to: cardOf(A).id,
      }),
    );
  });

  it('should open a link with no connections on its own', async () => {
    // Arrange
    const server = new FakeServer();
    server.connections = [connection('c1', B, C)];

    // Act
    board = await createTestBoard({ server, seedUrl: A });

    // Assert
    await vi.waitFor(() =>
      expect(server.calls.map((call) => call.method)).toContain('getLinks'),
    );
    await settle();
    expect(board.linkCards().map((card) => card.props.url)).toEqual([A]);
  });

  it("should place nothing and say so when the link's connections can't be loaded, so reloading tries again", async () => {
    // Arrange
    const server = new FakeServer();
    server.connections = [connection('c1', A, B)];
    server.connectionsFailing = true;

    // Act
    const first = await createTestBoard({ server, seedUrl: A });
    await vi.waitFor(() => expect(first.serverErrors).toHaveLength(1));
    const placedFirst = first.linkCards().length;
    await first.dispose();
    server.connectionsFailing = false;
    board = await createTestBoard({
      server,
      storage: first.storage,
      canvasId: first.canvasId,
      seedUrl: A,
    });

    // Assert
    expect(placedFirst).toBe(0);
    await vi.waitFor(() => expect(board.linkCards()).toHaveLength(2));
  });

  it('should keep a name given to the board while its links load', async () => {
    // Arrange
    const server = new FakeServer();
    const other = await createTestBoard();
    await other.dispose();
    const { storage } = other;
    const canvasId = crypto.randomUUID();
    const respond = server.holdResponses();
    const opening = createTestBoard({ server, storage, canvasId, seedUrl: A });
    await vi.waitFor(() => expect(server.calls).toHaveLength(1));

    // Act
    await storage.renameCanvas(canvasId, 'My reading');
    respond();
    board = await opening;
    await settle();

    // Assert
    expect(board.linkCards()).toHaveLength(1);
    expect(await storage.getCanvas(canvasId)).toMatchObject({
      name: 'My reading',
    });
  });

  it('should open an annotation with its connections round it, named after its passage', async () => {
    // Arrange
    const server = new FakeServer();
    const note = testAnnotationLink({
      selectors: [
        { type: 'TextQuoteSelector', exact: 'A passage. '.repeat(10) },
      ],
    });
    server.links.set(note.url, note);
    server.connections = [{ ...connection('c1', note.url, B), sourcePage: A }];

    // Act
    board = await createTestBoard({ server, seedUrl: note.url });

    // Assert
    await vi.waitFor(() =>
      expect(board.linkCards().map((card) => card.props.url)).toEqual([
        note.url,
        B,
      ]),
    );
    await vi.waitFor(async () =>
      expect(await board.storage.getCanvas(board.canvasId)).toMatchObject({
        name: `${'A passage. '.repeat(8).slice(0, 80).trimEnd()}…`,
      }),
    );
  });

  it('should name the board after the link', async () => {
    // Arrange
    const server = new FakeServer();
    server.links.set(
      A,
      testLink(A, { metadata: { url: A, title: 'A page worth reading' } }),
    );

    // Act
    board = await createTestBoard({ server, seedUrl: A });

    // Assert
    await vi.waitFor(async () =>
      expect(await board.storage.getCanvas(board.canvasId)).toMatchObject({
        name: 'A page worth reading',
      }),
    );
  });

  it('should not place the links again when the board is reopened', async () => {
    // Arrange
    const server = new FakeServer();
    server.connections = [connection('c1', A, B)];
    const first = await createTestBoard({ server, seedUrl: A });
    await vi.waitFor(() => expect(first.linkCards()).toHaveLength(2));
    const placedB = first.linkCards().find((card) => card.props.url === B)!;
    first.editor.deleteShape(placedB.id);
    await first.dispose();

    // Act
    board = await createTestBoard({
      server,
      storage: first.storage,
      canvasId: first.canvasId,
      seedUrl: A,
    });
    await settle();

    // Assert
    expect(board.linkCards().map((card) => card.props.url)).toEqual([A]);
  });

  it('should not let undo take back the links it placed', async () => {
    // Arrange
    board = await createTestBoard({ seedUrl: A });
    await vi.waitFor(() => expect(board.linkCards()).toHaveLength(1));

    // Act
    board.editor.undo();

    // Assert
    expect(board.linkCards()).toHaveLength(1);
  });
});

describe('placing connected links round any card', () => {
  const A = 'https://example.com/a';
  const neighbours = Array.from(
    { length: 15 },
    (_, i) => `https://example.com/n${i}`,
  );
  const connection = (id: string, sourceUrl: string, targetUrl: string) => ({
    id,
    type: 'RELATED' as const,
    sourceUrl,
    targetUrl,
    curatorId: 'did:plc:someone',
  });
  const cardOf = (url: string) =>
    board.linkCards().find((card) => card.props.url === url)!;
  const droppedWithFifteen = async () => {
    const server = new FakeServer();
    server.connections = neighbours.map((url, i) =>
      connection(`c${i}`, url, A),
    );
    board = await createTestBoard({ server });
    await board.dropUrl(A, { x: 2000, y: 2000 });
    await vi.waitFor(() =>
      expect(board.linkSeed.unplaced(cardOf(A).id)).toHaveLength(15),
    );
  };

  it("should place the other ends of the connections of a page's annotations round it", async () => {
    // Arrange
    const note = getAnnotationPageUrl('bafynote');
    const server = new FakeServer();
    server.connections = [
      { ...connection('c1', note, neighbours[0]), sourcePage: A },
      { ...connection('c2', neighbours[1], A) },
    ];
    board = await createTestBoard({ server });

    // Act
    await board.dropUrl(A, { x: 2000, y: 2000 });

    // Assert
    await vi.waitFor(() =>
      expect(board.linkSeed.unplaced(cardOf(A).id)).toEqual([
        neighbours[0],
        neighbours[1],
      ]),
    );
  });

  it('should place the first 8 connected links in a ring round a dropped card', async () => {
    // Arrange
    await droppedWithFifteen();
    const card = cardOf(A);
    expect(board.linkSeed.ringsOf(card.id)).toBeNull();

    // Act
    await board.linkSeed.placeMore(card.id);

    // Assert
    expect(board.linkCards()).toHaveLength(9);
    const middle = board.editor.getShapePageBounds(card)!.center;
    const distances = neighbours
      .slice(0, 8)
      .map((url) =>
        Math.round(
          board.editor.getShapePageBounds(cardOf(url))!.center.dist(middle),
        ),
      );
    expect(new Set(distances).size).toBe(1);
    expect(board.linkSeed.unplaced(card.id)).toEqual(neighbours.slice(8));
  });

  it('should place the rest on the next go, and take each ring back with one undo', async () => {
    // Arrange
    await droppedWithFifteen();
    const card = cardOf(A).id;
    await board.linkSeed.placeMore(card);

    // Act
    await board.linkSeed.placeMore(card);

    // Assert
    expect(board.linkCards()).toHaveLength(16);
    expect(board.linkSeed.unplaced(card)).toEqual([]);
    board.editor.undo();
    expect(board.linkCards()).toHaveLength(9);
    board.editor.undo();
    expect(board.linkCards()).toHaveLength(1);
    expect(board.linkSeed.ringsOf(card)).toBeNull();
  });

  it('should leave out links already on the board', async () => {
    // Arrange
    await droppedWithFifteen();
    await board.dropUrl(neighbours[0], { x: 0, y: 0 });

    // Act
    await board.linkSeed.placeMore(cardOf(A).id);

    // Assert
    const urls = board.linkCards().map((card) => card.props.url);
    expect(urls.filter((url) => url === neighbours[0])).toHaveLength(1);
    expect(urls).toEqual(expect.arrayContaining(neighbours.slice(1, 9)));
  });

  it("should place the link's annotations outside its connected links, leaving out any on the board", async () => {
    // Arrange
    const server = new FakeServer();
    server.connections = [connection('c1', neighbours[0], A)];
    const notes = ['bafy1', 'bafy2', 'bafy3'].map((cid) =>
      getAnnotationPageUrl(cid),
    );
    server.annotations.set(A, notes);
    board = await createTestBoard({ server });
    await board.dropUrl(A, { x: 2000, y: 2000 });
    await vi.waitFor(() =>
      expect(board.linkSeed.unplaced(cardOf(A).id)).toHaveLength(1),
    );
    await board.linkSeed.placeMore(cardOf(A).id);
    await board.dropUrl(notes[0], { x: 0, y: 0 });

    // Act
    await board.linkSeed.placeAnnotations(cardOf(A).id);

    // Assert
    const urls = board.linkCards().map((card) => card.props.url);
    expect(urls.filter((url) => url === notes[0])).toHaveLength(1);
    expect(urls).toEqual(expect.arrayContaining(notes));
    expect(board.linkSeed.notOnBoard(notes)).toEqual([]);
    const middle = board.editor.getShapePageBounds(cardOf(A))!.center;
    const distanceOf = (url: string) =>
      board.editor.getShapePageBounds(cardOf(url))!.center.dist(middle);
    expect(distanceOf(notes[1])).toBeGreaterThan(distanceOf(neighbours[0]));
    board.editor.undo();
    expect(board.linkSeed.notOnBoard(notes)).toEqual(notes.slice(1));
  });
});

describe('open in canvas from a collection', () => {
  // As the collection page's "Open in canvas" opens a board
  const OPENED = { seedCollectionId: 'collection-1' };
  const OWNER = {
    id: 'did:plc:curator',
    name: 'A Curator',
    handle: 'curator.bsky.social',
  };
  const urlOf = (i: number) => `https://example.com/entry-${i}`;
  const entry = (
    i: number,
    overrides: Partial<CollectionEntry> = {},
  ): CollectionEntry => ({
    cardId: `card-${i}`,
    url: urlOf(i),
    author: OWNER,
    note: null,
    ...overrides,
  });
  const withEntries = (count: number) => {
    const server = new FakeServer();
    const collection = testCollection({
      entries: Array.from({ length: count }, (_, i) => entry(i)),
    });
    server.collections.set(collection.collection.id, collection);
    return server;
  };
  const shownCards = (frameId: TLShapeId) =>
    board
      .linkCards()
      .filter((card) => card.parentId === frameId)
      .map((card) => card.props.cardId)
      .sort();

  it('should place a frame named after the collection holding its 10 most recent entries', async () => {
    // Arrange
    const server = withEntries(12);

    // Act
    board = await createTestBoard({ server, ...OPENED });

    // Assert
    const [frame] = board.frames();
    expect(board.frames()).toHaveLength(1);
    expect(frame.props.name).toBe('Climate reading');
    expect(shownCards(frame.id)).toEqual(
      Array.from({ length: 10 }, (_, i) => `card-${i}`).sort(),
    );
    expect(board.frameFooter(frame.id)).toEqual({
      shown: 10,
      total: 12,
      canLoadMore: true,
      canShowLess: false,
      hidden: 0,
    });
  });

  it('should add a collection to a board started from a link', async () => {
    // Arrange
    const server = withEntries(2);
    const link = 'https://example.com/seed';
    server.connections = [
      {
        id: 'c1',
        type: 'RELATED',
        sourceUrl: link,
        targetUrl: 'https://example.com/neighbour',
        curatorId: 'did:plc:someone',
      },
    ];
    const first = await createTestBoard({ server, seedUrl: link });
    await vi.waitFor(() => expect(first.linkCards()).toHaveLength(2));
    await first.dispose();

    // Act
    board = await createTestBoard({
      server,
      storage: first.storage,
      canvasId: first.canvasId,
      ...OPENED,
    });

    // Assert
    expect(board.serverErrors).toEqual([]);
    expect(board.frames()).toHaveLength(1);
    expect(board.linkCards()).toHaveLength(4);
  });

  it('should add the collection once a tab that opened read-only gets to write the board', async () => {
    // Arrange
    const server = withEntries(2);
    const writer = await createTestBoard({ server });
    await writer.dropUrl('https://example.com/mine', { x: 0, y: 0 });
    otherTab = await createTestBoard({
      server,
      storage: writer.storageInAnotherTab(),
      canvasId: writer.canvasId,
      ...OPENED,
    });
    expect(otherTab.editor.getIsReadonly()).toBe(true);
    expect(otherTab.frames()).toHaveLength(0);

    // Act
    await writer.dispose();

    // Assert
    await vi.waitFor(() => expect(otherTab!.frames()).toHaveLength(1));
    expect(otherTab.linkCards()).toHaveLength(3);
  });

  it('should place a collection whose people have no avatar', async () => {
    // Arrange
    const server = new FakeServer();
    const noAvatar = { ...OWNER, avatarUrl: undefined };
    const collection = testCollection({
      author: noAvatar,
      entries: [entry(0, { author: noAvatar })],
    });
    server.collections.set(collection.collection.id, collection);

    // Act
    board = await createTestBoard({ server, ...OPENED });

    // Assert
    expect(board.serverErrors).toEqual([]);
    expect(board.frames()).toHaveLength(1);
    expect(board.linkCards()).toHaveLength(1);
  });

  it('should add the next 10 entries on Load more, below the cards already in the frame', async () => {
    // Arrange
    board = await createTestBoard({ server: withEntries(25), ...OPENED });
    const [frame] = board.frames();
    const firstBottom = Math.max(
      ...board
        .linkCards()
        .map((card) => board.editor.getShapePageBounds(card)!.maxY),
    );

    // Act
    await board.collectionFrames.loadMore(frame.id);

    // Assert
    expect(shownCards(frame.id)).toEqual(
      Array.from({ length: 20 }, (_, i) => `card-${i}`).sort(),
    );
    const added = board
      .linkCards()
      .filter((card) => Number(card.props.cardId!.split('-')[1]) >= 10);
    added.forEach((card) =>
      expect(board.editor.getShapePageBounds(card)!.minY).toBeGreaterThan(
        firstBottom,
      ),
    );
    const frameBounds = board.editor.getShapePageBounds(frame.id)!;
    board
      .linkCards()
      .forEach((card) =>
        expect(
          frameBounds.contains(board.editor.getShapePageBounds(card)!),
        ).toBe(true),
      );
    expect(board.frameFooter(frame.id)).toEqual({
      shown: 20,
      total: 25,
      canLoadMore: true,
      canShowLess: true,
      hidden: 0,
    });
  });

  it('should not place an entry twice when new entries push it onto the next page', async () => {
    // Arrange
    const server = withEntries(15);
    board = await createTestBoard({ server, ...OPENED });
    const [frame] = board.frames();
    const collection = server.collections.get('collection-1')!;
    collection.entries = [entry(100), entry(101), ...collection.entries];

    // Act
    await board.collectionFrames.loadMore(frame.id);

    // Assert
    const cardIds = board.linkCards().map((card) => card.props.cardId);
    expect(new Set(cardIds).size).toBe(cardIds.length);
    expect(cardIds).toHaveLength(15);
  });

  it('should offer no Load more once every entry is in the frame', async () => {
    // Act
    board = await createTestBoard({ server: withEntries(4), ...OPENED });

    // Assert
    const [frame] = board.frames();
    expect(shownCards(frame.id)).toHaveLength(4);
    expect(board.frameFooter(frame.id)).toEqual({
      shown: 4,
      total: 4,
      canLoadMore: false,
      canShowLess: false,
      hidden: 0,
    });
  });

  it('should take back Load more in one step of undo', async () => {
    // Arrange
    board = await createTestBoard({ server: withEntries(25), ...OPENED });
    const [frame] = board.frames();
    await board.collectionFrames.loadMore(frame.id);

    // Act
    board.editor.undo();

    // Assert
    expect(shownCards(frame.id)).toHaveLength(10);
    expect(board.frameFooter(frame.id)).toMatchObject({
      shown: 10,
    });
  });

  it('should go back to the first page on Show less, fitting the frame to it', async () => {
    // Arrange
    board = await createTestBoard({ server: withEntries(25), ...OPENED });
    const [frame] = board.frames();
    const firstHeight = board.editor.getShape<TLFrameShape>(frame.id)!.props.h;
    await board.collectionFrames.loadMore(frame.id);
    await board.collectionFrames.loadMore(frame.id);

    // Act
    await board.collectionFrames.showLess(frame.id);

    // Assert
    expect(shownCards(frame.id)).toEqual(
      Array.from({ length: 10 }, (_, i) => `card-${i}`).sort(),
    );
    expect(board.frameFooter(frame.id)).toMatchObject({
      shown: 10,
      canLoadMore: true,
      canShowLess: false,
    });
    expect(board.editor.getShape<TLFrameShape>(frame.id)!.props.h).toBe(
      firstHeight,
    );
  });

  it('should take back Show less in one step of undo', async () => {
    // Arrange
    board = await createTestBoard({ server: withEntries(25), ...OPENED });
    const [frame] = board.frames();
    await board.collectionFrames.loadMore(frame.id);
    await board.collectionFrames.showLess(frame.id);

    // Act
    board.editor.undo();

    // Assert
    expect(shownCards(frame.id)).toHaveLength(20);
    expect(board.frameFooter(frame.id)).toMatchObject({ shown: 20 });
  });

  it('should show the frame already on the board rather than place the collection again', async () => {
    // Arrange
    const server = withEntries(3);
    const first = await createTestBoard({ server, ...OPENED });
    const [placed] = first.frames();
    first.editor.updateShape({
      id: placed.id,
      type: 'frame',
      x: 5000,
      y: 5000,
    });
    await first.dispose();
    server.calls = [];

    // Act
    board = await createTestBoard({
      server,
      storage: first.storage,
      canvasId: first.canvasId,
      // Another of Semble's hosts
      seedCollectionId: 'collection-1',
    });

    // Assert
    expect(board.frames()).toHaveLength(1);
    expect(board.linkCards()).toHaveLength(3);
    const view = board.editor.getViewportPageBounds();
    expect(view.contains(board.editor.getShapePageBounds(placed.id)!)).toBe(
      true,
    );
    expect(
      server.calls.filter((call) => call.method === 'getCollection'),
    ).toHaveLength(1);
  });

  it("should give each entry its own copy, showing whoever added it, with a By row when it isn't the owner's", async () => {
    // Arrange
    const server = new FakeServer();
    const shared = 'https://example.com/shared';
    const guest = {
      id: 'did:plc:guest',
      name: 'A Guest',
      handle: 'guest.bsky.social',
    };
    const collection = testCollection({
      open: true,
      entries: [
        entry(1, { url: shared, note: { id: 'n1', text: 'Owner note' } }),
        entry(2, {
          url: shared,
          author: guest,
          note: { id: 'n2', text: 'Guest note' },
        }),
      ],
    });
    server.collections.set(collection.collection.id, collection);

    // Act
    board = await createTestBoard({ server, ...OPENED });

    // Assert
    const copies = board.linkCards();
    expect(copies).toHaveLength(2);
    expect(board.copies.count(shared)).toBe(2);
    const byCard = Object.fromEntries(
      copies.map((copy) => [copy.props.cardId, entryCardOf(copy.meta)]),
    );
    expect(byCard['card-1']).toEqual({
      author: OWNER,
      note: { id: 'n1', text: 'Owner note' },
      byRow: false,
    });
    expect(byCard['card-2']).toEqual({
      author: guest,
      note: { id: 'n2', text: 'Guest note' },
      byRow: true,
    });
    const [owners, guests] = ['card-1', 'card-2'].map(
      (id) => copies.find((copy) => copy.props.cardId === id)!,
    );
    expect(guests.props.h).toBeGreaterThan(owners.props.h);
  });

  it('should give the frame its own copy of a link already on the board, beside what is there', async () => {
    // Arrange
    const server = withEntries(2);
    const first = await createTestBoard({ server });
    await first.dropUrl(urlOf(0), { x: 0, y: 0 });
    const [mine] = first.linkCards();
    await first.dispose();

    // Act
    board = await createTestBoard({
      server,
      storage: first.storage,
      canvasId: first.canvasId,
      ...OPENED,
    });

    // Assert
    const [frame] = board.frames();
    expect(board.copies.count(urlOf(0))).toBe(2);
    expect(board.editor.getShape(mine.id)).toMatchObject({
      parentId: board.editor.getCurrentPageId(),
      props: { cardId: null },
    });
    expect(shownCards(frame.id)).toEqual(['card-0', 'card-1']);
    const frameBounds = board.editor.getShapePageBounds(frame.id)!;
    expect(
      frameBounds.collides(board.editor.getShapePageBounds(mine.id)!),
    ).toBe(false);
  });

  it("should keep showing an entry's card on a copy dragged out of the frame", async () => {
    // Arrange
    board = await createTestBoard({ server: withEntries(1), ...OPENED });
    const [frame] = board.frames();
    const [copy] = board.linkCards();
    const from = board.editor.getShapePageBounds(copy)!.center;
    const below = board.editor.getShapePageBounds(frame.id)!.maxY + 400;

    // Act
    board.editor.setCamera({ x: 0, y: 0, z: 1 });
    board.drag([from.x, from.y], [from.x, below]);

    // Assert
    const moved = board.editor.getShape<LinkCardShape>(copy.id)!;
    expect(moved.parentId).toBe(board.editor.getCurrentPageId());
    expect(moved.props.cardId).toBe('card-0');
    expect(entryCardOf(moved.meta)).not.toBeNull();
  });

  it("should make Cmd+D of a frame's copy a free copy showing the viewer's card", async () => {
    // Arrange
    const server = new FakeServer();
    const collection = testCollection({
      entries: [entry(0, { note: { id: 'n0', text: 'Their note' } })],
    });
    server.collections.set(collection.collection.id, collection);
    board = await createTestBoard({ server, ...OPENED });
    const [copy] = board.linkCards();
    board.editor.select(copy.id);

    // Act
    board.runAction('duplicate');

    // Assert
    const duplicate = board.linkCards().find((card) => card.id !== copy.id)!;
    expect(duplicate.props.cardId).toBeNull();
    expect(entryCardOf(duplicate.meta)).toBeNull();
    expect(duplicate.props.h).toBeLessThan(copy.props.h);
    expect(board.editor.getShape<LinkCardShape>(copy.id)!.props.cardId).toBe(
      'card-0',
    );
  });

  it("should make an Option-dragged frame's copy free", async () => {
    // Arrange
    board = await createTestBoard({ server: withEntries(1), ...OPENED });
    const [copy] = board.linkCards();
    board.editor.setCamera({ x: 0, y: 0, z: 1 });
    const from = board.editor.getShapePageBounds(copy)!.center;

    // Act
    board.drag([from.x, from.y], [from.x + 50, from.y + 50], { altKey: true });

    // Assert
    const clone = board.linkCards().find((card) => card.id !== copy.id)!;
    expect(clone.props.cardId).toBeNull();
  });

  it('should bring back a deleted frame with the copies it placed on undo', async () => {
    // Arrange
    board = await createTestBoard({ server: withEntries(3), ...OPENED });
    const [frame] = board.frames();
    board.editor.markHistoryStoppingPoint();
    board.editor.deleteShape(frame.id);

    // Act
    board.editor.undo();

    // Assert
    expect(shownCards(frame.id)).toEqual(['card-0', 'card-1', 'card-2']);
  });

  it('should hide the cards in a collapsed frame and show them again when expanded', async () => {
    // Arrange
    board = await createTestBoard({ server: withEntries(3), ...OPENED });
    const [frame] = board.frames();
    const [copy] = board.linkCards();

    // Act
    board.collectionFrames.toggleCollapsed(frame.id);

    // Assert
    const collapsed = board.editor.getShape<TLFrameShape>(frame.id)!;
    expect(collapsed.props.h).toBeLessThan(frame.props.h);
    expect(board.editor.isShapeHidden(copy.id)).toBe(true);
    board.collectionFrames.toggleCollapsed(frame.id);
    expect(board.editor.getShape<TLFrameShape>(frame.id)!.props.h).toBe(
      frame.props.h,
    );
    expect(board.editor.isShapeHidden(copy.id)).toBe(false);
  });

  it('should turn a copy of a whole collection frame into a plain frame', async () => {
    // Arrange
    board = await createTestBoard({ server: withEntries(2), ...OPENED });
    const [frame] = board.frames();
    board.editor.select(frame.id);

    // Act
    board.runAction('duplicate');

    // Assert
    const copy = board.frames().find((other) => other.id !== frame.id)!;
    expect(board.frameFooter(copy.id)).toBeNull();
    expect(board.frameFooter(frame.id)).toMatchObject({ shown: 2 });
    expect(
      board
        .linkCards()
        .filter((card) => card.parentId === copy.id)
        .map((card) => card.props.cardId),
    ).toEqual([null, null]);
  });

  it('should keep a frame collapsed while Load more adds to it', async () => {
    // Arrange
    board = await createTestBoard({ server: withEntries(15), ...OPENED });
    const [frame] = board.frames();
    const respond = board.server.holdResponses();
    const loading = board.collectionFrames.loadMore(frame.id);
    board.collectionFrames.toggleCollapsed(frame.id);
    const collapsedHeight = board.editor.getShape<TLFrameShape>(frame.id)!.props
      .h;

    // Act
    respond();
    await loading;

    // Assert
    expect(board.editor.getShape<TLFrameShape>(frame.id)!.props.h).toBe(
      collapsedHeight,
    );
    expect(shownCards(frame.id)).toHaveLength(15);
    board
      .linkCards()
      .forEach((card) =>
        expect(board.editor.isShapeHidden(card.id)).toBe(true),
      );
    board.collectionFrames.toggleCollapsed(frame.id);
    const frameBounds = board.editor.getShapePageBounds(frame.id)!;
    board
      .linkCards()
      .forEach((card) =>
        expect(
          frameBounds.contains(board.editor.getShapePageBounds(card)!),
        ).toBe(true),
      );
  });

  it('should keep showing each entry when a frame is cut and pasted back', async () => {
    // Arrange
    board = await createTestBoard({ server: withEntries(2), ...OPENED });
    const [frame] = board.frames();
    const content = board.editor.getContentFromCurrentPage([frame.id])!;
    board.editor.deleteShapes([frame.id]);

    // Act
    board.editor.putContentOntoCurrentPage(content);

    // Assert
    const [pasted] = board.frames();
    expect(shownCards(pasted.id)).toEqual(['card-0', 'card-1']);
    expect(board.frameFooter(pasted.id)).toMatchObject({ shown: 2 });
  });

  it('should hide the arrows of the cards in a collapsed frame', async () => {
    // Arrange
    const server = withEntries(1);
    const outside = 'https://example.com/outside';
    server.connections = [
      {
        id: 'c1',
        type: 'RELATED',
        sourceUrl: urlOf(0),
        targetUrl: outside,
        curatorId: 'did:plc:someone',
      },
    ];
    board = await createTestBoard({ server, ...OPENED });
    await board.dropUrl(outside, { x: -2000, y: 0 });
    await vi.waitFor(() => expect(board.arrows()).toHaveLength(1));
    const [arrow] = board.arrows();
    const [frame] = board.frames();

    // Act
    board.collectionFrames.toggleCollapsed(frame.id);

    // Assert
    expect(board.editor.isShapeHidden(arrow.id)).toBe(true);
    board.collectionFrames.toggleCollapsed(frame.id);
    expect(board.editor.isShapeHidden(arrow.id)).toBe(false);
  });

  it("should fit the header to a collection's new description on Load more", async () => {
    // Arrange
    const server = withEntries(15);
    board = await createTestBoard({ server, ...OPENED });
    const [frame] = board.frames();
    const headerTop = (id: TLShapeId) =>
      Math.min(
        ...board
          .linkCards()
          .filter((card) => card.parentId === id)
          .map((card) => card.y),
      );
    const before = headerTop(frame.id);
    server.collections.get('collection-1')!.collection.description =
      'A description long enough to wrap onto more than one line of the header. '.repeat(
        8,
      );

    // Act
    await board.collectionFrames.loadMore(frame.id);
    board.collectionFrames.toggleCollapsed(frame.id);

    // Assert
    const collapsed = board.editor.getShape<TLFrameShape>(frame.id)!;
    expect(collapsed.props.h).toBeGreaterThan(before);
  });

  it('should open a link whose address looks like a collection page as a link', async () => {
    // Arrange
    const server = withEntries(1);
    const link = 'https://example.com/profile/someone/collections/reading';

    // Act
    board = await createTestBoard({ server, seedUrl: link });

    // Assert
    await vi.waitFor(() =>
      expect(board.linkCards().map((card) => card.props.url)).toEqual([link]),
    );
    expect(board.frames()).toHaveLength(0);
  });

  it('should keep the cards in a collapsed frame when the frame is aligned', async () => {
    // Arrange
    board = await createTestBoard({ server: withEntries(2), ...OPENED });
    const [frame] = board.frames();
    await board.dropUrl('https://example.com/other', { x: 9000, y: 9000 });
    const other = board.linkCards().find((card) => !card.props.cardId)!;
    board.collectionFrames.toggleCollapsed(frame.id);

    // Act
    board.editor.select(frame.id, other.id);
    board.runAction('align-right');

    // Assert
    expect(shownCards(frame.id)).toEqual(['card-0', 'card-1']);
  });

  it('should not take a card dropped on a collapsed frame into it', async () => {
    // Arrange
    board = await createTestBoard({ server: withEntries(1), ...OPENED });
    const [frame] = board.frames();
    board.collectionFrames.toggleCollapsed(frame.id);
    board.editor.setCamera({ x: 0, y: 0, z: 1 });
    const header = board.editor.getShapePageBounds(frame.id)!;
    await board.dropUrl('https://example.com/other', {
      x: header.midX,
      y: header.maxY + 300,
    });
    const other = board.linkCards().find((card) => !card.props.cardId)!;
    const from = board.editor.getShapePageBounds(other)!.center;

    // Act
    board.drag([from.x, from.y], [header.midX, header.midY]);

    // Assert
    const dropped = board.editor.getShape(other.id)!;
    expect(dropped.parentId).toBe(board.editor.getCurrentPageId());
    expect(board.editor.isShapeHidden(other.id)).toBe(false);
  });

  it('should write nothing to the server', async () => {
    // Arrange
    const server = withEntries(15);
    board = await createTestBoard({ server, ...OPENED });
    const [frame] = board.frames();
    await board.collectionFrames.loadMore(frame.id);
    const [copy] = board.linkCards();
    board.editor.setCamera({ x: 0, y: 0, z: 1 });
    const from = board.editor.getShapePageBounds(copy)!.center;

    // Act
    board.drag([from.x, from.y], [from.x, from.y + 3000]);
    board.editor.deleteShape(board.linkCards()[1].id);

    // Assert
    expect(new Set(server.calls.map((call) => call.method))).toEqual(
      new Set(['getCollection', 'getLinks']),
    );
  });

  it('should name a new board after the collection', async () => {
    // Act
    board = await createTestBoard({ server: withEntries(1), ...OPENED });

    // Assert
    await vi.waitFor(async () =>
      expect(await board.storage.getCanvas(board.canvasId)).toMatchObject({
        name: 'Climate reading',
      }),
    );
  });

  it("should place nothing and say so when the collection can't be loaded", async () => {
    // Arrange
    const server = new FakeServer();

    // Act
    board = await createTestBoard({ server, ...OPENED });

    // Assert
    expect(board.frames()).toHaveLength(0);
    expect(board.serverErrors).toEqual([
      "Couldn't load this collection. Try again from its page.",
    ]);
  });

  it('should let undo take back a collection added to a board, but not one a new board started from', async () => {
    // Arrange
    const server = withEntries(2);
    const fresh = await createTestBoard({ server, ...OPENED });
    fresh.editor.undo();
    expect(fresh.frames()).toHaveLength(1);
    await fresh.dropUrl('https://example.com/mine', { x: 0, y: 0 });
    await fresh.dispose();
    const other = testCollection({
      id: 'collection-2',
      rkey: '3kother',
      entries: [entry(9)],
    });
    server.collections.set('collection-2', other);

    // Act
    board = await createTestBoard({
      server,
      storage: fresh.storage,
      canvasId: fresh.canvasId,
      seedCollectionId: 'collection-2',
    });
    expect(board.frames()).toHaveLength(2);
    board.editor.undo();

    // Assert
    expect(board.frames()).toHaveLength(1);
    expect(
      board
        .linkCards()
        .map((card) => card.props.cardId)
        .sort(),
    ).toEqual(['card-0', 'card-1', null]);
  });

  it('should leave frames the user draws plain', async () => {
    // Arrange
    board = await createTestBoard();

    // Act
    board.editor.setCurrentTool('frame');
    board.drag([100, 100], [500, 400]);

    // Assert
    const [frame] = board.frames();
    expect(frame.meta).toEqual({});
    expect(board.frameFooter(frame.id)).toBeNull();
  });

  describe('freshness', () => {
    const VIEWER = { id: VIEWER_DID, name: 'Tester', handle: 'tester' };
    const SOMEONE = {
      id: 'did:plc:someone',
      name: 'Someone',
      handle: 'someone',
    };
    const collectionOn = (server: FakeServer) =>
      server.collections.get('collection-1')!;
    const copyOf = (cardId: string) =>
      board.linkCards().find((card) => card.props.cardId === cardId);
    const getCollectionCalls = () =>
      board.server.calls.filter((call) => call.method === 'getCollection')
        .length;
    // Runs the timed refresh and lets it land
    async function refresh() {
      const before = getCollectionCalls();
      board.timedRefresh();
      await vi.waitFor(() =>
        expect(getCollectionCalls()).toBeGreaterThan(before),
      );
      await new Promise((resolve) => setTimeout(resolve, 20));
    }
    const writes = () =>
      board.server.calls.filter(
        (call) => !['getCollection', 'getLinks'].includes(call.method),
      );
    // Drags a copy far below its frame
    function dragOut(cardId: string) {
      board.editor.setCamera({ x: 0, y: 0, z: 1 });
      const copy = copyOf(cardId)!;
      const from = board.editor.getShapePageBounds(copy)!.center;
      board.drag([from.x, from.y], [from.x, from.y + 3000]);
      return board.editor.getShape<LinkCardShape>(copy.id)!;
    }
    // Drops a free copy of the link on the frame's empty last column, which
    // leaves it on the page, then nudges it into the frame
    async function dragInto(frameId: TLShapeId, url: string) {
      board.editor.setCamera({ x: 0, y: 0, z: 1 });
      const bounds = board.editor.getShapePageBounds(frameId)!;
      const at = { x: bounds.maxX - 300, y: bounds.maxY - 120 };
      await board.dropUrl(url, at);
      const free = board
        .linkCards()
        .find((card) => card.props.url === url && !card.props.cardId)!;
      return free.id;
    }

    it('should keep the pages Load more added, with new entries at the top', async () => {
      // Arrange
      const server = withEntries(25);
      board = await createTestBoard({ server, ...OPENED });
      const [frame] = board.frames();
      await board.collectionFrames.loadMore(frame.id);
      const collection = collectionOn(server);
      collection.entries = [entry(100), ...collection.entries];

      // Act
      await refresh();

      // Assert
      expect(shownCards(frame.id)).toEqual(
        [
          'card-100',
          ...Array.from({ length: 19 }, (_, i) => `card-${i}`),
        ].sort(),
      );
      expect(board.frameFooter(frame.id)).toEqual({
        shown: 20,
        total: 26,
        canLoadMore: true,
        canShowLess: true,
        hidden: 0,
      });
      const newTop = board.editor.getShapePageBounds(copyOf('card-100')!)!.minY;
      board
        .linkCards()
        .filter((card) => card.props.cardId !== 'card-100')
        .forEach((card) =>
          expect(board.editor.getShapePageBounds(card)!.minY).toBeGreaterThan(
            newTop,
          ),
        );
      const frameBounds = board.editor.getShapePageBounds(frame.id)!;
      board
        .linkCards()
        .forEach((card) =>
          expect(
            frameBounds.contains(board.editor.getShapePageBounds(card)!),
          ).toBe(true),
        );
    });

    it('should show changes to entries on the first page', async () => {
      // Arrange
      const server = withEntries(2);
      board = await createTestBoard({ server, ...OPENED });
      collectionOn(server).entries[0] = entry(0, {
        note: { id: 'n0', text: 'Changed elsewhere' },
      });

      // Act
      await refresh();

      // Assert
      expect(entryCardOf(copyOf('card-0')!.meta)?.note?.text).toBe(
        'Changed elsewhere',
      );
    });

    it('should remove the copy of an entry removed elsewhere, whoever added it', async () => {
      // Arrange
      const server = new FakeServer();
      const collection = testCollection({
        entries: [entry(0, { author: VIEWER }), entry(1, { author: SOMEONE })],
      });
      server.collections.set(collection.collection.id, collection);
      board = await createTestBoard({ server, ...OPENED });

      // Act
      collection.entries = [];
      await refresh();

      // Assert
      expect(board.linkCards()).toEqual([]);
      expect(board.frames()).toHaveLength(1);
    });

    it('should keep a copy dragged out whose entry slid off the first page', async () => {
      // Arrange
      const server = withEntries(10);
      board = await createTestBoard({ server, ...OPENED });
      const dragged = dragOut('card-9');
      const collection = collectionOn(server);
      collection.entries = [entry(100), ...collection.entries];

      // Act
      await refresh();

      // Assert
      expect(board.editor.getShape(dragged.id)).toMatchObject({
        x: dragged.x,
        y: dragged.y,
        props: { cardId: 'card-9' },
      });
    });

    it('should free a copy dragged out whose entry left the collection, keeping its place', async () => {
      // Arrange
      const server = withEntries(3);
      board = await createTestBoard({ server, ...OPENED });
      const dragged = dragOut('card-0');
      const collection = collectionOn(server);
      collection.entries = collection.entries.slice(1);

      // Act
      await refresh();

      // Assert
      const freed = board.editor.getShape<LinkCardShape>(dragged.id)!;
      expect(freed).toMatchObject({
        x: dragged.x,
        y: dragged.y,
        props: { cardId: null },
      });
      expect(entryCardOf(freed.meta)).toBeNull();
    });

    it("should take a renamed collection's new name", async () => {
      // Arrange
      const server = withEntries(1);
      board = await createTestBoard({ server, ...OPENED });
      collectionOn(server).collection.name = 'Climate notes';

      // Act
      await refresh();

      // Assert
      expect(board.frames()[0].props.name).toBe('Climate notes');
    });

    it("should remove a deleted collection's frame and what's in it, freeing copies dragged out", async () => {
      // Arrange
      const server = withEntries(3);
      board = await createTestBoard({ server, ...OPENED });
      const dragged = dragOut('card-0');

      // Act
      server.collections.delete('collection-1');
      await refresh();

      // Assert
      expect(board.frames()).toEqual([]);
      expect(board.linkCards()).toHaveLength(1);
      expect(board.editor.getShape(dragged.id)).toMatchObject({
        x: dragged.x,
        y: dragged.y,
        props: { cardId: null },
      });
    });

    it("should keep what the user put in a deleted collection's frame where it is on the page", async () => {
      // Arrange
      const server = withEntries(1);
      board = await createTestBoard({ server, ...OPENED });
      const [frame] = board.frames();
      const free = await dragInto(frame.id, 'https://example.com/mine');
      // Its height settles once its link loads
      await refresh();
      const at = board.editor.getShapePageTransform(free).point();

      // Act
      server.collections.delete('collection-1');
      await refresh();

      // Assert
      expect(board.frames()).toEqual([]);
      expect(board.editor.getShape(free)).toMatchObject({
        parentId: board.editor.getCurrentPageId(),
        x: at.x,
        y: at.y,
      });
    });

    it('should leave a free copy dragged into the frame where it is, and write nothing', async () => {
      // Arrange
      board = await createTestBoard({ server: withEntries(1), ...OPENED });
      const [frame] = board.frames();
      const free = await dragInto(frame.id, 'https://example.com/mine');
      const dropped = board.editor.getShape(free)!;
      expect(dropped.parentId).toBe(frame.id);

      // Act
      await refresh();

      // Assert
      expect(board.editor.getShape(free)).toMatchObject({
        parentId: frame.id,
        props: { cardId: null },
      });
      expect(writes()).toEqual([]);
    });

    it('should change nothing when the same refresh runs twice, and keep refreshes out of undo', async () => {
      // Arrange
      const server = withEntries(12);
      board = await createTestBoard({ server, ...OPENED });
      const collection = collectionOn(server);
      collection.entries = [entry(100), ...collection.entries.slice(1)];
      await refresh();
      const shapes = () => JSON.stringify(board.editor.getCurrentPageShapes());
      const after = shapes();

      // Act
      await refresh();
      board.editor.undo();

      // Assert
      expect(shapes()).toBe(after);
    });

    it('should refresh its frames when a board is reopened', async () => {
      // Arrange
      const server = withEntries(1);
      const first = await createTestBoard({ server, ...OPENED });
      await first.dispose();
      collectionOn(server).collection.name = 'Climate notes';

      // Act
      board = await createTestBoard({
        server,
        storage: first.storage,
        canvasId: first.canvasId,
      });

      // Assert
      await vi.waitFor(() =>
        expect(board.frames()[0].props.name).toBe('Climate notes'),
      );
    });

    it('should still add the next page when a refresh lands during Load more', async () => {
      // Arrange
      const server = withEntries(35);
      board = await createTestBoard({ server, ...OPENED });
      const [frame] = board.frames();
      await board.collectionFrames.loadMore(frame.id);
      const release = server.holdResponses();
      const loadingMore = board.collectionFrames.loadMore(frame.id);
      board.timedRefresh();

      // Act
      release();
      await loadingMore;
      await new Promise((resolve) => setTimeout(resolve, 20));

      // Assert
      expect(shownCards(frame.id)).toEqual(
        Array.from({ length: 30 }, (_, i) => `card-${i}`).sort(),
      );
      expect(board.frameFooter(frame.id)).toMatchObject({ shown: 30 });
    });
  });

  describe('duplicates', () => {
    const VIEWER = { id: VIEWER_DID, name: 'Tester', handle: 'tester' };
    // A frame holding the viewer's own card for the link
    async function boardWithOwnEntry() {
      const server = new FakeServer();
      const collection = testCollection({
        entries: [entry(0, { author: VIEWER })],
      });
      server.collections.set(collection.collection.id, collection);
      board = await createTestBoard({ server, ...OPENED });
      board.editor.setCamera({ x: 0, y: 0, z: 1 });
      return board.frames()[0];
    }
    const outsideJustRightOf = (frameId: TLShapeId, cardId: TLShapeId) => {
      const frame = board.editor.getShapePageBounds(frameId)!;
      const card = board.editor.getShapePageBounds(cardId)!;
      expect(board.editor.getShape(cardId)!.parentId).toBe(
        board.editor.getCurrentPageId(),
      );
      expect(card.minX).toBeGreaterThan(frame.maxX);
      expect(card.minX).toBeLessThan(frame.maxX + 100);
    };
    const writes = () =>
      board.server.calls.filter(
        (call) => !['getCollection', 'getLinks'].includes(call.method),
      );

    it('should put a duplicate dropped into the frame just outside it, and say so', async () => {
      // Arrange
      const frame = await boardWithOwnEntry();
      const bounds = board.editor.getShapePageBounds(frame.id)!;
      const at = { x: bounds.maxX - 300, y: bounds.maxY - 120 };
      await board.dropUrl(urlOf(0), at);
      const free = board.linkCards().find((card) => !card.props.cardId)!;

      // Act

      // Assert
      await vi.waitFor(() => outsideJustRightOf(frame.id, free.id));
      expect(board.alreadyIn).toEqual(['Climate reading']);
      expect(writes()).toEqual([]);
    });

    it('should put a Cmd+D duplicate just outside the frame', async () => {
      // Arrange
      const frame = await boardWithOwnEntry();
      const [copy] = board.linkCards();
      board.editor.select(copy.id);

      // Act
      board.runAction('duplicate');

      // Assert
      const duplicate = board.linkCards().find((card) => card.id !== copy.id)!;
      await vi.waitFor(() => outsideJustRightOf(frame.id, duplicate.id));
      expect(board.alreadyIn).toEqual(['Climate reading']);
    });

    it('should put a pasted duplicate just outside the frame', async () => {
      // Arrange
      const frame = await boardWithOwnEntry();
      const [copy] = board.linkCards();
      const content = board.editor.getContentFromCurrentPage([copy.id])!;
      // tldraw pastes into a selected card's frame only while it's all on
      // screen
      board.editor.zoomToBounds(board.editor.getShapePageBounds(frame.id)!);
      board.editor.select(copy.id);

      // Act
      board.editor.putContentOntoCurrentPage(content);

      // Assert
      const pasted = board.linkCards().find((card) => card.id !== copy.id)!;
      await vi.waitFor(() => outsideJustRightOf(frame.id, pasted.id));
      expect(board.alreadyIn).toEqual(['Climate reading']);
    });

    it('should put an Option-dragged duplicate just outside the frame', async () => {
      // Arrange
      const frame = await boardWithOwnEntry();
      const [copy] = board.linkCards();
      const from = board.editor.getShapePageBounds(copy)!.center;

      // Act
      board.drag([from.x, from.y], [from.x + 400, from.y], { altKey: true });

      // Assert
      const clone = board.linkCards().find((card) => card.id !== copy.id)!;
      await vi.waitFor(() => outsideJustRightOf(frame.id, clone.id));
      expect(board.alreadyIn).toEqual(['Climate reading']);
    });

    it('should keep in the frame an entry Load more places beside a copy of its card', async () => {
      // Arrange
      const server = new FakeServer();
      const collection = testCollection({
        entries: [
          ...Array.from({ length: 10 }, (_, i) => entry(i)),
          entry(10, { author: VIEWER }),
        ],
      });
      server.collections.set(collection.collection.id, collection);
      board = await createTestBoard({ server, ...OPENED });
      const [frame] = board.frames();
      board.editor.setCamera({ x: 0, y: 0, z: 1 });
      const bounds = board.editor.getShapePageBounds(frame.id)!;
      const at = { x: bounds.maxX - 300, y: bounds.maxY - 120 };
      await board.dropUrl(urlOf(10), at);
      board.drag([at.x, at.y], [at.x + 20, at.y + 20]);

      // Act
      await board.collectionFrames.loadMore(frame.id);

      // Assert
      await new Promise((resolve) => setTimeout(resolve));
      expect(shownCards(frame.id)).toContain('card-10');
      expect(board.alreadyIn).toEqual([]);
    });

    it('should keep out the entry dragged back into a frame that holds a copy of its card', async () => {
      // Arrange
      const frame = await boardWithOwnEntry();
      const [entryCopy] = board.linkCards();
      const bounds = board.editor.getShapePageBounds(frame.id)!;
      const from = board.editor.getShapePageBounds(entryCopy)!.center;
      board.drag([from.x, from.y], [from.x, bounds.maxY + 150]);
      const at = { x: bounds.maxX - 300, y: bounds.maxY - 120 };
      await board.dropUrl(urlOf(0), at);
      board.drag([at.x, at.y], [at.x + 20, at.y + 20]);
      const free = board.linkCards().find((card) => card.id !== entryCopy.id)!;
      await vi.waitFor(() =>
        expect(board.editor.getShape(free.id)!.parentId).toBe(frame.id),
      );
      const out = board.editor.getShapePageBounds(entryCopy.id)!.center;

      // Act
      board.drag([out.x, out.y], [from.x, from.y]);

      // Assert
      await vi.waitFor(() => outsideJustRightOf(frame.id, entryCopy.id));
      expect(board.editor.getShape(free.id)!.parentId).toBe(frame.id);
    });

    it('should keep out a second copy duplicated in after the entry was dragged out', async () => {
      // Arrange
      const frame = await boardWithOwnEntry();
      const [copy] = board.linkCards();
      const from = board.editor.getShapePageBounds(copy)!.center;
      board.drag([from.x, from.y], [from.x, from.y + 3000]);
      const bounds = board.editor.getShapePageBounds(frame.id)!;
      const at = { x: bounds.maxX - 300, y: bounds.maxY - 120 };
      await board.dropUrl(urlOf(0), at);
      const first = board
        .linkCards()
        .find((card) => card.parentId === frame.id)!;
      board.editor.select(first.id);

      // Act
      board.runAction('duplicate');

      // Assert
      const second = board
        .linkCards()
        .find((card) => ![copy.id, first.id].includes(card.id))!;
      await vi.waitFor(() => outsideJustRightOf(frame.id, second.id));
      expect(board.editor.getShape(first.id)!.parentId).toBe(frame.id);
    });

    it("should let in a copy of a link the frame holds only someone else's card for", async () => {
      // Arrange
      board = await createTestBoard({ server: withEntries(1), ...OPENED });
      const [frame] = board.frames();
      board.editor.setCamera({ x: 0, y: 0, z: 1 });
      const [copy] = board.linkCards();
      board.editor.select(copy.id);

      // Act
      board.runAction('duplicate');

      // Assert
      await new Promise((resolve) => setTimeout(resolve));
      const duplicate = board.linkCards().find((card) => card.id !== copy.id)!;
      expect(duplicate.parentId).toBe(frame.id);
      expect(board.alreadyIn).toEqual([]);
    });
  });

  it("should let in a second copy of a link the collection doesn't hold", async () => {
    // Arrange
    board = await createTestBoard({ server: withEntries(1), ...OPENED });
    const [frame] = board.frames();
    board.editor.setCamera({ x: 0, y: 0, z: 1 });
    const bounds = board.editor.getShapePageBounds(frame.id)!;
    const at = { x: bounds.maxX - 300, y: bounds.maxY - 120 };
    await board.dropUrl('https://example.com/mine', at);
    const free = board.linkCards().find((card) => !card.props.cardId)!;
    board.editor.select(free.id);

    // Act
    board.runAction('duplicate');

    // Assert
    await new Promise((resolve) => setTimeout(resolve));
    const mine = board
      .linkCards()
      .filter((card) => card.props.url === 'https://example.com/mine');
    expect(mine).toHaveLength(2);
    mine.forEach((card) => expect(card.parentId).toBe(frame.id));
    expect(board.alreadyIn).toEqual([]);
  });

  describe('hidden entries', () => {
    const copyOf = (cardId: string) =>
      board.linkCards().find((card) => card.props.cardId === cardId);
    const getCollectionCalls = () =>
      board.server.calls.filter((call) => call.method === 'getCollection')
        .length;
    async function refresh() {
      const before = getCollectionCalls();
      board.timedRefresh();
      await vi.waitFor(() =>
        expect(getCollectionCalls()).toBeGreaterThan(before),
      );
      await new Promise((resolve) => setTimeout(resolve, 20));
    }
    function deleteCopy(cardId: string) {
      board.editor.markHistoryStoppingPoint();
      board.editor.deleteShape(copyOf(cardId)!.id);
    }

    it('should keep a deleted copy gone through refreshes until Show hidden', async () => {
      // Arrange
      board = await createTestBoard({ server: withEntries(2), ...OPENED });
      const [frame] = board.frames();
      deleteCopy('card-0');

      // Act
      await refresh();

      // Assert
      expect(shownCards(frame.id)).toEqual(['card-1']);
      expect(board.frameFooter(frame.id)).toMatchObject({ hidden: 1 });
      await board.collectionFrames.showHidden(frame.id);
      expect(shownCards(frame.id)).toEqual(['card-0', 'card-1']);
      expect(board.frameFooter(frame.id)).toMatchObject({ hidden: 0 });
    });

    it('should hide the entry of a copy deleted after it was dragged out', async () => {
      // Arrange
      board = await createTestBoard({ server: withEntries(2), ...OPENED });
      const [frame] = board.frames();
      board.editor.setCamera({ x: 0, y: 0, z: 1 });
      const copy = copyOf('card-0')!;
      const from = board.editor.getShapePageBounds(copy)!.center;
      board.drag([from.x, from.y], [from.x, from.y + 3000]);
      deleteCopy('card-0');

      // Act
      await refresh();

      // Assert
      expect(copyOf('card-0')).toBeUndefined();
      expect(board.frameFooter(frame.id)).toMatchObject({ hidden: 1 });
    });

    it('should bring the copy back and unhide it on undo right after the delete', async () => {
      // Arrange
      board = await createTestBoard({ server: withEntries(2), ...OPENED });
      const [frame] = board.frames();
      deleteCopy('card-0');

      // Act
      board.editor.undo();
      await refresh();

      // Assert
      expect(shownCards(frame.id)).toEqual(['card-0', 'card-1']);
      expect(board.frameFooter(frame.id)).toMatchObject({ hidden: 0 });
      expect(
        board.linkCards().filter((card) => card.props.cardId === 'card-0'),
      ).toHaveLength(1);
    });
    it('should hide the entries again when Show hidden is undone', async () => {
      // Arrange
      board = await createTestBoard({ server: withEntries(2), ...OPENED });
      const [frame] = board.frames();
      deleteCopy('card-0');
      await board.collectionFrames.showHidden(frame.id);

      // Act
      board.editor.undo();
      await refresh();

      // Assert
      expect(shownCards(frame.id)).toEqual(['card-1']);
      expect(board.frameFooter(frame.id)).toMatchObject({ hidden: 1 });
    });

    it('should not bring a hidden entry back on Load more', async () => {
      // Arrange
      board = await createTestBoard({ server: withEntries(15), ...OPENED });
      const [frame] = board.frames();
      await board.collectionFrames.loadMore(frame.id);
      deleteCopy('card-12');
      await refresh();

      // Act
      await board.collectionFrames.loadMore(frame.id);

      // Assert
      expect(copyOf('card-12')).toBeUndefined();
      expect(shownCards(frame.id)).toHaveLength(14);
    });

    it("should say so and keep the frame when hidden entries can't be shown", async () => {
      // Arrange
      board = await createTestBoard({ server: withEntries(2), ...OPENED });
      const [frame] = board.frames();
      deleteCopy('card-0');
      board.server.failing = true;

      // Act
      await board.collectionFrames.showHidden(frame.id);

      // Assert
      expect(board.serverErrors).toEqual([
        "Couldn't show the hidden entries. Try again.",
      ]);
      expect(shownCards(frame.id)).toEqual(['card-1']);
      expect(board.frameFooter(frame.id)).toMatchObject({ hidden: 1 });
    });
  });
});

describe('adding a collection from the board', () => {
  const OWNER = {
    id: 'did:plc:curator',
    name: 'A Curator',
    handle: 'curator.bsky.social',
  };
  const entry = (i: number): CollectionEntry => ({
    cardId: `card-${i}`,
    url: `https://example.com/entry-${i}`,
    author: OWNER,
    note: null,
  });
  const PAGE =
    'https://semble.so/profile/curator.bsky.social/collections/3kcollection';

  async function boardWithCollection(count = 2) {
    const server = new FakeServer();
    const collection = testCollection({
      entries: Array.from({ length: count }, (_, i) => entry(i)),
    });
    server.collections.set(collection.collection.id, collection);
    board = await createTestBoard({ server });
    return board;
  }
  const writes = () =>
    board.server.calls.filter(
      (call) =>
        !['getCollection', 'getCollectionAt', 'getLinks'].includes(call.method),
    );
  const centreOf = (id: TLShapeId) =>
    board.editor.getShapePageBounds(id)!.center;

  it('should place a pasted collection page as its frame at the centre of the view', async () => {
    // Arrange
    await boardWithCollection();
    board.editor.setCamera({ x: -400, y: 250, z: 1 });
    const viewCentre = board.editor.getViewportPageBounds().center;

    // Act
    await board.pasteUrl(PAGE);

    // Assert
    const [frame] = board.frames();
    expect(board.frames()).toHaveLength(1);
    expect(frame.props.name).toBe('Climate reading');
    expect(board.linkCards().map((card) => card.parentId)).toEqual([
      frame.id,
      frame.id,
    ]);
    expect(centreOf(frame.id).x).toBeCloseTo(viewCentre.x);
    expect(centreOf(frame.id).y).toBeCloseTo(viewCentre.y);
    expect(board.serverErrors).toEqual([]);
    expect(writes()).toEqual([]);
  });

  it('should match a collection page on any host, with or without a trailing slash', async () => {
    // Arrange
    await boardWithCollection();

    // Act
    await board.pasteUrl(
      'http://localhost:4000/profile/curator.bsky.social/collections/3kcollection/',
    );

    // Assert
    const [frame] = board.frames();
    expect(board.frames()).toHaveLength(1);
    expect(board.linkCards().every((card) => card.parentId === frame.id)).toBe(
      true,
    );
  });

  it('should place a dropped collection page as its frame at the drop point', async () => {
    // Arrange
    await boardWithCollection();

    // Act
    await board.dropUrl(PAGE, { x: 900, y: -300 });

    // Assert
    const [frame] = board.frames();
    expect(centreOf(frame.id).x).toBeCloseTo(900);
    expect(centreOf(frame.id).y).toBeCloseTo(-300);
  });

  it('should pan to a collection already on the board and add nothing', async () => {
    // Arrange
    await boardWithCollection();
    await board.dropUrl(PAGE, { x: 0, y: 0 });
    const [frame] = board.frames();
    board.editor.setCamera({ x: -5000, y: -5000, z: 1 });
    const shapes = board.editor.getCurrentPageShapes().length;

    // Act
    await board.pasteUrl(PAGE);

    // Assert
    expect(board.editor.getCurrentPageShapes()).toHaveLength(shapes);
    const view = board.editor.getViewportPageBounds();
    expect(view.contains(board.editor.getShapePageBounds(frame.id)!)).toBe(
      true,
    );
  });

  it('should place a collection pasted twice in quick succession once', async () => {
    // Arrange
    await boardWithCollection();

    // Act
    await Promise.all([
      board.pasteUrl(PAGE),
      board.dropUrl(PAGE, { x: 900, y: 0 }),
    ]);

    // Assert
    expect(board.frames()).toHaveLength(1);
    expect(board.linkCards()).toHaveLength(2);
  });

  it('should pan to a collection already on the board under another handle', async () => {
    // Arrange
    await boardWithCollection();
    await board.dropUrl(PAGE, { x: 0, y: 0 });
    board.server.collections.get('collection-1')!.collection.handle =
      'renamed.bsky.social';
    const shapes = board.editor.getCurrentPageShapes().length;

    // Act
    await board.pasteUrl(
      'https://semble.so/profile/renamed.bsky.social/collections/3kcollection',
    );

    // Assert
    expect(board.editor.getCurrentPageShapes()).toHaveLength(shapes);
  });

  it('should say a collection that does not exist was not found and add nothing', async () => {
    // Arrange
    vi.stubEnv('NEXT_PUBLIC_APP_URL', 'https://semble.so');
    await boardWithCollection();

    // Act
    await board.pasteUrl(
      'https://semble.so/profile/curator.bsky.social/collections/3kmissing',
    );

    // Assert
    expect(board.editor.getCurrentPageShapes()).toHaveLength(0);
    expect(board.serverErrors).toEqual([COLLECTION_NOT_FOUND]);
  });

  it('should place a link elsewhere that only looks like a collection page as a link card', async () => {
    // Arrange
    await boardWithCollection();
    const link = 'https://example.com/profile/someone/collections/reading';

    // Act
    await board.pasteUrl(link);

    // Assert
    expect(board.linkCards().map((card) => card.props.url)).toEqual([link]);
    expect(board.frames()).toHaveLength(0);
    expect(board.serverErrors).toEqual([]);
  });

  it('should still place other Semble pages and links as link cards', async () => {
    // Arrange
    await boardWithCollection();

    // Act
    await board.pasteUrl('https://semble.so/profile/curator.bsky.social');
    await board.pasteUrl('https://example.com/article');

    // Assert
    expect(board.frames()).toHaveLength(0);
    expect(board.linkCards()).toHaveLength(2);
  });

  it('should add a pasted collection in one step of undo', async () => {
    // Arrange
    await boardWithCollection();
    await board.pasteUrl('https://example.com/article');

    // Act
    await board.pasteUrl(PAGE);
    board.editor.undo();

    // Assert
    expect(board.frames()).toHaveLength(0);
    expect(board.linkCards()).toHaveLength(1);
  });

  it('should add nothing when the board is read-only', async () => {
    // Arrange
    await boardWithCollection();
    board.editor.updateInstanceState({ isReadonly: true });

    // Act
    await board.pasteUrl(PAGE);

    // Assert
    expect(board.editor.getCurrentPageShapes()).toHaveLength(0);
  });

  describe('quick-add', () => {
    it('should place a collection page entered in quick-add as a link card', async () => {
      // Arrange
      await boardWithCollection();
      board.doubleClick([300, 200]);

      // Act
      board.quickAdd.place(PAGE);

      // Assert
      expect(board.linkCards().map((card) => card.props.url)).toEqual([PAGE]);
      expect(board.frames()).toHaveLength(0);
      expect(board.quickAdd.placeAt.get()).toBeNull();
    });

    it('should place a picked collection at the centre of the view', async () => {
      // Arrange
      await boardWithCollection();
      board.runAction('quick-add');
      const viewCentre = board.editor.getViewportPageBounds().center;

      // Act
      board.quickAdd.placeCollection('collection-1');

      // Assert
      await vi.waitFor(() => expect(board.frames()).toHaveLength(1));
      const [frame] = board.frames();
      expect(centreOf(frame.id).x).toBeCloseTo(viewCentre.x);
      expect(centreOf(frame.id).y).toBeCloseTo(viewCentre.y);
      expect(board.quickAdd.placeAt.get()).toBeNull();
      expect(writes()).toEqual([]);
    });
  });
});

describe('copies', () => {
  it('should make a copy when a link already on the board is added again', async () => {
    // Arrange
    board = await createTestBoard();
    await board.dropUrl('https://example.com/article', { x: 0, y: 0 });

    // Act
    await board.dropUrl('https://example.com/article', { x: 600, y: 0 });

    // Assert
    const copies = board.linkCards();
    expect(copies).toHaveLength(2);
    expect(copies.map((copy) => board.copies.count(copy.props.url))).toEqual([
      2, 2,
    ]);
  });

  it('should make a copy of the selected card on Cmd+D', async () => {
    // Arrange
    board = await createTestBoard();
    await board.dropUrl('https://example.com/article', { x: 0, y: 0 });
    board.editor.select(board.linkCards()[0].id);

    // Act
    board.runAction('duplicate');

    // Assert
    expect(board.linkCards()).toHaveLength(2);
    expect(board.copies.count('https://example.com/article')).toBe(2);
  });

  it('should make a copy when a card is Option-dragged, leaving the card where it was', async () => {
    // Arrange
    board = await createTestBoard();
    await board.dropUrl('https://example.com/article', { x: 300, y: 200 });
    const [card] = board.linkCards();

    // Act
    board.drag([300, 200], [300, 600], { altKey: true });

    // Assert
    expect(board.editor.getShape(card.id)).toMatchObject({
      x: card.x,
      y: card.y,
    });
    const copy = board.linkCards().find((shape) => shape.id !== card.id)!;
    expect(copy).toMatchObject({ x: card.x, y: card.y + 400 });
    expect(board.copies.count('https://example.com/article')).toBe(2);
  });

  it('should count the copies left once one is deleted', async () => {
    // Arrange
    board = await createTestBoard();
    for (const x of [0, 600, 1200]) {
      await board.dropUrl('https://example.com/article', { x, y: 0 });
    }
    expect(board.copies.count('https://example.com/article')).toBe(3);

    // Act
    board.editor.deleteShape(board.linkCards()[0].id);

    // Assert
    expect(board.copies.count('https://example.com/article')).toBe(2);
  });

  it('should outline the other copies of a hovered card', async () => {
    // Arrange
    board = await createTestBoard();
    await board.dropUrl('https://example.com/article', { x: 0, y: 0 });
    await board.dropUrl('https://example.com/article', { x: 600, y: 0 });
    await board.dropUrl('https://example.com/other', { x: 1200, y: 0 });
    const [hovered, sibling, other] = board.linkCards();

    // Act
    board.hover([0, 0]);

    // Assert
    await vi.waitFor(() =>
      expect(board.copies.isOutlined(sibling.id)).toBe(true),
    );
    expect(board.copies.isOutlined(hovered.id)).toBe(false);
    expect(board.copies.isOutlined(other.id)).toBe(false);
  });

  it('should stop outlining copies once the pointer leaves the card', async () => {
    // Arrange
    board = await createTestBoard();
    await board.dropUrl('https://example.com/article', { x: 0, y: 0 });
    await board.dropUrl('https://example.com/article', { x: 600, y: 0 });
    const [, sibling] = board.linkCards();
    board.hover([0, 0]);
    await vi.waitFor(() =>
      expect(board.copies.isOutlined(sibling.id)).toBe(true),
    );

    // Act
    board.hover([0, 600]);

    // Assert
    await vi.waitFor(() =>
      expect(board.copies.isOutlined(sibling.id)).toBe(false),
    );
  });

  it('should move one copy without moving the others', async () => {
    // Arrange
    board = await createTestBoard();
    await board.dropUrl('https://example.com/article', { x: 300, y: 200 });
    await board.dropUrl('https://example.com/article', { x: 900, y: 200 });
    const [moved, other] = board.linkCards();

    // Act
    board.drag([300, 200], [300, 600]);

    // Assert
    expect(board.editor.getShape(moved.id)).toMatchObject({ y: moved.y + 400 });
    expect(board.editor.getShape(other.id)).toEqual(other);
  });

  it('should fetch a link once for all its copies', async () => {
    // Arrange
    board = await createTestBoard();
    await board.dropUrl('https://example.com/article', { x: 0, y: 0 });
    await vi.waitFor(() => expect(board.server.calls).toHaveLength(1));
    board.editor.select(board.linkCards()[0].id);

    // Act
    board.runAction('duplicate');
    await board.dropUrl('https://example.com/article', { x: 600, y: 0 });

    // Assert
    expect(board.linkCards()).toHaveLength(3);
    expect(board.server.calls).toHaveLength(1);
  });
});

// ─────────────────────────────────────────────
// selection popup
// ─────────────────────────────────────────────

describe('selection popup', () => {
  it('should show the popup for one selected card', async () => {
    // Arrange
    board = await createTestBoard();
    await board.dropUrl('https://example.com/article', { x: 0, y: 0 });
    const [card] = board.linkCards();

    // Act
    board.editor.select(card.id);

    // Assert
    expect(board.popupCard.get()?.url).toBe('https://example.com/article');
  });

  it('should show no popup when several cards are selected', async () => {
    // Arrange
    board = await createTestBoard();
    await board.dropUrl('https://example.com/article', { x: 0, y: 0 });
    await board.dropUrl('https://example.com/other', { x: 600, y: 0 });

    // Act
    board.editor.select(...board.linkCards().map((card) => card.id));

    // Assert
    expect(board.popupCard.get()).toBeNull();
  });

  it('should show no popup for a selected sticky note', async () => {
    // Arrange
    board = await createTestBoard();
    await board.pasteText('a thought');
    const [note] = board.editor.getCurrentPageShapes();

    // Act
    board.editor.select(note.id);

    // Assert
    expect(board.popupCard.get()).toBeNull();
  });

  it('should hide the popup while a menu is open', async () => {
    // Arrange
    board = await createTestBoard();
    await board.dropUrl('https://example.com/article', { x: 0, y: 0 });
    board.editor.select(board.linkCards()[0].id);

    // Act
    board.editor.menus.addOpenMenu('context menu');

    // Assert
    expect(board.popupCard.get()).toBeNull();
  });

  it('should hide the popup while the card is dragged', async () => {
    // Arrange
    board = await createTestBoard();
    await board.dropUrl('https://example.com/article', { x: 300, y: 200 });
    board.editor.select(board.linkCards()[0].id);

    // Act
    board.startDrag([300, 200], [300, 600]);

    // Assert
    await vi.waitFor(() => expect(board.popupCard.get()).toBeNull());
    expect(board.editor.isIn('select.translating')).toBe(true);
  });

  it('should offer no grouping, which would hide the popup for grouped cards, but still ungroup', async () => {
    // Arrange
    board = await createTestBoard();

    // Act
    const actionIds = board.actionIds();

    // Assert
    expect(actionIds).toContain('duplicate');
    expect(actionIds).not.toContain('group');
    expect(actionIds).toContain('ungroup');
  });
});

// ─────────────────────────────────────────────
// refresh
// ─────────────────────────────────────────────

describe('refresh', () => {
  const MINUTE = 60_000;
  const IN_VIEW = 'https://example.com/in-view';
  const OUT_OF_VIEW = 'https://example.com/out-of-view';
  const author = { id: 'did:plc:tester', name: 'Tester', handle: 'tester' };
  const withNote = (url: string) =>
    testLink(url, {
      saved: true,
      note: { id: 'note-1', text: 'Worth a read', author },
    });
  const linkOf = (url: string) =>
    board.queryClient.getQueryData<LinkInfo>(canvasKeys.link(url));
  const fetchedUrls = () =>
    board.server.calls
      .filter((call) => call.method === 'getLinks')
      .map((call) => call.args[0]);
  // Long enough for a fetch to reach the fake server and its answer to land
  const settle = () => new Promise((resolve) => setTimeout(resolve, 20));

  // A board with a link in view and one off to the side, both loaded
  async function boardWithLinks(server = new FakeServer()) {
    board = await createTestBoard({ server });
    await board.dropUrl(IN_VIEW, { x: 0, y: 0 });
    await board.dropUrl(OUT_OF_VIEW, { x: 5000, y: 0 });
    await vi.waitFor(() => {
      expect(linkOf(IN_VIEW)).toBeDefined();
      expect(linkOf(OUT_OF_VIEW)).toBeDefined();
    });
    board.server.calls = [];
  }

  const heightOf = (id: TLShapeId) =>
    board.editor.getShape<LinkCardShape>(id)!.props.h;
  // As if the links were last fetched over a minute ago
  const ageLinks = (urls: string[]) => {
    for (const url of urls) {
      board.queryClient.setQueryData(canvasKeys.link(url), linkOf(url), {
        updatedAt: Date.now() - MINUTE - 1,
      });
    }
  };

  afterEach(async () => {
    // Closed first: showing the tab again would refresh it
    await board.dispose();
    focusManager.setFocused(undefined);
  });

  it('should refresh every link when the tab is shown again', async () => {
    // Arrange
    await boardWithLinks();
    ageLinks([IN_VIEW, OUT_OF_VIEW]);

    // Act
    board.hideTab();
    board.showTab();

    // Assert
    await vi.waitFor(() =>
      expect(fetchedUrls()).toEqual([[IN_VIEW, OUT_OF_VIEW]]),
    );
  });

  it('should not refresh links fetched within the last minute when the tab is shown again', async () => {
    // Arrange
    await boardWithLinks();

    // Act
    board.hideTab();
    board.showTab();
    await settle();

    // Assert
    expect(fetchedUrls()).toEqual([]);
  });

  it('should refresh the links in view on a timer, and not while the tab is hidden', async () => {
    // Arrange
    await boardWithLinks();

    // Act
    board.timedRefresh();
    await vi.waitFor(() => expect(fetchedUrls()).toEqual([[IN_VIEW]]));
    board.hideTab();
    board.timedRefresh();
    await settle();

    // Assert
    expect(fetchedUrls()).toEqual([[IN_VIEW]]);
  });

  it("should not say it couldn't refresh after one failure", async () => {
    // Arrange
    await boardWithLinks();
    board.server.failing = true;

    // Act
    board.timedRefresh();
    await vi.waitFor(() => expect(fetchedUrls()).toHaveLength(1));
    await settle();

    // Assert
    expect(board.refreshFailed.get()).toBe(false);
  });

  it("should say it couldn't refresh after two failures in a row", async () => {
    // Arrange
    await boardWithLinks();
    board.server.failing = true;

    // Act
    board.timedRefresh();
    await vi.waitFor(() => expect(fetchedUrls()).toHaveLength(1));
    board.timedRefresh();

    // Assert
    await vi.waitFor(() => expect(board.refreshFailed.get()).toBe(true));
  });

  it("should stop saying it couldn't refresh once a refresh succeeds", async () => {
    // Arrange
    await boardWithLinks();
    board.server.failing = true;
    board.timedRefresh();
    await vi.waitFor(() => expect(fetchedUrls()).toHaveLength(1));
    board.timedRefresh();
    await vi.waitFor(() => expect(board.refreshFailed.get()).toBe(true));
    board.server.failing = false;

    // Act
    board.timedRefresh();

    // Assert
    await vi.waitFor(() => expect(board.refreshFailed.get()).toBe(false));
  });

  it('should not count links it had no need to fetch as a successful refresh', async () => {
    // Arrange
    await boardWithLinks();
    board.server.failing = true;
    ageLinks([IN_VIEW]);

    // Act
    board.hideTab();
    board.showTab();
    await vi.waitFor(() => expect(fetchedUrls()).toHaveLength(1));
    board.hideTab();
    board.showTab();

    // Assert
    await vi.waitFor(() => expect(board.refreshFailed.get()).toBe(true));
  });

  it('should clear the note on every copy of a link unsaved elsewhere, leaving them in place', async () => {
    // Arrange
    const server = new FakeServer();
    server.links.set(IN_VIEW, withNote(IN_VIEW));
    await boardWithLinks(server);
    board.editor.select(board.linkCards()[0].id);
    board.runAction('duplicate');
    const before = board
      .linkCards()
      .filter((card) => card.props.url === IN_VIEW);

    // Act
    server.links.set(IN_VIEW, testLink(IN_VIEW));
    board.timedRefresh();

    // Assert
    await vi.waitFor(() => expect(linkOf(IN_VIEW)?.note).toBeNull());
    expect(linkOf(IN_VIEW)?.saved).toBe(false);
    for (const card of before) {
      const after = board.editor.getShape(card.id)!;
      expect(heightOf(card.id)).toBeLessThan(card.props.h);
      expect({ x: after.x, y: after.y }).toEqual({ x: card.x, y: card.y });
    }
  });

  it('should change nothing when the same refresh runs twice', async () => {
    // Arrange
    await boardWithLinks();
    board.server.links.set(IN_VIEW, withNote(IN_VIEW));
    board.timedRefresh();
    await vi.waitFor(() => expect(linkOf(IN_VIEW)?.note).not.toBeNull());
    await settle();
    let changes = 0;
    const unlisten = board.editor.store.listen(() => changes++, {
      scope: 'document',
    });

    // Act
    board.timedRefresh();
    await vi.waitFor(() => expect(fetchedUrls()).toHaveLength(2));
    await settle();
    unlisten();

    // Assert
    expect(changes).toBe(0);
  });

  it('should not let undo take back what a refresh changed', async () => {
    // Arrange
    await boardWithLinks();
    const [card] = board.linkCards();
    board.drag([0, 0], [200, 0]);
    board.server.links.set(IN_VIEW, withNote(IN_VIEW));
    board.timedRefresh();
    await vi.waitFor(() =>
      expect(heightOf(card.id)).toBeGreaterThan(card.props.h),
    );
    const refreshedHeight = heightOf(card.id);

    // Act
    board.editor.undo();

    // Assert
    expect(board.editor.getShape(card.id)!.x).toBe(card.x);
    await vi.waitFor(() => expect(heightOf(card.id)).toBe(refreshedHeight));
  });

  it('should keep a card moved while a refresh is under way where it was moved', async () => {
    // Arrange
    await boardWithLinks();
    const [card] = board.linkCards();
    board.server.links.set(IN_VIEW, withNote(IN_VIEW));
    const respond = board.server.holdResponses();
    board.timedRefresh();
    await vi.waitFor(() => expect(fetchedUrls()).toHaveLength(1));

    // Act
    board.drag([0, 0], [200, 0]);
    respond();

    // Assert
    await vi.waitFor(() => expect(linkOf(IN_VIEW)?.note).not.toBeNull());
    await settle();
    expect(board.editor.getShape(card.id)!.x).toBe(card.x + 200);
  });

  it('should show a save made elsewhere on a board just reopened', async () => {
    // Arrange
    await boardWithLinks();
    const first = board;
    await first.dispose();
    board = await createTestBoard({
      storage: first.storage,
      canvasId: first.canvasId,
      server: first.server,
    });

    // Act
    board.server.links.set(IN_VIEW, testLink(IN_VIEW, { saved: true }));
    await board.queryClient.invalidateQueries({ queryKey: cardKeys.all() });

    // Assert
    await vi.waitFor(() => expect(linkOf(IN_VIEW)?.saved).toBe(true));
  });

  it('should show a save made in another tab straight away', async () => {
    // Arrange
    await boardWithLinks();
    const first = board;
    await first.dispose();
    board = await createTestBoard({
      storage: first.storage,
      canvasId: first.canvasId,
      server: first.server,
    });
    otherTab = await board.openInAnotherTab();
    await vi.waitFor(() =>
      expect(
        otherTab!.queryClient.getQueryData<LinkInfo>(canvasKeys.link(IN_VIEW)),
      ).toMatchObject({ saved: false }),
    );

    // Act
    board.server.links.set(IN_VIEW, testLink(IN_VIEW, { saved: true }));
    await board.queryClient.invalidateQueries({ queryKey: cardKeys.all() });

    // Assert
    await vi.waitFor(() =>
      expect(
        otherTab!.queryClient.getQueryData<LinkInfo>(canvasKeys.link(IN_VIEW)),
      ).toMatchObject({ saved: true }),
    );
  });

  it('should not let a refresh under way overwrite a save made in another tab meanwhile', async () => {
    // Arrange
    await boardWithLinks();
    const first = board;
    await first.dispose();
    board = await createTestBoard({
      storage: first.storage,
      canvasId: first.canvasId,
      server: first.server,
    });
    otherTab = await board.openInAnotherTab();
    const otherLinkOf = (url: string) =>
      otherTab!.queryClient.getQueryData<LinkInfo>(canvasKeys.link(url));
    await vi.waitFor(() => expect(otherLinkOf(IN_VIEW)).toBeDefined());
    const respond = board.server.holdResponses();
    board.server.calls = [];
    otherTab.timedRefresh();
    await vi.waitFor(() => expect(fetchedUrls()).toHaveLength(1));

    // Act
    board.server.links.set(IN_VIEW, testLink(IN_VIEW, { saved: true }));
    await board.queryClient.invalidateQueries({ queryKey: cardKeys.all() });
    await settle();
    respond();

    // Assert
    await vi.waitFor(() => expect(otherLinkOf(IN_VIEW)?.saved).toBe(true));
    await settle();
    expect(otherLinkOf(IN_VIEW)?.saved).toBe(true);
  });

  it('should not let a refresh under way overwrite a save made elsewhere meanwhile', async () => {
    // Arrange
    await boardWithLinks();
    const respond = board.server.holdResponses();
    board.timedRefresh();
    await vi.waitFor(() => expect(fetchedUrls()).toHaveLength(1));

    // Act
    board.server.links.set(IN_VIEW, testLink(IN_VIEW, { saved: true }));
    await board.queryClient.invalidateQueries({ queryKey: cardKeys.all() });
    await settle();
    respond();

    // Assert
    await vi.waitFor(() => expect(linkOf(IN_VIEW)?.saved).toBe(true));
    await settle();
    expect(linkOf(IN_VIEW)?.saved).toBe(true);
  });
});

// ─────────────────────────────────────────────
// level of detail
// ─────────────────────────────────────────────
describe('level of detail', () => {
  // Lets the camera settle, as the editor's ticks would after a gesture
  const zoomTo = (z: number) => {
    board.editor.setCamera({ x: 0, y: 0, z });
    board.editor.emit('tick', 1000);
  };

  it('should show cards in full at their normal size', async () => {
    // Arrange
    board = await createTestBoard();

    // Act
    zoomTo(1);

    // Assert
    expect(detailLevel(board.editor)).toBe('full');
  });

  it('should drop to the title once card text is too small to read, then to a bar', async () => {
    // Arrange
    board = await createTestBoard();

    // Act / Assert
    zoomTo(0.2);
    expect(detailLevel(board.editor)).toBe('title');
    zoomTo(0.08);
    expect(detailLevel(board.editor)).toBe('bar');
  });

  it('should come back only once well past the point it dropped at', async () => {
    // Arrange
    board = await createTestBoard();
    zoomTo(0.2);
    expect(detailLevel(board.editor)).toBe('title');

    // Act / Assert
    zoomTo(0.24);
    expect(detailLevel(board.editor)).toBe('title');
    zoomTo(0.32);
    expect(detailLevel(board.editor)).toBe('full');
  });

  it('should hold while the camera moves and change once it stops', async () => {
    // Arrange
    board = await createTestBoard();
    zoomTo(1);

    // Act
    board.editor.setCamera({ x: 0, y: 0, z: 0.08 });

    // Assert
    expect(board.editor.getCameraState()).toBe('moving');
    expect(detailLevel(board.editor)).toBe('full');
    board.editor.emit('tick', 1000);
    expect(detailLevel(board.editor)).toBe('bar');
  });
});

// ─────────────────────────────────────────────
// arrows
// ─────────────────────────────────────────────

describe('arrows', () => {
  // Long enough for a fetch to reach the fake server and its answer to land
  const settle = () => new Promise((resolve) => setTimeout(resolve, 20));
  const A = 'https://example.com/a';
  const B = 'https://example.com/b';
  const C = 'https://example.com/c';
  const VIEWER = 'did:plc:tester';
  const connection = (
    id: string,
    sourceUrl: string,
    targetUrl: string,
    overrides: Partial<LinkConnection> = {},
  ): LinkConnection => ({
    id,
    type: 'SUPPORTS',
    sourceUrl,
    targetUrl,
    curatorId: VIEWER,
    ...overrides,
  });
  const ends = () =>
    board
      .arrows()
      .map((arrow) => `${arrow.connectionId}: ${arrow.from} -> ${arrow.to}`)
      .sort();
  const copiesOf = (url: string) =>
    board
      .linkCards()
      .filter((card) => card.props.url === url)
      .map((card) => card.id);

  // Places each link where given and waits for every arrow to be drawn
  async function boardWith(
    server: FakeServer,
    places: [string, number, number][],
    arrowCount: number,
  ) {
    board = await createTestBoard({ server });
    for (const [url, x, y] of places) await board.dropUrl(url, { x, y });
    await vi.waitFor(() => expect(board.arrows()).toHaveLength(arrowCount));
  }

  it('should draw an arrow for every pair of copies a connection joins', async () => {
    // Arrange
    const server = new FakeServer();
    server.connections = [connection('c1', A, B)];

    // Act
    await boardWith(
      server,
      [
        [A, 0, 0],
        [A, 0, 600],
        [B, 800, 0],
        [C, 800, 600],
      ],
      2,
    );

    // Assert
    const [a1, a2] = copiesOf(A);
    const [b] = copiesOf(B);
    expect(ends()).toEqual([`c1: ${a1} -> ${b}`, `c1: ${a2} -> ${b}`].sort());
  });

  describe('annotations', () => {
    const NOTE = getAnnotationPageUrl('bafynote');
    // An annotation on A connected to B
    const onA = () => connection('c1', NOTE, B, { sourcePage: A });

    it('should draw the connection of an annotation not on the board from its page', async () => {
      // Arrange
      const server = new FakeServer();
      server.connections = [onA()];

      // Act
      await boardWith(
        server,
        [
          [A, 0, 0],
          [B, 800, 0],
        ],
        1,
      );

      // Assert
      expect(ends()).toEqual([`c1: ${copiesOf(A)[0]} -> ${copiesOf(B)[0]}`]);
    });

    it('should draw it from the annotation once it is on the board, and from every copy of it', async () => {
      // Arrange
      const server = new FakeServer();
      server.connections = [onA()];

      // Act
      await boardWith(
        server,
        [
          [A, 0, 0],
          [NOTE, 0, 600],
          [NOTE, 0, 1200],
          [B, 800, 0],
        ],
        2,
      );

      // Assert
      const [n1, n2] = copiesOf(NOTE);
      const [b] = copiesOf(B);
      expect(ends()).toEqual([`c1: ${n1} -> ${b}`, `c1: ${n2} -> ${b}`].sort());
    });

    it('should draw nothing between an annotation and its own page', async () => {
      // Arrange
      const server = new FakeServer();
      server.connections = [connection('c1', NOTE, A, { sourcePage: A })];

      // Act
      board = await createTestBoard({ server });
      await board.dropUrl(A, { x: 0, y: 0 });
      await settle();

      // Assert
      expect(board.arrows()).toHaveLength(0);
    });
  });

  it('should remove the arrows of a connection deleted elsewhere on the next refresh', async () => {
    // Arrange
    const server = new FakeServer();
    server.connections = [connection('c1', A, B), connection('c2', B, C)];
    await boardWith(
      server,
      [
        [A, 0, 0],
        [B, 600, 0],
        [C, 1200, 0],
      ],
      2,
    );

    // Act
    server.connections = [connection('c2', B, C)];
    board.timedRefresh();

    // Assert
    await vi.waitFor(() =>
      expect(board.arrows().map((arrow) => arrow.connectionId)).toEqual(['c2']),
    );
  });

  it("should keep a link's arrows when its connections fail to load", async () => {
    // Arrange
    const server = new FakeServer();
    server.connections = [connection('c1', A, B)];
    await boardWith(
      server,
      [
        [A, 0, 0],
        [B, 600, 0],
      ],
      1,
    );
    const before = board.arrows();
    server.connections = [];
    server.connectionsFailing = true;

    // Act
    board.timedRefresh();
    await vi.waitFor(() =>
      expect(
        server.calls.filter((call) => call.method === 'getLinks'),
      ).toHaveLength(2),
    );
    await settle();

    // Assert
    expect(board.arrows()).toEqual(before);
  });

  it('should remove at once the arrows of a connection deleted in another tab', async () => {
    // Arrange
    const server = new FakeServer();
    server.connections = [connection('c1', A, B), connection('c2', B, C)];
    await boardWith(
      server,
      [
        [A, 0, 0],
        [B, 600, 0],
        [C, 1200, 0],
      ],
      2,
    );

    // Act
    server.connections = [connection('c2', B, C)];
    fromAnotherTab({ connectionIds: ['c1'] });

    // Assert
    await vi.waitFor(() =>
      expect(board.arrows().map((arrow) => arrow.connectionId)).toEqual(['c2']),
    );
  });

  it('should draw at once a connection made in another tab', async () => {
    // Arrange
    const server = new FakeServer();
    await boardWith(
      server,
      [
        [A, 0, 0],
        [B, 600, 0],
      ],
      0,
    );
    await settle();

    // Act
    server.connections = [connection('c1', A, B)];
    fromAnotherTab({ urls: [A, B] });

    // Assert
    await vi.waitFor(() => expect(board.arrows()).toHaveLength(1));
  });

  it('should refresh arrows when the board is reopened, however recently they were fetched', async () => {
    // Arrange
    const server = new FakeServer();
    server.connections = [connection('c1', A, B)];
    await boardWith(
      server,
      [
        [A, 0, 0],
        [B, 600, 0],
      ],
      1,
    );
    const first = board;
    await first.dispose();
    server.connections = [];

    // Act
    board = await createTestBoard({
      storage: first.storage,
      canvasId: first.canvasId,
      server,
    });

    // Assert
    await vi.waitFor(() => expect(board.arrows()).toEqual([]));
  });

  it('should follow a connection whose type changed elsewhere', async () => {
    // Arrange
    const server = new FakeServer();
    server.connections = [connection('c1', A, B)];
    await boardWith(
      server,
      [
        [A, 0, 0],
        [B, 600, 0],
      ],
      1,
    );
    const [before] = board.arrows();

    // Act
    server.connections = [connection('c1', A, B, { type: 'OPPOSES' })];
    board.timedRefresh();

    // Assert
    await vi.waitFor(() =>
      expect(board.editor.getShape(before.id)!.meta).toMatchObject({
        connectionType: 'OPPOSES',
      }),
    );
    expect(board.arrows()).toEqual([before]);
  });

  // A connection arrow and a third card to drag it towards
  async function boardWithArrowAndSpareCard() {
    const server = new FakeServer();
    server.connections = [connection('c1', A, B)];
    await boardWith(
      server,
      [
        [A, 0, 0],
        [B, 600, 0],
        [C, 600, 500],
      ],
      1,
    );
    const [arrow] = board.arrows();
    return {
      before: arrow,
      shape: board.editor.getShape<TLArrowShape>(arrow.id)!,
    };
  }

  it('should give a connection arrow no ends to drag', async () => {
    // Arrange
    const { shape } = await boardWithArrowAndSpareCard();

    // Act
    board.editor.select(shape.id);

    // Assert
    expect(board.editor.getShapeHandles(shape) ?? []).toEqual([]);
  });

  it('should keep a connection arrow bound to its cards when it is dragged', async () => {
    // Arrange
    const { before, shape } = await boardWithArrowAndSpareCard();
    const middle = board.editor.getShapePageBounds(shape)!.center;
    board.editor.select(shape.id);

    // Act
    board.drag([middle.x, middle.y], [600, 500]);

    // Assert
    expect(board.arrows()).toEqual([before]);
    expect(board.editor.getShape(shape.id)!.props).toEqual(shape.props);
    await settle();
    expect(board.arrows()).toEqual([before]);
  });

  it("should keep a connection arrow's style when the user restyles it", async () => {
    // Arrange
    const { shape } = await boardWithArrowAndSpareCard();
    board.editor.select(shape.id);

    // Act
    board.editor.setStyleForSelectedShapes(DefaultColorStyle, 'red');
    board.editor.setStyleForSelectedShapes(DefaultDashStyle, 'draw');

    // Assert
    expect(board.editor.getShape(shape.id)!.props).toEqual(shape.props);
  });

  it("should draw the viewer's connections solid and other people's dotted", async () => {
    // Arrange
    const server = new FakeServer();
    server.connections = [
      connection('mine', A, B),
      connection('ghost', B, C, { curatorId: 'did:plc:someone-else' }),
    ];

    // Act
    await boardWith(
      server,
      [
        [A, 0, 0],
        [B, 600, 0],
        [C, 1200, 0],
      ],
      2,
    );

    // Assert
    const dashOf = (connectionId: string) => {
      const arrow = board
        .arrows()
        .find((candidate) => candidate.connectionId === connectionId)!;
      return board.editor.getShape<TLArrowShape>(arrow.id)!.props.dash;
    };
    expect(dashOf('mine')).toBe('solid');
    expect(dashOf('ghost')).toBe('dotted');
  });

  it('should change nothing when the same refresh runs twice', async () => {
    // Arrange
    const server = new FakeServer();
    server.connections = [connection('c1', A, B)];
    await boardWith(
      server,
      [
        [A, 0, 0],
        [A, 0, 600],
        [B, 800, 0],
      ],
      2,
    );
    board.timedRefresh();
    await settle();
    let changes = 0;
    const unlisten = board.editor.store.listen(() => changes++, {
      scope: 'document',
    });

    // Act
    board.timedRefresh();
    await settle();
    unlisten();

    // Assert
    expect(changes).toBe(0);
  });

  it("should remove a deleted card's arrows, and bring them back with it on undo", async () => {
    // Arrange
    const server = new FakeServer();
    server.connections = [connection('c1', A, B)];
    await boardWith(
      server,
      [
        [A, 0, 0],
        [B, 800, 0],
      ],
      1,
    );
    const before = board.arrows();
    const [a] = copiesOf(A);

    // Act
    board.editor.markHistoryStoppingPoint('delete');
    board.editor.deleteShape(a);
    await vi.waitFor(() => expect(board.arrows()).toEqual([]));
    board.editor.undo();

    // Assert
    await vi.waitFor(() => expect(board.arrows()).toEqual(before));
  });

  it('should remove again an arrow an undo brought back after its connection was deleted', async () => {
    // Arrange
    const server = new FakeServer();
    server.connections = [connection('c1', A, B)];
    await boardWith(
      server,
      [
        [A, 0, 0],
        [B, 800, 0],
      ],
      1,
    );
    const [a] = copiesOf(A);
    board.editor.markHistoryStoppingPoint('delete');
    board.editor.deleteShape(a);
    await vi.waitFor(() => expect(board.arrows()).toEqual([]));
    server.connections = [];
    board.timedRefresh();
    await settle();
    board.editor.undo();
    await settle();

    // Act
    board.timedRefresh();

    // Assert
    await vi.waitFor(() => expect(board.arrows()).toEqual([]));
    expect(board.editor.getShape(a)).toBeDefined();
  });

  it('should show its arrows when the board is reopened, before any refresh returns', async () => {
    // Arrange
    const server = new FakeServer();
    server.connections = [connection('c1', A, B)];
    await boardWith(
      server,
      [
        [A, 0, 0],
        [B, 800, 0],
      ],
      1,
    );
    const before = board.arrows();
    const first = board;
    await first.dispose();
    server.holdResponses();

    // Act
    board = await createTestBoard({
      storage: first.storage,
      canvasId: first.canvasId,
      server,
    });

    // Assert
    expect(board.arrows()).toEqual(before);
  });

  it('should leave connection arrows and their bindings out of the saved board', async () => {
    // Arrange
    const server = new FakeServer();
    server.connections = [connection('c1', A, B)];
    await boardWith(
      server,
      [
        [A, 0, 0],
        [B, 800, 0],
      ],
      1,
    );
    const first = board;

    // Act
    await first.dispose();

    // Assert
    const saved = await first.storage.openCanvas(
      first.canvasId,
      first.editor.store.schema.serialize(),
    );
    if (saved.status !== 'ready') throw new Error('not saved');
    const records = Object.values(saved.document!.store) as {
      typeName: string;
      type?: string;
    }[];
    expect(
      records.filter((record) => record.type === 'link-card'),
    ).toHaveLength(2);
    expect(records.some((record) => record.type === 'arrow')).toBe(false);
    expect(records.some((record) => record.typeName === 'binding')).toBe(false);
  });

  it("should draw arrows in a read-only tab and keep them through the writer's saves", async () => {
    // Arrange
    const server = new FakeServer();
    server.connections = [connection('c1', A, B)];
    await boardWith(
      server,
      [
        [A, 0, 0],
        [B, 800, 0],
      ],
      1,
    );

    // Act
    otherTab = await board.openInAnotherTab();
    board.editor.createShape({ type: 'note', x: 0, y: 900 });

    // Assert
    await vi.waitFor(() =>
      expect(
        otherTab!.editor
          .getCurrentPageShapes()
          .filter((shape) => shape.type === 'note'),
      ).toHaveLength(1),
    );
    expect(otherTab.arrows()).toEqual(board.arrows());
  });

  it('should correct the arrows of a reopened board on its next refresh', async () => {
    // Arrange
    const server = new FakeServer();
    server.connections = [connection('c1', A, B)];
    await boardWith(
      server,
      [
        [A, 0, 0],
        [B, 800, 0],
      ],
      1,
    );
    const first = board;
    await first.dispose();
    server.connections = [];
    board = await createTestBoard({
      storage: first.storage,
      canvasId: first.canvasId,
      server,
    });
    expect(board.arrows()).toHaveLength(1);

    // Act
    board.timedRefresh();

    // Assert
    await vi.waitFor(() => expect(board.arrows()).toEqual([]));
  });

  describe('focus', () => {
    // A -> B is the viewer's, B -> C a ghost, and C sits apart. Labels are
    // off, so pills show only on focus.
    async function boardWithMineAndGhost(options = { labels: false }) {
      const server = new FakeServer();
      server.connections = [
        connection('mine', A, B),
        connection('ghost', B, C, { curatorId: 'did:plc:someone-else' }),
      ];
      await boardWith(
        server,
        [
          [A, 0, 0],
          [B, 600, 0],
          [C, 600, 600],
        ],
        2,
      );
      if (!options.labels) board.arrowView.toggleLabels();
    }
    const displayOf = (connectionId: string) => {
      const arrow = board
        .arrows()
        .find((candidate) => candidate.connectionId === connectionId)!;
      return board.arrowDisplay(arrow.id);
    };
    const FAINT = { strong: false, pill: false };

    it('should draw every arrow faint and without its type until a card is focused', async () => {
      // Arrange
      await boardWithMineAndGhost();

      // Act
      board.hover([-500, 600]);
      await settle();

      // Assert
      expect(displayOf('mine')).toEqual(FAINT);
      expect(displayOf('ghost')).toEqual(FAINT);
    });

    it("should bring a hovered card's arrows to full strength with their types", async () => {
      // Arrange
      await boardWithMineAndGhost();

      // Act
      board.hover([0, 0]);

      // Assert
      await vi.waitFor(() =>
        expect(displayOf('mine')).toEqual({ strong: true, pill: true }),
      );
      expect(displayOf('ghost')).toEqual(FAINT);
    });

    it("should bring a selected card's arrows to full strength, ghosts included", async () => {
      // Arrange
      await boardWithMineAndGhost();
      const [b] = copiesOf(B);

      // Act
      board.editor.select(b);

      // Assert
      expect(displayOf('mine')).toEqual({ strong: true, pill: true });
      expect(displayOf('ghost')).toEqual({ strong: true, pill: true });
    });

    it("should leave an arrow's display as it was when a card it doesn't join is hovered", async () => {
      // Arrange
      await boardWithMineAndGhost();
      board.hover([-500, 600]);
      await settle();
      const before = displayOf('mine');

      // Act
      board.hover([600, 600]);
      await vi.waitFor(() =>
        expect(displayOf('ghost')).toEqual({ strong: true, pill: true }),
      );

      // Assert: the same value, so the arrow doesn't redraw
      expect(displayOf('mine')).toBe(before);
    });

    it('should draw every arrow at full strength once focus is turned off, naming none while labels are off', async () => {
      // Arrange
      await boardWithMineAndGhost();

      // Act
      board.arrowView.toggleFocus();

      // Assert
      expect(board.arrowView.isFocusOn()).toBe(false);
      expect(displayOf('mine')).toEqual({ strong: true, pill: false });
      expect(displayOf('ghost')).toEqual({ strong: true, pill: false });
    });

    it('should name every arrow by default while leaving unfocused arrows faint', async () => {
      // Arrange
      await boardWithMineAndGhost({ labels: true });

      // Act
      board.hover([-500, 600]);
      await settle();

      // Assert
      expect(board.arrowView.areLabelsOn()).toBe(true);
      expect(displayOf('mine')).toEqual({ strong: false, pill: true });
      expect(displayOf('ghost')).toEqual({ strong: false, pill: true });
    });

    it('should stop naming unfocused arrows once labels are turned off', async () => {
      // Arrange
      await boardWithMineAndGhost({ labels: true });
      board.hover([-500, 600]);
      await settle();

      // Act
      board.arrowView.toggleLabels();

      // Assert
      expect(board.arrowView.areLabelsOn()).toBe(false);
      expect(displayOf('mine')).toEqual(FAINT);
      expect(displayOf('ghost')).toEqual(FAINT);
    });
  });

  describe('hiding', () => {
    // Two copies of A, each connected to B
    async function boardWithTwoCopies() {
      const server = new FakeServer();
      server.connections = [connection('c1', A, B)];
      await boardWith(
        server,
        [
          [A, 0, 0],
          [A, 0, 600],
          [B, 800, 0],
        ],
        2,
      );
      return server;
    }
    const hiddenArrows = (copy: TLShapeId) =>
      board
        .arrows()
        .filter((arrow) => arrow.from === copy)
        .map((arrow) => board.editor.isShapeHidden(arrow.id));

    it('should hide every arrow once cards are only bars, and show them again on zooming in', async () => {
      // Arrange
      await boardWithTwoCopies();
      const zoomTo = (z: number) => {
        board.editor.setCamera({ x: 0, y: 0, z });
        board.editor.emit('tick', 1000);
      };
      const hidden = () =>
        board.arrows().map((arrow) => board.editor.isShapeHidden(arrow.id));

      // Act / Assert
      zoomTo(0.08);
      expect(hidden()).toEqual([true, true]);
      zoomTo(1);
      expect(hidden()).toEqual([false, false]);
    });

    it("should hide one copy's arrows without hiding the other copies'", async () => {
      // Arrange
      await boardWithTwoCopies();
      const [hidden, other] = copiesOf(A);
      board.editor.select(hidden);

      // Act
      board.runAction('toggle-card-arrows');

      // Assert
      expect(hiddenArrows(hidden)).toEqual([true]);
      expect(hiddenArrows(other)).toEqual([false]);
    });

    it("should show a copy's arrows again when toggled twice", async () => {
      // Arrange
      await boardWithTwoCopies();
      const [copy] = copiesOf(A);
      board.editor.select(copy);
      board.runAction('toggle-card-arrows');

      // Act
      board.runAction('toggle-card-arrows');

      // Assert
      expect(hiddenArrows(copy)).toEqual([false]);
    });

    it('should hide every arrow from the board toggle', async () => {
      // Arrange
      await boardWithTwoCopies();

      // Act
      board.arrowView.toggleHidden();

      // Assert
      expect(
        board.arrows().map((arrow) => board.editor.isShapeHidden(arrow.id)),
      ).toEqual([true, true]);
    });

    it('should hide arrows drawn on the board too when every arrow is hidden', async () => {
      // Arrange
      await boardWithTwoCopies();
      board.editor.setCurrentTool('arrow');
      board.drag([2000, 2000], [2400, 2000]);
      const drawn = board.editor
        .getCurrentPageShapes()
        .find((shape) => shape.type === 'arrow' && !shape.meta.connectionId)!;

      // Act
      board.arrowView.toggleHidden();

      // Assert
      expect(board.editor.isShapeHidden(drawn.id)).toBe(true);
    });

    it('should keep hiding out of undo', async () => {
      // Arrange
      await boardWithTwoCopies();
      const [copy] = copiesOf(A);
      const [b] = copiesOf(B);
      const before = board.editor.getShape(b)!;
      board.drag([800, 0], [800, 300]);
      board.editor.select(copy);
      board.runAction('toggle-card-arrows');
      board.arrowView.toggleFocus();

      // Act
      board.editor.undo();

      // Assert
      expect(board.editor.getShape(b)!.y).toBe(before.y);
      expect(hiddenArrows(copy)).toEqual([true]);
      expect(board.arrowView.isFocusOn()).toBe(false);
    });

    it('should keep arrows hidden when their connection changes elsewhere', async () => {
      // Arrange
      const server = await boardWithTwoCopies();
      const [copy] = copiesOf(A);
      board.editor.select(copy);
      board.runAction('toggle-card-arrows');

      // Act
      server.connections = [connection('c1', A, B, { type: 'OPPOSES' })];
      board.timedRefresh();
      await vi.waitFor(() =>
        expect(board.editor.getShape(board.arrows()[0].id)!.meta).toMatchObject(
          { connectionType: 'OPPOSES' },
        ),
      );

      // Assert
      expect(hiddenArrows(copy)).toEqual([true]);
    });

    it('should restore the arrow toggles when the board is reopened', async () => {
      // Arrange
      const server = await boardWithTwoCopies();
      board.arrowView.toggleFocus();
      board.arrowView.toggleHidden();
      const first = board;
      await first.dispose();

      // Act
      board = await createTestBoard({
        storage: first.storage,
        canvasId: first.canvasId,
        server,
      });

      // Assert
      expect(board.arrowView.isFocusOn()).toBe(false);
      expect(board.arrowView.areHidden()).toBe(true);
      expect(
        board.arrows().map((arrow) => board.editor.isShapeHidden(arrow.id)),
      ).toEqual([true, true]);
    });
  });
});

describe('hiding notes', () => {
  const NOTED = 'https://example.com/noted';
  const PLAIN = 'https://example.com/plain';
  const author = { id: 'did:plc:tester', name: 'Tester', handle: 'tester' };
  const heightOf = (id: TLShapeId) =>
    board.editor.getShapePageBounds(id)!.height;

  // Two copies of a link with a note, and one link without
  async function boardWithNotes() {
    const server = new FakeServer();
    server.links.set(
      NOTED,
      testLink(NOTED, {
        saved: true,
        note: { id: 'note-1', text: 'Worth a read', author },
      }),
    );
    board = await createTestBoard({ server });
    await board.dropUrl(NOTED, { x: 0, y: 0 });
    await board.dropUrl(NOTED, { x: 800, y: 0 });
    await board.dropUrl(PLAIN, { x: 1600, y: 0 });
    const [noted, copy, plain] = board.linkCards().map((card) => card.id);
    await vi.waitFor(() =>
      expect(heightOf(noted)).toBeGreaterThan(heightOf(plain)),
    );
    return { server, noted, copy, plain, full: heightOf(noted) };
  }

  const reopen = async (server: FakeServer) => {
    const first = board;
    await first.dispose();
    board = await createTestBoard({
      storage: first.storage,
      canvasId: first.canvasId,
      server,
    });
  };

  it('should shrink only the selected copy, in place, and grow it back', async () => {
    // Arrange
    const { noted, copy, plain, full } = await boardWithNotes();
    const { x, y } = board.editor.getShape(noted)!;
    board.editor.select(noted);

    // Act / Assert
    board.runAction('toggle-card-notes');
    expect(heightOf(noted)).toBe(heightOf(plain));
    expect(heightOf(copy)).toBe(full);
    expect(board.editor.getShape(noted)).toMatchObject({ x, y });
    board.runAction('toggle-card-notes');
    expect(heightOf(noted)).toBe(full);
  });

  it('should leave selected cards without a note alone', async () => {
    // Arrange
    const { noted, plain } = await boardWithNotes();
    board.editor.select(noted, plain);

    // Act
    board.runAction('toggle-card-notes');

    // Assert
    expect(board.editor.getShape(noted)!.props).toMatchObject({
      note: 'hide',
    });
    expect(board.editor.getShape(plain)!.props).toMatchObject({
      note: 'auto',
    });
  });

  it('should keep a card hidden once the whole view shows notes again', async () => {
    // Arrange
    const { noted, copy, plain, full } = await boardWithNotes();
    board.editor.select(noted);
    board.runAction('toggle-card-notes');

    // Act / Assert
    board.noteView.toggleHidden();
    expect(heightOf(copy)).toBe(heightOf(plain));
    board.noteView.toggleHidden();
    expect(heightOf(copy)).toBe(full);
    expect(heightOf(noted)).toBe(heightOf(plain));
  });

  it('should hide notes in one view without changing the board', async () => {
    // Arrange
    const { server, noted, plain } = await boardWithNotes();
    const before = board.editor.store.serialize('document');

    // Act
    board.noteView.toggleHidden();

    // Assert
    expect(heightOf(noted)).toBe(heightOf(plain));
    expect(board.editor.store.serialize('document')).toEqual(before);
    await reopen(server);
    expect(board.noteView.areHidden()).toBe(true);
    expect(board.noteView.areHiddenForEveryone()).toBe(false);
  });

  it('should hide notes for everyone in another tab, which can still show them', async () => {
    // Arrange
    const { noted, plain, full } = await boardWithNotes();
    const otherTab = await board.openInAnotherTab();
    const heightThere = (id: TLShapeId) =>
      otherTab.editor.getShapePageBounds(id)!.height;

    try {
      // Act / Assert
      board.noteView.toggleHiddenForEveryone();
      await vi.waitFor(() =>
        expect(heightThere(noted)).toBe(heightThere(plain)),
      );
      otherTab.noteView.toggleHidden();
      expect(heightThere(noted)).toBe(full);
      expect(heightOf(noted)).toBe(heightOf(plain));
      // It only reads the board
      otherTab.noteView.toggleHiddenForEveryone();
      expect(otherTab.noteView.areHiddenForEveryone()).toBe(true);
    } finally {
      await otherTab.dispose();
    }
  });

  it("should drop the view's own choice when setting it for everyone", async () => {
    // Arrange
    await boardWithNotes();
    board.noteView.toggleHiddenForEveryone();
    board.noteView.toggleHidden();
    expect(board.noteView.areHidden()).toBe(false);

    // Act
    board.noteView.toggleHiddenForEveryone();
    board.noteView.toggleHiddenForEveryone();

    // Assert
    expect(board.noteView.areHidden()).toBe(true);
  });

  it('should keep a note hidden when it changes', async () => {
    // Arrange
    const { server, noted, plain } = await boardWithNotes();
    board.editor.select(noted);
    board.runAction('toggle-card-notes');
    const savedHeight = () =>
      board.linkCards().find((card) => card.id === noted)!.props.h;
    const before = savedHeight();

    // Act
    server.links.set(
      NOTED,
      testLink(NOTED, {
        saved: true,
        note: { id: 'note-1', text: 'A longer thought. '.repeat(20), author },
      }),
    );
    board.timedRefresh();

    // Assert
    await vi.waitFor(() => expect(savedHeight()).toBeGreaterThan(before));
    expect(heightOf(noted)).toBe(heightOf(plain));
  });

  it('should keep hiding out of undo', async () => {
    // Arrange
    const { noted, copy } = await boardWithNotes();
    const before = board.editor.getShape(copy)!;
    board.drag([800, 0], [800, 300]);
    expect(board.editor.getShape(copy)!.y).not.toBe(before.y);
    board.editor.select(noted);
    board.runAction('toggle-card-notes');
    board.noteView.toggleHiddenForEveryone();

    // Act
    board.editor.undo();

    // Assert
    expect(board.editor.getShape(copy)!.y).toBe(before.y);
    expect(board.editor.getShape(noted)!.props).toMatchObject({
      note: 'hide',
    });
    expect(board.noteView.areHiddenForEveryone()).toBe(true);
  });

  it("should show one card's note while the rest stay hidden", async () => {
    // Arrange
    const { noted, copy, plain, full } = await boardWithNotes();
    board.noteView.toggleHidden();
    board.editor.select(noted);

    // Act / Assert
    board.runAction('toggle-card-notes');
    expect(heightOf(noted)).toBe(full);
    expect(heightOf(copy)).toBe(heightOf(plain));
    board.runAction('toggle-card-notes');
    expect(heightOf(noted)).toBe(heightOf(plain));
    expect(board.editor.getShape(noted)!.props).toMatchObject({ note: 'auto' });
  });

  it.each(['toggleHidden', 'toggleHiddenForEveryone'] as const)(
    'should hide a card shown on its own when every note is hidden again by %s',
    async (toggle) => {
      // Arrange
      const { noted, plain, full } = await boardWithNotes();
      board.noteView[toggle]();
      board.editor.select(noted);
      board.runAction('toggle-card-notes');
      expect(heightOf(noted)).toBe(full);

      // Act
      board.noteView[toggle]();
      board.noteView[toggle]();

      // Assert
      expect(heightOf(noted)).toBe(heightOf(plain));
    },
  );

  it('should hide a card the board shows when hiding every note in one view', async () => {
    // Arrange
    const { noted, plain, full } = await boardWithNotes();
    board.noteView.toggleHiddenForEveryone();
    board.editor.select(noted);
    board.runAction('toggle-card-notes');
    expect(heightOf(noted)).toBe(full);

    // Act
    board.noteView.toggleHidden();
    board.noteView.toggleHidden();

    // Assert
    expect(heightOf(noted)).toBe(heightOf(plain));
    expect(board.editor.getShape(noted)!.props).toMatchObject({ note: 'show' });
  });

  it('should show a card only in the view that hides the rest, and after reopening', async () => {
    // Arrange
    const { server, noted, copy, plain, full } = await boardWithNotes();
    const before = board.editor.store.serialize('document');
    board.noteView.toggleHidden();
    board.editor.select(noted);

    // Act
    board.runAction('toggle-card-notes');

    // Assert
    expect(board.editor.store.serialize('document')).toEqual(before);
    await reopen(server);
    expect(heightOf(noted)).toBe(full);
    expect(heightOf(copy)).toBe(heightOf(plain));
  });

  it("should keep a moved card's note hidden when the move is undone and redone", async () => {
    // Arrange
    const { noted } = await boardWithNotes();
    const before = board.editor.getShape(noted)!;
    board.drag([0, 0], [0, 300]);
    const moved = board.editor.getShape(noted)!;
    expect(moved.y).not.toBe(before.y);
    board.editor.select(noted);
    board.runAction('toggle-card-notes');

    // Act / Assert
    board.editor.undo();
    expect(board.editor.getShape(noted)).toMatchObject({
      y: before.y,
      props: { note: 'hide' },
    });
    board.editor.redo();
    expect(board.editor.getShape(noted)).toMatchObject({
      y: moved.y,
      props: { note: 'hide' },
    });
  });

  it("should leave no room for a hidden note the viewer isn't sent", async () => {
    // Arrange
    const { noted, plain, full } = await boardWithNotes();
    board.noteView.toggleHiddenForEveryone();

    // Act
    board.queryClient.setQueryData(canvasKeys.link(NOTED), testLink(NOTED));
    board.editor.run(() =>
      board.editor.updateShape({
        id: noted,
        type: 'link-card',
        props: { h: full },
      }),
    );

    // Assert
    expect(heightOf(noted)).toBe(heightOf(plain));
  });

  it("should leave a card's saved setting alone when showing it in one view", async () => {
    // Arrange
    const { noted, full } = await boardWithNotes();
    board.editor.select(noted);
    board.runAction('toggle-card-notes');
    board.noteView.toggleHidden();

    // Act / Assert
    board.runAction('toggle-card-notes');
    expect(heightOf(noted)).toBe(full);
    expect(board.editor.getShape(noted)!.props).toMatchObject({ note: 'hide' });
  });

  it('should keep a card hidden on its own when hiding it along with a shown one', async () => {
    // Arrange
    const { noted, copy } = await boardWithNotes();
    board.editor.select(noted);
    board.runAction('toggle-card-notes');
    board.noteView.toggleHiddenForEveryone();
    board.editor.select(copy);
    board.runAction('toggle-card-notes');

    // Act
    board.editor.select(noted, copy);
    board.runAction('toggle-card-notes');

    // Assert
    expect(board.editor.getShape(noted)!.props).toMatchObject({ note: 'hide' });
    expect(board.editor.getShape(copy)!.props).toMatchObject({ note: 'auto' });
  });

  it('should hide a note the link got while it was off the board', async () => {
    // Arrange
    const { plain } = await boardWithNotes();
    const bare = heightOf(plain);
    board.editor.markHistoryStoppingPoint('delete');
    board.editor.deleteShape(plain);
    board.editor.store._flushHistory();
    board.queryClient.setQueryData(
      canvasKeys.link(PLAIN),
      testLink(PLAIN, { note: { id: 'note-2', text: 'New', author } }),
    );
    board.editor.undo();
    await vi.waitFor(() => expect(heightOf(plain)).toBeGreaterThan(bare));
    board.editor.select(plain);

    // Act
    board.runAction('toggle-card-notes');

    // Assert
    expect(heightOf(plain)).toBe(bare);
  });

  it("should leave the viewer's choice out of every overlapping thumbnail", async () => {
    // Arrange
    await boardWithNotes();
    const { thumbnailsDrawing } = cardNotes(board.editor);
    const finish: (() => void)[] = [];
    const toImage = board.editor.toImage;
    board.editor.toImage = (...args) =>
      new Promise<void>((resolve) => finish.push(resolve)).then(() =>
        toImage(...args),
      );
    const visibility = vi
      .spyOn(document, 'visibilityState', 'get')
      .mockReturnValue('hidden');
    const editAndLeave = () => {
      board.editor.createShape({ type: 'note', x: 0, y: 900 });
      board.editor.store._flushHistory();
      document.dispatchEvent(new Event('visibilitychange'));
    };

    try {
      // Act / Assert
      editAndLeave();
      await vi.waitFor(() => expect(finish).toHaveLength(1));
      editAndLeave();
      await vi.waitFor(() => expect(finish).toHaveLength(2));
      finish[0]();
      await vi.waitFor(() => expect(thumbnailsDrawing.get()).toBe(1));
      finish[1]();
      await vi.waitFor(() => expect(thumbnailsDrawing.get()).toBe(0));
    } finally {
      finish.forEach((resolve) => resolve());
      visibility.mockRestore();
      board.editor.toImage = toImage;
    }
  });

  it('should measure a grouped card with its note for the thumbnail', async () => {
    // Arrange
    const { noted, copy, full } = await boardWithNotes();
    board.editor.groupShapes([noted, copy]);

    // Act
    board.noteView.toggleHidden();

    // Assert
    const card = board.editor.getShape(noted)!;
    expect(heightOf(noted)).toBeLessThan(full);
    expect(savedPageBounds(board.editor, card)!.height).toBe(full);
  });

  it('should place connected links round the middle of a rotated card', async () => {
    // Arrange
    const server = new FakeServer();
    server.connections = [
      {
        id: 'c1',
        type: 'RELATED',
        sourceUrl: NOTED,
        targetUrl: PLAIN,
        curatorId: 'did:plc:someone',
      },
    ];
    board = await createTestBoard({ server });
    await board.dropUrl(NOTED, { x: 0, y: 0 });
    const [card] = board.linkCards();
    await vi.waitFor(() =>
      expect(board.linkSeed.unplaced(card.id)).toEqual([PLAIN]),
    );
    const centreOf = (id: TLShapeId) =>
      board.editor.getShapePageBounds(id)!.center;
    const offset = async () => {
      await board.linkSeed.placeMore(card.id);
      const placed = board
        .linkCards()
        .find(({ props }) => props.url === PLAIN)!;
      return centreOf(placed.id).sub(centreOf(card.id));
    };
    const upright = await offset();
    board.editor.undo();
    board.editor.updateShape({
      id: card.id,
      type: card.type,
      rotation: Math.PI / 2,
    });

    // Act
    const rotated = await offset();

    // Assert
    expect(rotated.x).toBeCloseTo(upright.x);
    expect(rotated.y).toBeCloseTo(upright.y);
  });

  it("should show a card's own hidden note while the rest stay hidden", async () => {
    // Arrange
    const { noted, full } = await boardWithNotes();
    board.editor.select(noted);
    board.runAction('toggle-card-notes');
    board.noteView.toggleHiddenForEveryone();

    // Act
    board.runAction('toggle-card-notes');

    // Assert
    expect(heightOf(noted)).toBe(full);
  });

  it.each([
    { version: 0, props: {}, note: 'auto' },
    { version: 1, props: { hideNote: false }, note: 'auto' },
    { version: 1, props: { hideNote: true }, note: 'hide' },
  ])(
    'should open a board saved at version $version with $props',
    async ({ version, props, note }) => {
      // Arrange
      const { noted } = await boardWithNotes();
      const { store } = board.editor;
      const snapshot = JSON.parse(JSON.stringify(store.getStoreSnapshot()));
      snapshot.schema.sequences['com.tldraw.shape.link-card'] = version;
      delete snapshot.store[noted].props.note;
      Object.assign(snapshot.store[noted].props, props);

      // Act
      const migrated = store.schema.migrateStoreSnapshot(snapshot);

      // Assert
      expect(migrated).toMatchObject({
        type: 'success',
        value: { [noted]: { props: { note } } },
      });
    },
  );
});

describe('making connections', () => {
  const settle = () => new Promise((resolve) => setTimeout(resolve, 20));
  const A = 'https://example.com/a';
  const B = 'https://example.com/b';
  const writes = () =>
    board.server.calls.filter(({ method }) =>
      ['createConnection', 'deleteConnection'].includes(method),
    );

  // A at the left, B at the right, both loaded
  async function boardWithTwoLinks() {
    board = await createTestBoard();
    await board.dropUrl(A, { x: 0, y: 0 });
    await board.dropUrl(B, { x: 800, y: 0 });
    await settle();
  }

  it('should open the type picker on an arrow drawn from one link to another, and publish Relates to on Enter', async () => {
    // Arrange
    await boardWithTwoLinks();

    // Act
    board.drawArrow([0, 0], [800, 0]);
    const opened = board.connectionPicker.state.get();
    await board.connectionPicker.publish();

    // Assert
    expect(opened).toMatchObject({
      sourceUrl: A,
      targetUrl: B,
      highlighted: 'RELATED',
    });
    expect(writes()).toEqual([
      {
        method: 'createConnection',
        args: [{ sourceUrl: A, targetUrl: B, type: 'RELATED' }],
      },
    ]);
    await vi.waitFor(() => expect(board.arrows()).toHaveLength(1));
    expect(board.sketchArrows()).toEqual([]);
    expect(board.connectionPicker.state.get()).toBeNull();
  });
  it('should publish a connection drawn from an annotation by its page, and draw it from the annotation', async () => {
    // Arrange
    const server = new FakeServer();
    const note = testAnnotationLink({ url: B });
    server.links.set(note.url, note);
    board = await createTestBoard({ server });
    await board.dropUrl(note.url, { x: 0, y: 0 });
    await board.dropUrl(A, { x: 800, y: 0 });
    await board.dropUrl(B, { x: 0, y: 800 });
    await settle();

    // Act
    board.drawArrow([0, 0], [800, 0]);
    await board.connectionPicker.publish();

    // Assert
    expect(writes()).toEqual([
      {
        method: 'createConnection',
        args: [{ sourceUrl: note.url, targetUrl: A, type: 'RELATED' }],
      },
    ]);
    await vi.waitFor(() => expect(board.arrows()).toHaveLength(1));
    const [from] = board
      .linkCards()
      .filter((card) => card.props.url === note.url);
    expect(board.arrows()[0].from).toBe(from.id);
  });

  it("should refresh an annotation's page once a connection from the annotation is published", async () => {
    // Arrange
    const server = new FakeServer();
    const note = testAnnotationLink({ url: B });
    server.links.set(note.url, note);
    board = await createTestBoard({ server });
    await board.dropUrl(note.url, { x: 0, y: 0 });
    await board.dropUrl(A, { x: 800, y: 0 });
    await board.dropUrl(B, { x: 0, y: 800 });
    await settle();
    const fetchesOfB = () =>
      server.calls.filter(
        ({ method, args }) =>
          method === 'getLinks' && (args[0] as string[]).includes(B),
      ).length;
    const before = fetchesOfB();

    // Act
    board.drawArrow([0, 0], [800, 0]);
    await board.connectionPicker.publish();

    // Assert
    await vi.waitFor(() => expect(fetchesOfB()).toBe(before + 1));
  });

  it('should tell other tabs once about a connection I publish', async () => {
    // Arrange
    await boardWithTwoLinks();
    const otherTab = new BroadcastChannel(LINK_CHANGES_CHANNEL);
    const heard: LinkChange[] = [];
    otherTab.onmessage = (event: MessageEvent<LinkChange>) =>
      heard.push(event.data);

    // Act
    board.drawArrow([0, 0], [800, 0]);
    await board.connectionPicker.publish();
    await settle();
    otherTab.close();

    // Assert
    expect(heard).toEqual([{ urls: [A, B] }]);
  });

  it('should move through the types with the arrow keys and publish the one highlighted', async () => {
    // Arrange
    await boardWithTwoLinks();
    board.drawArrow([0, 0], [800, 0]);

    // Act
    board.connectionPicker.moveHighlight(1);
    board.connectionPicker.moveHighlight(1);
    board.connectionPicker.moveHighlight(-1);
    await board.connectionPicker.publish();

    // Assert
    expect(writes()).toEqual([
      {
        method: 'createConnection',
        args: [{ sourceUrl: A, targetUrl: B, type: 'SUPPORTS' }],
      },
    ]);
  });

  it('should continue with the arrow keys from the type the pointer highlighted', async () => {
    // Arrange
    await boardWithTwoLinks();
    board.drawArrow([0, 0], [800, 0]);

    // Act
    board.connectionPicker.highlight('OPPOSES');
    board.connectionPicker.moveHighlight(1);

    // Assert
    const types = CONNECTION_TYPES.map((type) => type.value);
    expect(board.connectionPicker.state.get()?.highlighted).toBe(
      types[types.indexOf('OPPOSES') + 1],
    );
  });

  it('should wrap round from the first type to the last', async () => {
    // Arrange
    await boardWithTwoLinks();
    board.drawArrow([0, 0], [800, 0]);

    // Act
    board.connectionPicker.moveHighlight(-1);

    // Assert
    expect(board.connectionPicker.state.get()?.highlighted).toBe('REFERENCES');
  });

  it('should publish the connection the other way round once swapped', async () => {
    // Arrange
    await boardWithTwoLinks();
    board.drawArrow([0, 0], [800, 0]);

    // Act
    board.connectionPicker.swap();
    const named = board.connectionPicker.state.get();
    await board.connectionPicker.publish('OPPOSES');

    // Assert
    expect(named).toMatchObject({ sourceUrl: B, targetUrl: A });
    expect(writes()).toEqual([
      {
        method: 'createConnection',
        args: [{ sourceUrl: B, targetUrl: A, type: 'OPPOSES' }],
      },
    ]);
  });

  it('should leave no arrow and call nothing when the picker is dismissed with Escape', async () => {
    // Arrange
    await boardWithTwoLinks();
    board.drawArrow([0, 0], [800, 0]);

    // Act
    board.connectionPicker.discard();
    await settle();

    // Assert
    expect(board.connectionPicker.state.get()).toBeNull();
    expect(board.sketchArrows()).toEqual([]);
    expect(board.arrows()).toEqual([]);
    expect(writes()).toEqual([]);
  });

  it('should not bring the discarded arrow back on undo or redo', async () => {
    // Arrange
    await boardWithTwoLinks();
    board.drawArrow([0, 0], [800, 0]);
    board.connectionPicker.discard();

    // Act
    board.runAction('undo');
    board.runAction('redo');

    // Assert
    expect(board.sketchArrows()).toEqual([]);
    expect(board.linkCards()).toHaveLength(2);
  });

  it('should keep an arrow to a sticky note on the board without opening the picker', async () => {
    // Arrange
    await boardWithTwoLinks();
    board.editor.createShape({ type: 'note', x: -100, y: 400 });

    // Act
    board.drawArrow([0, 0], [0, 500]);
    await settle();

    // Assert
    expect(board.connectionPicker.state.get()).toBeNull();
    expect(board.sketchArrows()).toHaveLength(1);
    expect(writes()).toEqual([]);
  });

  it('should keep an arrow from a drawing to a link on the board without opening the picker', async () => {
    // Arrange
    await boardWithTwoLinks();
    board.editor.setCurrentTool('draw');
    board.drag([300, 500], [500, 600]);

    // Act
    board.drawArrow([400, 550], [800, 0]);
    await settle();

    // Assert
    expect(board.connectionPicker.state.get()).toBeNull();
    expect(board.sketchArrows()).toHaveLength(1);
    expect(writes()).toEqual([]);
  });

  it('should show a toast with Undo after publishing, whose Undo deletes the connection', async () => {
    // Arrange
    await boardWithTwoLinks();
    board.drawArrow([0, 0], [800, 0]);
    await board.connectionPicker.publish();
    await vi.waitFor(() => expect(board.arrows()).toHaveLength(1));
    const toast = board.undoToast.current.get();

    // Act
    board.undoToast.undo();

    // Assert
    expect(toast).toMatchObject({
      sourceUrl: A,
      targetUrl: B,
      type: 'RELATED',
    });
    await vi.waitFor(() => expect(board.arrows()).toEqual([]));
    expect(writes().map(({ method, args }) => [method, args[0]])).toEqual([
      ['createConnection', { sourceUrl: A, targetUrl: B, type: 'RELATED' }],
      ['deleteConnection', 'new-1'],
    ]);
    expect(board.undoToast.current.get()).toBeNull();
  });

  it('should delete the published connection on Cmd+Z while the toast shows, with nothing to redo', async () => {
    // Arrange
    await boardWithTwoLinks();
    board.drawArrow([0, 0], [800, 0]);
    await board.connectionPicker.publish();
    await vi.waitFor(() => expect(board.arrows()).toHaveLength(1));

    // Act
    board.runAction('undo');
    await vi.waitFor(() => expect(board.arrows()).toEqual([]));
    board.runAction('redo');
    await settle();

    // Assert
    expect(writes().map(({ method }) => method)).toEqual([
      'createConnection',
      'deleteConnection',
    ]);
    expect(board.arrows()).toEqual([]);
    expect(board.sketchArrows()).toEqual([]);
    expect(board.linkCards()).toHaveLength(2);
  });

  it('should undo board edits as usual on Cmd+Z once the toast has gone', async () => {
    // Arrange
    await boardWithTwoLinks();
    board.drawArrow([0, 0], [800, 0]);
    await board.connectionPicker.publish();
    await vi.waitFor(() => expect(board.arrows()).toHaveLength(1));
    board.undoToast.dismiss();

    // Act
    board.runAction('undo');
    await settle();

    // Assert
    expect(writes().map(({ method }) => method)).toEqual(['createConnection']);
    expect(board.linkCards()).toHaveLength(1);
  });

  it('should show the connection as publishing until the server answers', async () => {
    // Arrange
    await boardWithTwoLinks();
    board.drawArrow([0, 0], [800, 0]);
    const respond = board.server.holdResponses();

    // Act
    const published = board.connectionPicker.publish();
    const whilePublishing = board.undoToast.publishing.get();
    respond();
    await published;

    // Assert
    expect(whilePublishing).toEqual({
      sourceUrl: A,
      targetUrl: B,
      type: 'RELATED',
    });
    expect(board.undoToast.publishing.get()).toBeNull();
    expect(board.undoToast.current.get()).toMatchObject({ kind: 'published' });
  });

  it('should stop showing the connection as publishing when publishing fails', async () => {
    // Arrange
    await boardWithTwoLinks();
    board.drawArrow([0, 0], [800, 0]);
    board.server.failing = true;

    // Act
    await board.connectionPicker.publish();

    // Assert
    expect(board.undoToast.publishing.get()).toBeNull();
    expect(board.undoToast.current.get()).toBeNull();
  });

  it('should draw the connection pulsing while it publishes, then flash its arrow once', async () => {
    // Arrange
    await boardWithTwoLinks();
    board.drawArrow([0, 0], [800, 0]);
    const respond = board.server.holdResponses();
    const phases = arrowPhases(board.editor);

    // Act
    const published = board.connectionPicker.publish();
    const [whilePublishing] = board.arrows();
    const phasesWhilePublishing = phases.get();
    respond();
    await published;

    // Assert
    expect(phasesWhilePublishing).toEqual({
      [whilePublishing.connectionId]: 'pending',
    });
    expect(board.arrows()).toMatchObject([{ connectionId: 'new-1' }]);
    expect(phases.get()).toEqual({ 'new-1': 'landed' });
    await vi.waitFor(() => expect(phases.get()).toEqual({}));
    expect(board.arrows()).toMatchObject([{ connectionId: 'new-1' }]);
  });

  it('should take the pulsing arrow off when publishing fails', async () => {
    // Arrange
    await boardWithTwoLinks();
    board.drawArrow([0, 0], [800, 0]);
    board.server.failing = true;

    // Act
    await board.connectionPicker.publish();

    // Assert
    expect(board.arrows()).toEqual([]);
    expect(arrowPhases(board.editor).get()).toEqual({});
  });

  it('should keep a new arrow where it was drawn among parallel ones once published', async () => {
    // Arrange
    const server = new FakeServer();
    // Sorts after the published id, new-1, but before the pending one's
    server.connections = [
      {
        id: 'o-existing',
        type: 'SUPPORTS',
        sourceUrl: A,
        targetUrl: B,
        curatorId: 'did:plc:tester',
      },
    ];
    board = await createTestBoard({ server });
    await board.dropUrl(A, { x: 0, y: 0 });
    await board.dropUrl(B, { x: 800, y: 0 });
    await vi.waitFor(() => expect(board.arrows()).toHaveLength(1));
    board.drawArrow([0, 0], [800, 0]);
    const bends = () =>
      board
        .arrows()
        .map((arrow) => [
          arrow.connectionId.startsWith('pending') ? 'new' : arrow.connectionId,
          board.editor.getShape<TLArrowShape>(arrow.id)!.props.bend,
        ]);
    const respond = server.holdResponses();

    // Act
    const published = board.connectionPicker.publish();
    const whilePublishing = bends();
    respond();
    await published;
    await settle();

    // Assert
    expect(whilePublishing).toHaveLength(2);
    expect(
      bends()
        .map(([id, bend]) => [id === 'new-1' ? 'new' : id, bend])
        .sort(),
    ).toEqual(whilePublishing.sort());
  });

  it('should say so and leave no arrow when publishing fails', async () => {
    // Arrange
    await boardWithTwoLinks();
    board.drawArrow([0, 0], [800, 0]);
    board.server.failing = true;

    // Act
    await board.connectionPicker.publish();

    // Assert
    expect(board.serverErrors).toEqual(["Couldn't publish the connection."]);
    expect(board.sketchArrows()).toEqual([]);
    expect(board.arrows()).toEqual([]);
    expect(board.undoToast.current.get()).toBeNull();
  });
  it('should keep the Undo when deleting the connection fails, so it can be tried again', async () => {
    // Arrange
    await boardWithTwoLinks();
    board.drawArrow([0, 0], [800, 0]);
    await board.connectionPicker.publish();
    const toast = board.undoToast.current.get();
    board.server.failing = true;

    // Act
    board.undoToast.undo();
    await settle();

    // Assert
    expect(board.serverErrors).toEqual(["Couldn't delete the connection."]);
    expect(board.undoToast.current.get()).toBe(toast);
  });

  it('should not save the drawn arrow when the board closes with the picker open', async () => {
    // Arrange
    await boardWithTwoLinks();
    board.drawArrow([0, 0], [800, 0]);
    const first = board;

    // Act
    await first.dispose();
    board = await createTestBoard({
      storage: first.storage,
      canvasId: first.canvasId,
    });

    // Assert
    expect(board.sketchArrows()).toEqual([]);
    expect(board.linkCards()).toHaveLength(2);
  });
});

describe('editing connections', () => {
  const settle = () => new Promise((resolve) => setTimeout(resolve, 20));
  const A = 'https://example.com/a';
  const B = 'https://example.com/b';
  const C = 'https://example.com/c';
  const VIEWER = 'did:plc:tester';
  const connection = (
    id: string,
    sourceUrl: string,
    targetUrl: string,
    overrides: Partial<LinkConnection> = {},
  ): LinkConnection => ({
    id,
    type: 'SUPPORTS',
    sourceUrl,
    targetUrl,
    curatorId: VIEWER,
    ...overrides,
  });
  const writes = () =>
    board.server.calls
      .filter(({ method }) =>
        ['createConnection', 'updateConnection', 'deleteConnection'].includes(
          method,
        ),
      )
      .map(({ method, args }) => [method, ...args]);
  const arrowOf = (connectionId: string) =>
    board.arrows().find((arrow) => arrow.connectionId === connectionId);
  const metaOf = (connectionId: string) =>
    board.editor.getShape(arrowOf(connectionId)!.id)!.meta;
  const urlOfCard = (id: TLShapeId | undefined) =>
    board.editor.getShape<LinkCardShape>(id!)!.props.url;

  // Mine from A to B, and someone else's from B to C, with the given one
  // selected
  async function boardWithConnections(selected: 'mine' | 'ghost' = 'mine') {
    const server = new FakeServer();
    server.connections = [
      connection('mine', A, B),
      connection('ghost', B, C, { curatorId: 'did:plc:someone-else' }),
    ];
    board = await createTestBoard({ server });
    await board.dropUrl(A, { x: 0, y: 0 });
    await board.dropUrl(B, { x: 600, y: 0 });
    await board.dropUrl(C, { x: 1200, y: 0 });
    await vi.waitFor(() => expect(board.arrows()).toHaveLength(2));
    board.editor.select(arrowOf(selected)!.id);
  }

  it('should change the type of my connection, and change it back from the toast', async () => {
    // Arrange
    await boardWithConnections();
    const editable = board.connectionEdits.selected.get()!;

    // Act
    await board.connectionEdits.changeType(editable, 'OPPOSES');
    await vi.waitFor(() =>
      expect(metaOf('mine')).toMatchObject({ connectionType: 'OPPOSES' }),
    );
    const toast = board.undoToast.current.get();
    board.undoToast.undo();

    // Assert
    expect(editable).toMatchObject({
      connectionId: 'mine',
      type: 'SUPPORTS',
      sourceUrl: A,
      targetUrl: B,
    });
    expect(toast).toMatchObject({ kind: 'retyped', type: 'OPPOSES' });
    await vi.waitFor(() =>
      expect(metaOf('mine')).toMatchObject({ connectionType: 'SUPPORTS' }),
    );
    expect(writes()).toEqual([
      ['updateConnection', 'mine', { type: 'OPPOSES' }],
      ['updateConnection', 'mine', { type: 'SUPPORTS' }],
    ]);
    expect(board.undoToast.current.get()).toBeNull();
  });

  it('should flip my connection, and flip it back from the toast', async () => {
    // Arrange
    await boardWithConnections();
    const editable = board.connectionEdits.selected.get()!;
    const ends = () => {
      const arrow = arrowOf('mine')!;
      return [urlOfCard(arrow.from), urlOfCard(arrow.to)];
    };

    // Act
    await board.connectionEdits.flip(editable);
    await vi.waitFor(() => expect(ends()).toEqual([B, A]));
    const toast = board.undoToast.current.get();
    board.undoToast.undo();

    // Assert
    expect(toast).toMatchObject({
      kind: 'flipped',
      sourceUrl: B,
      targetUrl: A,
    });
    await vi.waitFor(() => expect(ends()).toEqual([A, B]));
    expect(writes()).toEqual([
      ['updateConnection', 'mine', { swap: true }],
      ['updateConnection', 'mine', { swap: true }],
    ]);
  });

  it("should offer no edits on someone else's connection", async () => {
    // Arrange
    await boardWithConnections('ghost');

    // Act
    const editable = board.connectionEdits.selected.get();

    // Assert
    expect(editable).toBeNull();
  });

  it('should open the delete confirmation on the Delete key, and delete nothing until confirmed', async () => {
    // Arrange
    await boardWithConnections();

    // Act
    board.runAction('delete');
    await settle();

    // Assert
    expect(board.connectionEdits.deleting.get()).toMatchObject({
      connections: [{ connectionId: 'mine' }],
    });
    expect(arrowOf('mine')).toBeDefined();
    expect(writes()).toEqual([]);
  });

  it('should delete my connection on confirming, with nothing to undo', async () => {
    // Arrange
    await boardWithConnections();
    board.runAction('delete');

    // Act
    await board.connectionEdits.confirmDelete();
    const arrowGone = !arrowOf('mine');
    board.runAction('undo');
    await settle();

    // Assert
    expect(arrowGone).toBe(true);
    expect(arrowOf('mine')).toBeUndefined();
    expect(board.connectionEdits.deleting.get()).toBeNull();
    expect(board.undoToast.current.get()).toBeNull();
    // Undo skipped the delete and took back the last board edit, C's drop
    expect(board.linkCards().map((card) => card.props.url)).toEqual([A, B]);
    expect(writes()).toEqual([['deleteConnection', 'mine']]);
  });

  it('should keep my connection when the confirmation is cancelled', async () => {
    // Arrange
    await boardWithConnections();
    board.runAction('delete');

    // Act
    board.connectionEdits.cancelDelete();
    await settle();

    // Assert
    expect(board.connectionEdits.deleting.get()).toBeNull();
    expect(arrowOf('mine')).toBeDefined();
    expect(writes()).toEqual([]);
  });

  it("should delete nothing on the Delete key with someone else's connection selected", async () => {
    // Arrange
    await boardWithConnections('ghost');

    // Act
    board.runAction('delete');
    await settle();

    // Assert
    expect(board.connectionEdits.deleting.get()).toBeNull();
    expect(arrowOf('ghost')).toBeDefined();
    expect(writes()).toEqual([]);
  });

  it('should drop the Undo of a change once its connection is deleted', async () => {
    // Arrange
    await boardWithConnections();
    await board.connectionEdits.changeType(
      board.connectionEdits.selected.get()!,
      'OPPOSES',
    );
    board.editor.select(arrowOf('mine')!.id);
    board.runAction('delete');

    // Act
    await board.connectionEdits.confirmDelete();

    // Assert
    expect(board.undoToast.current.get()).toBeNull();
  });

  it('should keep the connection and its arrow when the arrow is cut', async () => {
    // Arrange
    await boardWithConnections();
    const before = arrowOf('mine');
    // jsdom has no clipboard, and tldraw writes to it on cut
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText: vi.fn().mockResolvedValue(undefined) },
      configurable: true,
    });
    onTestFinished(() => {
      delete (navigator as { clipboard?: unknown }).clipboard;
    });

    // Act
    board.runAction('cut');
    await settle();

    // Assert
    expect(arrowOf('mine')).toEqual(before);
    expect(writes()).toEqual([]);
  });

  it('should change the type back on Cmd+Z while the toast shows', async () => {
    // Arrange
    await boardWithConnections();
    await board.connectionEdits.changeType(
      board.connectionEdits.selected.get()!,
      'OPPOSES',
    );

    // Act
    board.runAction('undo');
    await settle();

    // Assert
    expect(writes()).toEqual([
      ['updateConnection', 'mine', { type: 'OPPOSES' }],
      ['updateConnection', 'mine', { type: 'SUPPORTS' }],
    ]);
    expect(board.linkCards()).toHaveLength(3);
  });

  it('should keep a deleted connection off the board while its links are still refetching', async () => {
    // Arrange
    await boardWithConnections();
    board.runAction('delete');
    const respond = board.server.holdResponses();

    // Act
    await board.connectionEdits.confirmDelete();
    await board.dropUrl('https://example.com/d', { x: 0, y: 600 });
    await settle();
    const whileRefetching = arrowOf('mine');
    respond();
    await settle();

    // Assert
    expect(whileRefetching).toBeUndefined();
    expect(arrowOf('mine')).toBeUndefined();
    expect(arrowOf('ghost')).toBeDefined();
  });

  it('should delete the cards selected with my connection only once confirmed', async () => {
    // Arrange
    await boardWithConnections();
    const cardA = board.linkCards().find((card) => card.props.url === A)!;
    board.editor.select(arrowOf('mine')!.id, cardA.id);

    // Act
    board.runAction('delete');
    const whileAsking = board.linkCards().map((card) => card.props.url);
    await board.connectionEdits.confirmDelete();

    // Assert
    expect(whileAsking).toEqual([A, B, C]);
    expect(board.linkCards().map((card) => card.props.url)).toEqual([B, C]);
    expect(writes()).toEqual([['deleteConnection', 'mine']]);
  });

  it('should keep the cards selected with my connection when the confirmation is cancelled', async () => {
    // Arrange
    await boardWithConnections();
    const cardA = board.linkCards().find((card) => card.props.url === A)!;
    board.editor.select(arrowOf('mine')!.id, cardA.id);
    board.runAction('delete');

    // Act
    board.connectionEdits.cancelDelete();

    // Assert
    expect(board.linkCards()).toHaveLength(3);
    expect(writes()).toEqual([]);
  });

  it('should not delete a connection from a read-only tab', async () => {
    // Arrange
    await boardWithConnections();
    board.runAction('delete');

    // Act
    board.editor.updateInstanceState({ isReadonly: true });
    await board.connectionEdits.confirmDelete();

    // Assert
    expect(writes()).toEqual([]);
  });

  it('should keep offering edits while the type menu is open, but not under another menu', async () => {
    // Arrange
    await boardWithConnections();

    // Act
    board.editor.menus.addOpenMenu(CONNECTION_TYPE_MENU);
    const withTypeMenu = board.connectionEdits.selected.get();
    board.editor.menus.addOpenMenu('context menu');
    const withContextMenu = board.connectionEdits.selected.get();
    board.editor.menus.clearOpenMenus();

    // Assert
    expect(withTypeMenu).toMatchObject({ connectionId: 'mine' });
    expect(withContextMenu).toBeNull();
  });

  it('should keep the arrow selected once it is flipped', async () => {
    // Arrange
    await boardWithConnections();

    // Act
    await board.connectionEdits.flip(board.connectionEdits.selected.get()!);
    await vi.waitFor(() =>
      expect(board.connectionEdits.selected.get()).toMatchObject({
        sourceUrl: B,
        targetUrl: A,
      }),
    );

    // Assert
    expect(board.editor.getSelectedShapeIds()).toEqual([arrowOf('mine')!.id]);
  });

  it('should send one write when flip is clicked twice before the first lands', async () => {
    // Arrange
    await boardWithConnections();
    const editable = board.connectionEdits.selected.get()!;

    // Act
    await Promise.all([
      board.connectionEdits.flip(editable),
      board.connectionEdits.flip(editable),
    ]);

    // Assert
    expect(writes()).toEqual([['updateConnection', 'mine', { swap: true }]]);
  });

  it('should not undo a change from a read-only tab', async () => {
    // Arrange
    await boardWithConnections();
    await board.connectionEdits.changeType(
      board.connectionEdits.selected.get()!,
      'OPPOSES',
    );

    // Act
    board.editor.updateInstanceState({ isReadonly: true });
    board.undoToast.undo();
    await settle();

    // Assert
    expect(writes()).toEqual([
      ['updateConnection', 'mine', { type: 'OPPOSES' }],
    ]);
  });

  it("should keep another connection's Undo when a connection with no type is given one", async () => {
    // Arrange
    await boardWithConnections();
    const mine = board.connectionEdits.selected.get()!;
    await board.connectionEdits.flip(mine);
    const toast = board.undoToast.current.get();

    // Act
    await board.connectionEdits.changeType(
      { ...mine, connectionId: 'untyped', type: null },
      'OPPOSES',
    );

    // Assert
    expect(board.undoToast.current.get()).toBe(toast);
  });

  it("should drop a change's Undo as soon as its connection's delete is confirmed", async () => {
    // Arrange
    await boardWithConnections();
    await board.connectionEdits.changeType(
      board.connectionEdits.selected.get()!,
      'OPPOSES',
    );
    board.editor.select(arrowOf('mine')!.id);
    board.runAction('delete');

    // Act
    const deleted = board.connectionEdits.confirmDelete();
    const whileDeleting = board.undoToast.current.get();
    await deleted;

    // Assert
    expect(whileDeleting).toBeNull();
  });

  it('should take a connection arrow inside a frame along with the frame', async () => {
    // Arrange
    await boardWithConnections();
    const frameId = createShapeId('frame');
    board.editor.createShape({
      id: frameId,
      type: 'frame',
      x: -400,
      y: -400,
      props: { w: 2000, h: 1000 },
    });
    const inFrame = [
      ...board.linkCards().map((card) => card.id),
      arrowOf('mine')!.id,
    ];
    board.editor.reparentShapes(inFrame, frameId);
    board.editor.select(frameId);

    // Act
    board.runAction('delete');
    await settle();

    // Assert
    const orphans = board.editor
      .getCurrentPageShapes()
      .filter((shape) => !board.editor.getShape(shape.parentId as TLShapeId));
    expect(
      orphans.filter(
        (shape) => shape.parentId !== board.editor.getCurrentPageId(),
      ),
    ).toEqual([]);
    expect(board.arrows()).toEqual([]);
    expect(writes()).toEqual([]);
  });
});

describe('connections to collection frames', () => {
  const settle = () => new Promise((resolve) => setTimeout(resolve, 20));
  const A = 'https://example.com/a';
  // The collection's Semble page, as the webapp's connect flow builds it
  const PAGE = getCollectionPageUrl(
    { handle: 'curator.bsky.social', rkey: '3kcollection' },
    APP_ORIGIN,
  );
  const ON_ANOTHER_HOST =
    'https://semble.so/profile/curator.bsky.social/collections/3kcollection';
  const OPENED = { seedCollectionId: 'collection-1' };
  const collection1Owner = {
    id: 'did:plc:curator',
    name: 'A Curator',
    handle: 'curator.bsky.social',
  };
  const writes = () =>
    board.server.calls.filter(({ method }) =>
      ['createConnection', 'deleteConnection'].includes(method),
    );
  const connection = (
    id: string,
    sourceUrl: string,
    targetUrl: string,
  ): LinkConnection => ({
    id,
    type: 'SUPPORTS',
    sourceUrl,
    targetUrl,
    curatorId: 'did:plc:tester',
  });
  const withCollection = () => {
    const server = new FakeServer();
    const collection = testCollection();
    server.collections.set(collection.collection.id, collection);
    return server;
  };
  const collectionFrame = () =>
    board.frames().find((frame) => frame.meta.collection)!;
  // A collection with one entry, so the frame has room beside its card, and A
  // to its left, at the default camera
  async function boardWithFrameAndLink() {
    const server = new FakeServer();
    const collection = testCollection({
      entries: [
        {
          cardId: 'card-1',
          url: 'https://example.com/entry',
          author: collection1Owner,
          note: null,
        },
      ],
    });
    server.collections.set(collection.collection.id, collection);
    board = await createTestBoard({ server, ...OPENED });
    board.editor.setCamera({ x: 0, y: 0, z: 1 });
    const frame = collectionFrame();
    await board.dropUrl(A, { x: frame.x - 600, y: frame.y + 200 });
    await settle();
  }
  // Inside the frame, below its header and right of its only card
  const emptyFrameSpace = (): [number, number] => {
    const frame = board.frames().find((shape) => shape.meta.collection)!;
    return [frame.x + frame.props.w - 200, frame.y + frame.props.h - 120];
  };
  const linkA = (): [number, number] => {
    const center = board.editor.getShapePageBounds(
      board.linkCards().find((card) => card.props.url === A)!,
    )!.center;
    return [center.x, center.y];
  };

  it('should show the popup for a selected collection frame, naming its page', async () => {
    // Arrange
    board = await createTestBoard({ server: withCollection(), ...OPENED });

    // Act
    board.editor.select(collectionFrame().id);

    // Assert
    expect(board.popupCard.get()).toEqual({
      id: collectionFrame().id,
      kind: 'collection',
      url: PAGE,
    });
  });

  it("should draw an arrow from a link to its collection's frame", async () => {
    // Arrange
    const server = withCollection();
    server.connections = [connection('c1', A, PAGE)];
    board = await createTestBoard({ server, ...OPENED });

    // Act
    await board.dropUrl(A, { x: -2000, y: 0 });

    // Assert
    const [card] = board.linkCards();
    await vi.waitFor(() =>
      expect(board.arrows()).toMatchObject([
        { connectionId: 'c1', from: card.id, to: collectionFrame().id },
      ]),
    );
  });

  it("should let me edit and delete my connection to a collection's frame", async () => {
    // Arrange
    const server = withCollection();
    server.connections = [connection('c1', A, PAGE)];
    board = await createTestBoard({ server, ...OPENED });
    await board.dropUrl(A, { x: -2000, y: 0 });
    await vi.waitFor(() => expect(board.arrows()).toHaveLength(1));

    // Act
    board.editor.select(board.arrows()[0].id);
    const editable = board.connectionEdits.selected.get();
    board.connectionEdits.requestDelete();

    // Assert
    expect(editable).toMatchObject({
      connectionId: 'c1',
      sourceUrl: A,
      targetUrl: PAGE,
    });
    expect(board.connectionEdits.deleting.get()?.connections).toMatchObject([
      { connectionId: 'c1' },
    ]);
  });

  it('should fan out the arrows of every connection between a link and a collection, either way round', async () => {
    // Arrange
    const server = withCollection();
    server.connections = [
      connection('c1', A, PAGE),
      { ...connection('c2', A, PAGE), type: 'OPPOSES' },
      connection('c3', PAGE, A),
    ];
    board = await createTestBoard({ server, ...OPENED });

    // Act
    await board.dropUrl(A, { x: -2000, y: 0 });

    // Assert
    await vi.waitFor(() => expect(board.arrows()).toHaveLength(3));
    const middles = board.arrows().map((arrow) => {
      const shape = board.editor.getShape<TLArrowShape>(arrow.id)!;
      const middle = arrowMiddle(board.editor, shape)!;
      const inPage = board.editor
        .getShapePageTransform(shape)
        .applyToPoint(middle);
      return `${Math.round(inPage.x)},${Math.round(inPage.y)}`;
    });
    expect(new Set(middles).size).toBe(3);
  });

  it("should draw a connection to a collection's page on another host, which the frame's own fetch can't list", async () => {
    // Arrange
    const server = withCollection();
    server.connections = [connection('c1', A, ON_ANOTHER_HOST)];
    board = await createTestBoard({ server, ...OPENED });

    // Act
    await board.dropUrl(A, { x: -2000, y: 0 });

    // Assert
    const [card] = board.linkCards();
    await vi.waitFor(() =>
      expect(board.arrows()).toMatchObject([
        { connectionId: 'c1', from: card.id, to: collectionFrame().id },
      ]),
    );
  });

  it("should open the picker on an arrow drawn to the frame, and publish a connection to the collection's page", async () => {
    // Arrange
    await boardWithFrameAndLink();

    // Act
    board.drawArrow(linkA(), emptyFrameSpace());
    const opened = board.connectionPicker.state.get();
    await board.connectionPicker.publish();

    // Assert
    expect(opened).toMatchObject({ sourceUrl: A, targetUrl: PAGE });
    expect(writes()).toEqual([
      {
        method: 'createConnection',
        args: [{ sourceUrl: A, targetUrl: PAGE, type: 'RELATED' }],
      },
    ]);
    await vi.waitFor(() =>
      expect(board.arrows()).toMatchObject([{ to: collectionFrame().id }]),
    );
    expect(board.sketchArrows()).toEqual([]);
  });

  it("should call a collection's page by its frame's name, on any host, and a link by its title", async () => {
    // Arrange
    await boardWithFrameAndLink();

    // Act
    const titles = [PAGE, ON_ANOTHER_HOST, A].map(board.titleOf);

    // Assert
    expect(titles).toEqual([
      'Climate reading · collection',
      'Climate reading · collection',
      `Title of ${A}`,
    ]);
  });

  it('should not bind an arrow to a frame the user drew', async () => {
    // Arrange
    board = await createTestBoard();
    await board.dropUrl(A, { x: 0, y: 0 });
    await settle();
    board.editor.setCurrentTool('frame');
    board.drag([600, -200], [1000, 200]);
    const [drawn] = board.frames();

    board.drawArrow([0, 0], [800, 0]);
    await settle();
    const [arrow] = board.sketchArrows();
    const before = board.editor.getShapePageBounds(arrow)!;

    // Act
    board.editor.nudgeShapes([drawn.id], { x: 0, y: 400 });

    // Assert
    expect(board.editor.getShapePageBounds(arrow)).toEqual(before);
    expect(board.connectionPicker.state.get()).toBeNull();
    expect(writes()).toEqual([]);
  });

  it("should fetch a frame's connections on every refresh", async () => {
    // Arrange
    board = await createTestBoard({ server: withCollection(), ...OPENED });
    await settle();
    board.server.calls = [];

    // Act
    board.timedRefresh();
    await settle();

    // Assert
    expect(
      board.server.calls.filter((call) => call.method === 'getLinks'),
    ).toEqual([{ method: 'getLinks', args: [[PAGE]] }]);
  });

  it('should remove the arrow of a connection to a collection deleted elsewhere on the next refresh', async () => {
    // Arrange
    const server = withCollection();
    server.connections = [connection('c1', A, PAGE)];
    board = await createTestBoard({ server, ...OPENED });
    await board.dropUrl(A, { x: -2000, y: 0 });
    await vi.waitFor(() => expect(board.arrows()).toHaveLength(1));

    // Act
    server.connections = [];
    board.timedRefresh();

    // Assert
    await vi.waitFor(() => expect(board.arrows()).toEqual([]));
  });

  it('should not fetch a frame out of view on the timed refresh', async () => {
    // Arrange
    board = await createTestBoard({ server: withCollection(), ...OPENED });
    await settle();
    board.editor.setCamera({ x: 100_000, y: 100_000, z: 1 });
    board.server.calls = [];

    // Act
    board.timedRefresh();
    await settle();

    // Assert
    expect(board.server.calls).toEqual([]);
  });

  it('should bind an arrow drawn to a card inside the frame to the card, not the frame', async () => {
    // Arrange
    await boardWithFrameAndLink();
    const entry = board
      .linkCards()
      .find((card) => card.props.url === 'https://example.com/entry')!;
    const center = board.editor.getShapePageBounds(entry)!.center;

    // Act
    board.drawArrow(linkA(), [center.x, center.y]);

    // Assert
    expect(board.connectionPicker.state.get()).toMatchObject({
      sourceUrl: A,
      targetUrl: 'https://example.com/entry',
    });
  });

  it('should draw a connection to a collection page built from an app URL with a trailing slash', async () => {
    // Arrange
    const server = withCollection();
    const doubleSlashed = PAGE.replace('/profile', '//profile');
    server.connections = [connection('c1', A, doubleSlashed)];
    board = await createTestBoard({ server, ...OPENED });

    // Act
    await board.dropUrl(A, { x: -2000, y: 0 });

    // Assert
    await vi.waitFor(() =>
      expect(board.arrows()).toMatchObject([
        { connectionId: 'c1', to: collectionFrame().id },
      ]),
    );
  });

  it("should refresh a frame's connections when the tab is shown again", async () => {
    // Arrange
    board = await createTestBoard({ server: withCollection(), ...OPENED });
    await settle();
    board.queryClient.setQueryData(
      canvasKeys.link(PAGE),
      board.queryClient.getQueryData(canvasKeys.link(PAGE)),
      { updatedAt: Date.now() - 60_001 },
    );
    board.server.calls = [];

    // Act
    board.hideTab();
    board.showTab();

    // Assert
    try {
      await vi.waitFor(() =>
        expect(board.server.calls).toEqual([
          { method: 'getLinks', args: [[PAGE]] },
        ]),
      );
    } finally {
      // Closed first: showing the tab again would refresh it
      await board.dispose();
      focusManager.setFocused(undefined);
    }
  });

  it('should fetch the connections of a frame the writer adds in a read-only tab', async () => {
    // Arrange
    const server = withCollection();
    server.connections = [connection('c1', A, PAGE)];
    board = await createTestBoard({ server });
    await board.dropUrl(A, { x: -2000, y: 0 });
    otherTab = await board.openInAnotherTab();
    const pageFetches = () =>
      server.calls.filter(
        ({ method, args }) =>
          method === 'getLinks' && (args[0] as string[]).includes(PAGE),
      );

    // Act
    await board.collectionFrames.open({ id: 'collection-1' });

    // Assert
    await vi.waitFor(() => {
      const frame = otherTab!.frames().find((shape) => shape.meta.collection);
      expect(otherTab!.arrows()).toMatchObject([
        { connectionId: 'c1', to: frame?.id },
      ]);
    });
    // Once by each tab
    await vi.waitFor(() => expect(pageFetches()).toHaveLength(2));
  });

  it('should draw a connection to a collection to both its frame and a card of its page on another host', async () => {
    // Arrange
    const server = withCollection();
    server.connections = [connection('c1', A, PAGE)];
    board = await createTestBoard({ server, ...OPENED });
    // A card of the page, as boards placed them before a dropped collection
    // page placed its frame
    board.editor.createShape({
      type: LINK_CARD_TYPE,
      x: -2000,
      y: 1000,
      props: { url: ON_ANOTHER_HOST, h: 100, cardId: null },
    });

    // Act
    await board.dropUrl(A, { x: -2000, y: 0 });

    // Assert
    const page = board
      .linkCards()
      .find((card) => card.props.url === ON_ANOTHER_HOST)!;
    await vi.waitFor(() =>
      expect(
        board
          .arrows()
          .map((arrow) => arrow.to)
          .sort(),
      ).toEqual([collectionFrame().id, page.id].sort()),
    );
  });
});
