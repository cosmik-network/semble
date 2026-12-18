import type { Editor, JsonObject, TLShapeId } from 'tldraw';
import { getDomain } from '@/lib/utils/link';
import { excerpt } from '@/lib/utils/text';
import { annotationQuote } from '@/features/cards/lib/annotation';
import { LINK_CARD_TYPE, LINK_CARD_WIDTH, linkKey } from '../model/linkCards';
import {
  connectedUrls,
  nextRing,
  ringAround,
  type Ring,
} from '../model/linkSeed';
import type { LinkInfo } from '../server/canvasServer';
import type { LinkCardShape } from '../shapes/linkCard/LinkCardShapeUtil';
import type { FetchOutcome, LinkPlacement } from './linkCards';

// What starting a board from a link is waiting on: the link and its
// connections, then the links of its ring. From a collection: the collection,
// then its entries' links.
export type SeedProgress =
  | { step: 'link'; url: string }
  | { step: 'ring'; count: number }
  | { step: 'collection' }
  | { step: 'entries'; count: number };

export interface LinkSeedDeps {
  editor: Editor;
  fetchLinks(urls: string[]): Promise<FetchOutcome>;
  linkOf(url: string): LinkInfo | undefined;
  // The pages of the passages annotated on a link
  annotationsOf(url: string): Promise<string[]>;
  cardHeight(url: string): number;
  placeLinks(places: LinkPlacement[]): TLShapeId[];
  // Every URL the board shows, as a link card or a collection frame
  urlsOnBoard(): string[];
  // Leaves a name the user has given the board
  rename(name: string): Promise<void>;
  onFailed(): void;
  onServerError(message: string): void;
  // Null once the board has started, or couldn't
  onProgress(progress: SeedProgress | null): void;
  // False once the board is closed or another tab writes it
  canPlace(): boolean;
}

// The rings of connected links placed round one card
export interface CardRings {
  url: string;
  outermost: Ring;
}

// Kept in the document's meta, by card, rather than in the cards' own meta,
// which their copies share. Undo takes them back with the cards they placed.
const RINGS_META_KEY = 'connectedRings';
// Boards started from a link before any card could place rings kept the
// middle card's alone
const SEED_META_KEY = 'linkSeed';

type RingsByCard = Record<string, CardRings>;

// Space left between a board's content and a link added beside it
const ADDED_LINK_MARGIN = 160;

interface PlannedRing {
  urls: string[];
  ring: Ring;
}

// Places the links a card's link is connected to in rings round it, a ring at
// a time, and starts a new board from a link's Semble page the same way. Links
// are fetched before they're placed, so each ring is spaced for its cards'
// real heights.
export function attachLinkSeed(deps: LinkSeedDeps) {
  const { editor } = deps;

  function ringsByCard(): RingsByCard {
    const meta = editor.getDocumentSettings().meta;
    const rings = { ...(meta[RINGS_META_KEY] as RingsByCard | undefined) };
    const seed = meta[SEED_META_KEY] as
      | (CardRings & { cardId: string })
      | undefined;
    if (seed && !rings[seed.cardId]) {
      rings[seed.cardId] = { url: seed.url, outermost: seed.outermost };
    }
    return rings;
  }

  const linkCard = (cardId: TLShapeId) => {
    const shape = editor.getShape(cardId);
    return shape && editor.isShapeOfType<LinkCardShape>(shape, LINK_CARD_TYPE)
      ? shape
      : null;
  };

  // Rings of cards since deleted are dropped. Not through
  // updateDocumentSettings, which keeps it out of undo.
  function setRings(cardId: TLShapeId, rings: CardRings) {
    const kept = Object.fromEntries(
      Object.entries(ringsByCard()).filter(([id]) =>
        editor.getShape(id as TLShapeId),
      ),
    );
    const settings = editor.getDocumentSettings();
    const meta = { ...settings.meta };
    delete meta[SEED_META_KEY];
    meta[RINGS_META_KEY] = {
      ...kept,
      [cardId]: rings,
    } as unknown as JsonObject;
    editor.store.put([{ ...settings, meta }]);
  }

  // Null for a card that has placed none
  function ringsOf(cardId: TLShapeId): CardRings | null {
    const card = linkCard(cardId);
    const rings = card && ringsByCard()[cardId];
    return rings && rings.url === card.props.url ? rings : null;
  }

  function notOnBoard(urls: string[]): string[] {
    const onBoard = new Set(deps.urlsOnBoard());
    return urls.filter((other) => !onBoard.has(other));
  }

  // Connected links not on the board, including ones a ring placed and that
  // were deleted since
  const waiting = (url: string) =>
    notOnBoard(connectedUrls(url, deps.linkOf(url)?.connections ?? []));

  function unplaced(cardId: TLShapeId): string[] {
    const card = linkCard(cardId);
    return card ? waiting(card.props.url) : [];
  }

  function connectedCount(cardId: TLShapeId): number {
    const card = linkCard(cardId);
    if (!card) return 0;
    const { url } = card.props;
    return connectedUrls(url, deps.linkOf(url)?.connections ?? []).length;
  }

  // One placement at a time round a card, so each plans its ring outside the
  // last one's
  const placing = new Map<TLShapeId, Promise<void>>();
  function oneAtATime(cardId: TLShapeId, place: () => Promise<void>) {
    const next = (placing.get(cardId) ?? Promise.resolve())
      .catch(() => {})
      .then(place);
    placing.set(cardId, next);
    next
      .finally(() => {
        if (placing.get(cardId) === next) placing.delete(cardId);
      })
      .catch(() => {});
    return next;
  }

  const tallestOf = (urls: string[]) =>
    Math.max(0, ...urls.map(deps.cardHeight));

  // The next ring out round url of the links pending gives, fetched. A first
  // ring is kept clear of the card in the middle too.
  async function planRing(
    url: string,
    pending: () => string[],
    rings: () => CardRings | null,
    onFetching?: (count: number) => void,
  ): Promise<PlannedRing | null> {
    const before = rings();
    const waitingBefore = pending();
    const guess = nextRing(before?.outermost ?? null, waitingBefore.length, 0);
    const candidates = waitingBefore.slice(0, guess.size);
    if (candidates.length === 0) return null;
    onFetching?.(candidates.length);
    await deps.fetchLinks(candidates);
    // Skips any put on the board while they were fetched
    const after = rings();
    const fetched = pending().filter((other) => candidates.includes(other));
    const inner = after?.outermost ?? null;
    const ring = nextRing(
      inner,
      fetched.length,
      tallestOf(inner ? fetched : [url, ...fetched]),
    );
    const urls = fetched.slice(0, ring.size);
    if (urls.length === 0) return null;
    return { urls, ring };
  }

  async function seed(seedUrl: string) {
    try {
      await placeSeed(seedUrl);
    } finally {
      deps.onProgress(null);
    }
  }

  async function placeSeed(seedUrl: string) {
    const url = linkKey(seedUrl);
    if (!url) return;
    deps.onProgress({ step: 'link', url });
    await deps.fetchLinks([url]);
    const link = deps.linkOf(url);
    // Placing it alone would save the board, and it would never get its ring.
    // Left empty, the board isn't saved and reloading tries again.
    if (!link?.connections) {
      deps.onFailed();
      return;
    }
    const planned = await planRing(
      url,
      () => waiting(url),
      () => null,
      (count) => deps.onProgress({ step: 'ring', count }),
    );
    if (!deps.canPlace()) return;
    const middle = editor.getViewportPageBounds().center;
    // The board's starting point, which undo doesn't take back
    let cardId: TLShapeId | null = null;
    editor.run(
      () => {
        const at = planned ? ringAround(middle, planned.ring) : [];
        [cardId] = deps.placeLinks([
          { url, at: middle },
          ...(planned?.urls ?? []).map((other, i) => ({
            url: other,
            at: at[i],
          })),
        ]);
        if (planned) {
          setRings(cardId, {
            url,
            outermost: planned.ring,
          });
        }
      },
      { history: 'ignore' },
    );
    const bounds = editor.getCurrentPageBounds();
    if (bounds) editor.zoomToBounds(bounds, { targetZoom: 1, immediate: true });
    // Its popup offers the rest
    if (cardId && unplaced(cardId).length > 0) editor.select(cardId);
    // The links are placed, so failing this isn't a failed seed
    const quote = link.annotation && annotationQuote(link.annotation).trim();
    const name = quote
      ? excerpt(quote)
      : link.metadata.title?.trim() ||
        getDomain(link.annotation ? link.metadata.url : url);
    await deps.rename(name).catch(console.warn);
  }

  // Adds a link's Semble page to a board that already has content: beside it,
  // as one step of undo. A link already on the board is shown instead.
  async function add(seedUrl: string) {
    const url = linkKey(seedUrl);
    if (!url || !deps.canPlace()) return;
    const onBoard = editor
      .getCurrentPageShapes()
      .find(
        (shape): shape is LinkCardShape =>
          editor.isShapeOfType<LinkCardShape>(shape, LINK_CARD_TYPE) &&
          shape.props.url === url,
      );
    if (onBoard) {
      show(onBoard.id);
      return;
    }
    deps.onProgress({ step: 'link', url });
    try {
      await deps.fetchLinks([url]);
      // fetchLinks reports failures rather than throwing
      if (!deps.linkOf(url)) throw new Error(`Couldn't load ${url}`);
      if (!deps.canPlace()) return;
      const content = editor.getCurrentPageBounds();
      const h = deps.cardHeight(url);
      const at = content
        ? {
            x: content.maxX + ADDED_LINK_MARGIN + LINK_CARD_WIDTH / 2,
            y: content.minY + h / 2,
          }
        : editor.getViewportPageBounds().center;
      editor.markHistoryStoppingPoint('place link');
      let cardId: TLShapeId | undefined;
      editor.run(() => {
        [cardId] = deps.placeLinks([{ url, at }]);
      });
      if (!cardId) return;
      show(cardId);
      // Its popup offers the connected links
      editor.select(cardId);
    } finally {
      deps.onProgress(null);
    }
  }

  const show = (id: TLShapeId) => {
    const bounds = editor.getShapePageBounds(id);
    if (bounds) editor.zoomToBounds(bounds, { targetZoom: 1, immediate: true });
  };

  // The next ring out from the card's outermost, however much room the rings
  // inside it have, round the card where it is now. One step of undo.
  async function placeRing(
    cardId: TLShapeId,
    pending: (url: string) => string[],
    step: string,
  ) {
    const card = linkCard(cardId);
    if (!card || !deps.canPlace()) return;
    const { url } = card.props;
    const planned = await planRing(
      url,
      () => pending(url),
      () => ringsOf(cardId),
    );
    if (!planned || !deps.canPlace() || !linkCard(cardId)) return;
    // Round the card with its note, which may be hidden for now
    const middle = editor
      .getShapePageTransform(cardId)
      .applyToPoint({ x: LINK_CARD_WIDTH / 2, y: card.props.h / 2 });
    const at = ringAround(middle, planned.ring);
    editor.markHistoryStoppingPoint(step);
    editor.run(() => {
      deps.placeLinks(
        planned.urls.map((other, i) => ({ url: other, at: at[i] })),
      );
      setRings(cardId, {
        url,
        outermost: planned.ring,
      });
    });
  }

  const placeMore = (cardId: TLShapeId) =>
    oneAtATime(cardId, () =>
      placeRing(cardId, waiting, 'place connected links'),
    );

  // Shares the card's rings with its connected links
  const placeAnnotations = (cardId: TLShapeId) =>
    oneAtATime(cardId, async () => {
      const card = linkCard(cardId);
      if (!card) return;
      let annotations: string[];
      try {
        annotations = await deps.annotationsOf(card.props.url);
      } catch (error) {
        console.warn(error);
        deps.onServerError("Couldn't load this link's annotations.");
        return;
      }
      await placeRing(
        cardId,
        () => notOnBoard(annotations),
        'place annotations',
      );
    });

  return {
    ringsOf,
    unplaced,
    connectedCount,
    notOnBoard,
    seed,
    add,
    placeMore,
    placeAnnotations,
  };
}

export type LinkSeed = ReturnType<typeof attachLinkSeed>;
