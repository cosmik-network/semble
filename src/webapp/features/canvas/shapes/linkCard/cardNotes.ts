import {
  AtomMap,
  Box,
  atom,
  type Atom,
  type Editor,
  type TLShape,
  type TLShapeId,
} from 'tldraw';
import {
  LINK_CARD_TYPE,
  LINK_CARD_WIDTH,
  entryCardOf,
  linkCardHeight,
  linkCardParts,
  shownNote,
  type CountLines,
} from '../../model/linkCards';
import type { LinkInfo } from '../../server/canvasServer';
import type { LinkCardShape } from './LinkCardShapeUtil';

const HIDE_NOTES_META_KEY = 'hideNotes';

// What a card without its note is sized from
export interface CardNotesSource {
  linkOf(url: string): LinkInfo | undefined;
  countLines: CountLines;
}

interface CardNotes {
  // This viewer's choice, or null to follow the board's. Part of the session.
  hiddenHere: Atom<boolean | null>;
  // The cards shown again since this viewer hid every note
  shownHere: Atom<ReadonlySet<TLShapeId>>;
  // Thumbnails being drawn, which leave the viewer's choice out. Captures can
  // overlap.
  thumbnailsDrawing: Atom<number>;
  source: Atom<CardNotesSource | null>;
  // The links fetched, so cards resize as theirs change
  links: AtomMap<string, LinkInfo>;
}

const notesOf = new WeakMap<Editor, CardNotes>();

export function cardNotes(editor: Editor): CardNotes {
  let notes = notesOf.get(editor);
  if (!notes) {
    notes = {
      hiddenHere: atom<boolean | null>('notes hidden here', null),
      shownHere: atom<ReadonlySet<TLShapeId>>('notes shown here', new Set()),
      thumbnailsDrawing: atom('thumbnails drawing', 0),
      source: atom<CardNotesSource | null>('card notes source', null),
      links: new AtomMap<string, LinkInfo>('card links'),
    };
    notesOf.set(editor, notes);
  }
  return notes;
}

// On the page rather than the document's settings, which undoing a placed
// ring puts back as they were
export const boardHidesNotes = (editor: Editor) =>
  editor.getCurrentPage().meta[HIDE_NOTES_META_KEY] === true;

export function setBoardHidesNotes(editor: Editor, hide: boolean) {
  const { id, meta } = editor.getCurrentPage();
  editor.run(
    () =>
      editor.updatePage({
        id,
        meta: { ...meta, [HIDE_NOTES_META_KEY]: hide },
      }),
    { history: 'ignore' },
  );
}

export const viewHidesNotes = (editor: Editor) =>
  cardNotes(editor).hiddenHere.get() ?? boardHidesNotes(editor);

// As this viewer sees the board, or as it's saved for everyone
export type NotesAs = 'viewed' | 'saved';

export function hidesNote(
  editor: Editor,
  card: LinkCardShape,
  as: NotesAs = 'viewed',
) {
  const { hiddenHere, shownHere } = cardNotes(editor);
  const here = as === 'viewed' ? hiddenHere.get() : null;
  // Hiding every note here overrides what's saved on the card
  if (here) return !shownHere.get().has(card.id);
  if (card.props.note !== 'auto') return card.props.note === 'hide';
  return here ?? boardHidesNotes(editor);
}

function linkOf(editor: Editor, card: LinkCardShape) {
  const { links, source } = cardNotes(editor);
  // Read so a fetch is noticed. The source can be newer: links fetched while
  // off the board aren't kept here.
  const fetched = links.get(card.props.url);
  return source.get()?.linkOf(card.props.url) ?? fetched;
}

const hasNote = (editor: Editor, card: LinkCardShape) =>
  !!shownNote(linkOf(editor, card), entryCardOf(card.meta));

// The saved height always has room for the note, so hiding notes in one view
// never changes the board for others
export function shownCardHeight(
  editor: Editor,
  card: LinkCardShape,
  as: NotesAs = 'viewed',
) {
  // Not only with a note to hide: a shared board's viewer isn't sent the
  // owner's, which the saved height still has room for
  if (!hidesNote(editor, card, as)) return card.props.h;
  const link = linkOf(editor, card);
  const source = cardNotes(editor).source.get();
  if (!link || !source) return card.props.h;
  const parts = linkCardParts(link, source.countLines, entryCardOf(card.meta));
  return linkCardHeight({ ...parts, noteLines: 0 });
}

// A shape's visible bounds on the page with notes as saved for everyone
export function savedPageBounds(editor: Editor, shape: TLShape) {
  if (editor.isShapeHidden(shape)) return undefined;
  // Sized by what's in it, which is measured on its own
  if (shape.type === 'group') return undefined;
  // A frame clips the cards in it, so its own bounds stand for theirs
  const inFrame = editor.findShapeAncestor(
    shape,
    (ancestor) => ancestor.type === 'frame',
  );
  if (shape.type !== LINK_CARD_TYPE || inFrame) {
    return editor.getShapeMaskedPageBounds(shape);
  }
  const height = shownCardHeight(editor, shape as LinkCardShape, 'saved');
  return Box.FromPoints(
    editor
      .getShapePageTransform(shape)
      .applyToPoints(new Box(0, 0, LINK_CARD_WIDTH, height).corners),
  );
}

export const selectedCardsWithNotes = (editor: Editor) =>
  editor
    .getSelectedShapes()
    .filter(
      (shape): shape is LinkCardShape =>
        shape.type === LINK_CARD_TYPE &&
        hasNote(editor, shape as LinkCardShape),
    );

// Null when no selected card has a note; otherwise whether every one that does
// hides it
export function selectedCardsHideNote(editor: Editor): boolean | null {
  const cards = selectedCardsWithNotes(editor);
  if (cards.length === 0) return null;
  return cards.every((card) => hidesNote(editor, card));
}
