import {
  HTMLContainer,
  Rectangle2d,
  ShapeUtil,
  T,
  createShapePropsMigrationIds,
  createShapePropsMigrationSequence,
  type Editor,
  type RecordProps,
  type TLBaseShape,
} from 'tldraw';
import {
  LINK_CARD_TYPE,
  LINK_CARD_WIDTH,
  linkCardHeight,
  linkCardParts,
} from '../../model/linkCards';
import LinkCardFace from '../../components/linkCardFace/LinkCardFace';
import { shownCardHeight } from './cardNotes';

const versions = createShapePropsMigrationIds(LINK_CARD_TYPE, {
  AddHideNote: 1,
  AddNoteDisplay: 2,
});

export type LinkCardShape = TLBaseShape<
  typeof LINK_CARD_TYPE,
  {
    url: string;
    // Follows from the card's content, note included, set by the controller
    h: number;
    hideArrows: boolean;
    // Follows the board's setting unless the card has its own
    note: 'auto' | 'show' | 'hide';
    // The card shown: whoever added a collection entry, or null for the
    // viewer's own
    cardId: string | null;
  }
>;

export function linkCardsOn(editor: Editor) {
  return editor
    .getCurrentPageShapes()
    .filter((shape): shape is LinkCardShape => shape.type === LINK_CARD_TYPE);
}

export class LinkCardShapeUtil extends ShapeUtil<LinkCardShape> {
  static override type = LINK_CARD_TYPE;
  static override props: RecordProps<LinkCardShape> = {
    url: T.string,
    h: T.positiveNumber,
    hideArrows: T.boolean,
    note: T.literalEnum('auto', 'show', 'hide'),
    cardId: T.string.nullable(),
  };
  static override migrations = createShapePropsMigrationSequence({
    sequence: [
      {
        id: versions.AddHideNote,
        up: (props) => {
          props.hideNote = false;
        },
        down: (props) => {
          delete props.hideNote;
        },
      },
      {
        id: versions.AddNoteDisplay,
        up: (props) => {
          props.note = props.hideNote ? 'hide' : 'auto';
          delete props.hideNote;
        },
        down: (props) => {
          props.hideNote = props.note === 'hide';
          delete props.note;
        },
      },
    ],
  });

  getDefaultProps(): LinkCardShape['props'] {
    return {
      url: '',
      h: linkCardHeight(linkCardParts(undefined, () => 0)),
      hideArrows: false,
      note: 'auto',
      cardId: null,
    };
  }

  getGeometry(shape: LinkCardShape) {
    return new Rectangle2d({
      width: LINK_CARD_WIDTH,
      height: shownCardHeight(this.editor, shape),
      isFilled: true,
    });
  }

  override canResize() {
    return false;
  }

  override hideResizeHandles() {
    return true;
  }

  component(shape: LinkCardShape) {
    return (
      <HTMLContainer>
        <LinkCardFace card={shape} />
      </HTMLContainer>
    );
  }

  indicator(shape: LinkCardShape) {
    return (
      <rect
        width={LINK_CARD_WIDTH}
        height={shownCardHeight(this.editor, shape)}
        rx={16}
        ry={16}
      />
    );
  }
}
