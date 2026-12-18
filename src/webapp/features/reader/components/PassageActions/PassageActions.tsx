'use client';

import {
  useEffect,
  useEffectEvent,
  useRef,
  useState,
  type RefObject,
} from 'react';
import { useRouter } from 'next/navigation';
import { Divider, Popover } from '@mantine/core';
import { useWindowEvent } from '@mantine/hooks';
import type { AnnotationView } from '@semble/types';
import {
  CardSaveSource,
  ConnectionCreateSource,
} from '@/features/analytics/types';
import SaveAnnotationModal from '@/features/cards/components/saveAnnotationModal/SaveAnnotationModal';
import { annotationQuote } from '@/features/cards/lib/annotation';
import { useAnnotationStatus } from '@/features/cards/lib/queries/useUrlStatus';
import AddConnectionModal from '@/features/connections/components/addConnectionModal/AddConnectionModal';
import { useAuth } from '@/hooks/useAuth';
import { getLoginPathWithRedirect } from '@/lib/auth/redirect';
import {
  annotatorsOf,
  type AnchoredPassage,
  type AnnotationVisibility,
} from '../../lib/annotationGroups';
import { blueskyShareHref } from '../../lib/blueskyShareHref';
import type {
  OpenPassageActions,
  PassageHover,
} from '../../lib/usePassageHover';
import AnnotationNoteForm from '../AnnotationNoteForm/AnnotationNoteForm';
import {
  passageRectsOf,
  type LineRect,
  type Stroke,
} from '../ReaderAnnotationLayer/ReaderAnnotationLayer';
import { useHoldReaderEscape } from '../ReaderShell/ReaderShell';
import articleStyles from '../ReaderArticle/ReaderArticle.module.css';
import PassageActionBar, { PassageSwitcher } from './PassageActionBar';

// Above the reader drawer, like the panel's
const MODAL_Z_INDEX = 300;

// The note form's height and its gap from the passage
const NOTE_ROOM = 280;

function findPassage(strokes: Stroke[], cid: string | undefined) {
  for (const stroke of strokes) {
    const passage = stroke.group.passages.find((p) => p.view.cid === cid);
    if (passage) return { stroke, passage };
  }
}

function anchorRect(
  strokes: Stroke[],
  anchor: OpenPassageActions['anchor'],
): LineRect | null {
  const stroke = findPassage(strokes, anchor.cid)?.stroke;
  const rects = stroke ? passageRectsOf(stroke, anchor.cid) : [];
  const line = rects[Math.min(anchor.line, rects.length - 1)];
  if (!line) return null;
  const left = Math.max(
    line.left,
    Math.min(anchor.left, line.left + line.width),
  );
  return { top: line.top, left, width: 1, height: line.height };
}

/** Spans the whole passage, so a note opened under it leaves it readable */
function passageRect(
  strokes: Stroke[],
  cid: string,
  left: number,
): LineRect | null {
  const stroke = findPassage(strokes, cid)?.stroke;
  const rects = stroke ? passageRectsOf(stroke, cid) : [];
  const last = rects.at(-1);
  if (!last) return null;
  const top = rects[0].top;
  return { top, left, width: 1, height: last.top + last.height - top };
}

/** What a note is being written on, kept so filtering the passage out or
 * losing it doesn't lose the draft */
interface NoteTarget {
  passage: AnchoredPassage;
  rect: LineRect;
  isWholePassage: boolean;
}

interface ModalState {
  view: AnnotationView;
  /** The viewer's own annotation the actions were on */
  card?: { id: string; note?: string };
  kind: 'save' | 'connect';
  opened: boolean;
}

interface Props {
  hover: PassageHover;
  strokes: Stroke[];
  visibility: AnnotationVisibility;
  viewportRef: RefObject<HTMLDivElement | null>;
}

/** The actions over a hovered passage, and the modals they open */
export default function PassageActions(props: Props) {
  const { isAuthenticated, user } = useAuth();
  const router = useRouter();
  const open = props.hover.open;
  const anchorRef = useRef<HTMLSpanElement>(null);
  const [noteTarget, setNoteTarget] = useState<NoteTarget | null>(null);
  const draft = open?.stage === 'note' ? noteTarget : null;

  const openCid = open?.stops[open.index].cid;
  const passage =
    findPassage(props.strokes, openCid)?.passage ?? draft?.passage;
  const barRect = open && anchorRect(props.strokes, open.anchor);
  const rect =
    (draft?.isWholePassage && openCid
      ? passageRect(props.strokes, openCid, draft.rect.left)
      : barRect) ?? draft?.rect;

  // The modals outlive the actions, which close as one opens
  const [modal, setModal] = useState<ModalState | null>(null);
  const view = modal?.opened ? modal.view : (passage?.view ?? modal?.view);

  const status = useAnnotationStatus({
    url: view?.url ?? '',
    exact: view ? annotationQuote(view) : '',
    enabled: isAuthenticated && !!view,
  });

  // A removed or filtered-out passage takes its actions with it
  const isGone = !!open && (!passage || !rect);
  const dismissGone = useEffectEvent(() => props.hover.dismiss());
  useEffect(() => {
    if (isGone) dismissGone();
  }, [isGone]);

  useHoldReaderEscape(!!open || !!modal?.opened);
  // Opened by hover, so focus is usually elsewhere when Escape is pressed
  useWindowEvent(
    'keydown',
    (e) => {
      if (e.key !== 'Escape' || !open || open.stage === 'note') return;
      e.preventDefault();
      props.hover.dismiss();
    },
    { capture: true },
  );

  const openModal = (
    kind: ModalState['kind'],
    view: AnnotationView,
    card?: ModalState['card'],
  ) => {
    if (!isAuthenticated) {
      router.push(getLoginPathWithRedirect());
      return;
    }
    setModal({ view, card, kind, opened: true });
    props.hover.dismiss();
  };
  const closeModal = () =>
    setModal((current) => current && { ...current, opened: false });

  const openNote = (target: AnchoredPassage) => {
    if (!isAuthenticated) {
      router.push(getLoginPathWithRedirect());
      return;
    }
    const viewport = props.viewportRef.current?.getBoundingClientRect();
    const anchorTop = anchorRef.current?.getBoundingClientRect().top;
    if (!barRect || !viewport || anchorTop === undefined) return;
    const whole = passageRect(props.strokes, target.view.cid, barRect.left);
    // Around the passage if the form fits on screen there, or else by the
    // line the actions were on
    const top = whole ? anchorTop + whole.top - barRect.top : 0;
    const bottom = whole ? top + whole.height : 0;
    const fits =
      (bottom >= viewport.top && bottom + NOTE_ROOM <= viewport.bottom) ||
      (top <= viewport.bottom && top - NOTE_ROOM >= viewport.top);
    setNoteTarget({
      passage: target,
      rect: whole && fits ? whole : barRect,
      isWholePassage: !!whole && fits,
    });
    props.hover.setStage('note');
  };

  // The passage's preview is capped, so the viewer's card may only be in the
  // status
  const myCardsOn = (passage: AnchoredPassage) => {
    const listed = passage.view.annotationCards
      .filter((card) => card.userId === user?.id)
      .map((card) => ({ id: card.cardId, note: card.note }));
    const card = status.data?.card;
    return listed.length || !card ? listed : [{ id: card.id, note: card.note }];
  };

  const renderStage = (
    current: OpenPassageActions,
    passage: AnchoredPassage,
  ) => {
    const myCards = myCardsOn(passage);
    const { cardId } = current.stops[current.index];
    const myCard = cardId
      ? myCards.find((card) => card.id === cardId)
      : // With several and none picked, as when they're filtered out, a note
        // starts a new annotation rather than changing one unseen
        myCards.length === 1
        ? myCards[0]
        : undefined;

    if (current.stage === 'note') {
      return (
        <AnnotationNoteForm
          url={passage.view.url}
          annotationCardId={myCard?.id}
          unsavedAnnotation={passage.view}
          initialNote={myCard?.note}
          onClose={props.hover.dismiss}
        />
      );
    }

    return (
      <>
        {current.stops.length > 1 && (
          <>
            <PassageSwitcher
              index={current.index}
              total={current.stops.length}
              {...(user && myCard && myCards.length > 1
                ? {
                    annotatorIds: [user.id],
                    annotatorCount: 1,
                    own: { note: myCard.note },
                  }
                : annotatorsOf([passage], user?.id, props.visibility))}
              onStep={props.hover.step}
            />
            <Divider mx={-4} my={4} />
          </>
        )}
        <PassageActionBar
          isSaved={myCards.length > 0}
          isConnected={!!status.data?.isConnected}
          hasNote={!!myCard?.note}
          isNotePending={isAuthenticated && !myCard && status.isPending}
          shareHref={blueskyShareHref(
            annotationQuote(passage.view),
            passage.view.cid,
          )}
          onSave={() => openModal('save', passage.view, myCard)}
          onConnect={() => openModal('connect', passage.view)}
          onNote={() => openNote(passage)}
        />
      </>
    );
  };

  return (
    <>
      {open && passage && rect && (
        <Popover
          // Remounted for the note, whose anchor and side differ
          key={`${open.seq}:${open.stage === 'note'}`}
          opened
          onClose={props.hover.dismiss}
          position={open.stage === 'note' ? 'bottom-start' : 'top-start'}
          withinPortal={false}
          closeOnClickOutside={open.stage !== 'note'}
          closeOnEscape={false}
          trapFocus={open.stage === 'note'}
          returnFocus={false}
          radius="lg"
          shadow="md"
        >
          <Popover.Target>
            <span
              ref={anchorRef}
              className={articleStyles.anchor}
              style={rect}
            />
          </Popover.Target>
          <Popover.Dropdown
            p={open.stage === 'actions' ? 4 : 'sm'}
            maw="calc(100vw - 2rem)"
            onMouseEnter={props.hover.enter}
            onMouseLeave={props.hover.leave}
          >
            {renderStage(open, passage)}
          </Popover.Dropdown>
        </Popover>
      )}

      {isAuthenticated && view && (
        <div key={view.cid}>
          <SaveAnnotationModal
            isOpen={!!modal?.opened && modal.kind === 'save'}
            onClose={closeModal}
            annotation={view}
            card={modal?.card}
            zIndex={MODAL_Z_INDEX}
          />
          <AddConnectionModal
            isOpen={!!modal?.opened && modal.kind === 'connect'}
            onClose={closeModal}
            createSource={ConnectionCreateSource.CARD}
            sourceAnnotation={view}
            sourceInLibrary={!!status.data?.card}
            analyticsContext={{ saveSource: CardSaveSource.READER }}
            zIndex={MODAL_Z_INDEX}
          />
        </div>
      )}
    </>
  );
}
