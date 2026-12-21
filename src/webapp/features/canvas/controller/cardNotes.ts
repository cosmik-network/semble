import type { Editor, TLShapeId } from 'tldraw';
import { LINK_CARD_TYPE } from '../model/linkCards';
import type { LinkInfo } from '../server/canvasServer';
import {
  boardHidesNotes,
  cardNotes,
  selectedCardsHideNote,
  selectedCardsWithNotes,
  setBoardHidesNotes,
  viewHidesNotes,
  type CardNotesSource,
} from '../shapes/linkCard/cardNotes';
import {
  linkCardsOn,
  type LinkCardShape,
} from '../shapes/linkCard/LinkCardShapeUtil';
import type { SavedNoteSettings } from '../storage/canvasStorage';

// Hides and shows the notes on link cards. None of it enters undo.
export function attachCardNotes(editor: Editor, source: CardNotesSource) {
  const {
    hiddenHere,
    shownHere,
    links,
    source: currentSource,
  } = cardNotes(editor);
  currentSource.set(source);

  let settingNote = false;
  function setNote(
    cards: LinkCardShape[],
    note: LinkCardShape['props']['note'],
  ) {
    settingNote = true;
    try {
      editor.run(
        () =>
          editor.updateShapes(
            cards.map(({ id, type }) => ({ id, type, props: { note } })),
          ),
        { history: 'ignore', ignoreShapeLock: true },
      );
    } finally {
      settingNote = false;
    }
  }

  // Undo and redo bring back whole cards, with the setting they had then
  const keepNotes = editor.sideEffects.registerBeforeChangeHandler(
    'shape',
    (before, after, source) => {
      if (
        settingNote ||
        source !== 'user' ||
        !editor.isShapeOfType<LinkCardShape>(before, LINK_CARD_TYPE) ||
        !editor.isShapeOfType<LinkCardShape>(after, LINK_CARD_TYPE) ||
        before.props.note === after.props.note
      ) {
        return after;
      }
      return { ...after, props: { ...after.props, note: before.props.note } };
    },
  );

  const view = {
    areHidden: () => viewHidesNotes(editor),
    areHiddenForEveryone: () => boardHidesNotes(editor),
    toggleHidden() {
      const hide = !viewHidesNotes(editor);
      shownHere.set(new Set());
      // Shown on a board that shows them, the view follows the board again
      hiddenHere.set(hide || boardHidesNotes(editor) ? hide : null);
    },
    // Takes this view along, so whoever sets it sees what they set
    toggleHiddenForEveryone() {
      if (editor.getIsReadonly()) return;
      const hide = !boardHidesNotes(editor);
      if (hide) {
        // Hides every note, so cards shown before don't stay out
        setNote(
          linkCardsOn(editor).filter((card) => card.props.note === 'show'),
          'auto',
        );
      }
      setBoardHidesNotes(editor, hide);
      shownHere.set(new Set());
      hiddenHere.set(null);
    },
    // Hides the selected cards' notes, or shows them if all are hidden
    toggleSelected() {
      const hidden = selectedCardsHideNote(editor);
      if (hidden === null || editor.getIsReadonly()) return;
      const cards = selectedCardsWithNotes(editor);
      if (hiddenHere.get()) {
        // Only in this view, as hiding the rest is
        const shown = new Set(shownHere.get());
        for (const { id } of cards) {
          if (hidden) shown.add(id);
          else shown.delete(id);
        }
        shownHere.set(shown);
        return;
      }
      // Back in step with the view, a card follows it again
      if (hidden) setNote(cards, viewHidesNotes(editor) ? 'show' : 'auto');
      else if (!viewHidesNotes(editor)) setNote(cards, 'hide');
      else {
        setNote(
          cards.filter((card) => card.props.note === 'show'),
          'auto',
        );
      }
    },
  };

  return {
    view,
    detach: keepNotes,
    linkFetched: (url: string, link: LinkInfo) => void links.set(url, link),
    saveSettings: (): SavedNoteSettings => ({
      hiddenHere: hiddenHere.get(),
      shownHere: Array.from(shownHere.get()),
    }),
    restoreSettings(saved: SavedNoteSettings | undefined) {
      hiddenHere.set(saved?.hiddenHere ?? null);
      shownHere.set(new Set(saved?.shownHere as TLShapeId[] | undefined));
    },
  };
}

export type NoteView = ReturnType<typeof attachCardNotes>['view'];
