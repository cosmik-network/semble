import { ActionIcon, Tooltip } from '@mantine/core';
import Link from 'next/link';
import { FiPlus } from 'react-icons/fi';
import { IoMdCheckmark } from 'react-icons/io';
import { LuEye, LuEyeOff, LuHighlighter } from 'react-icons/lu';
import { MdOpenInNew } from 'react-icons/md';
import { TbPlugConnected, TbTopologyStar3 } from 'react-icons/tb';
import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { useEditor, useValue, type Computed, type TLShapeId } from 'tldraw';
import {
  getAnnotationHref,
  getSembleHref,
  isAnnotationPage,
} from '@/lib/utils/link';
import { annotationsQuery, type LinkInfo } from '../../server/canvasServer';
import type { LinkSeed } from '../../controller/linkSeed';
import type { PopupCard } from '../../controller/popupCard';
import {
  useMediaRevealed,
  useMediaReveals,
} from '../../lib/canvasMediaRevealsContext';
import { useCanvasServer } from '../../lib/canvasServerContext';
import useCanvasLink from '../../lib/queries/useCanvasLink';
import { linkCardPreview } from '../../model/linkCards';
import BoardPopup, {
  GAP,
  ICON_PROPS,
  ROOM_ABOVE,
} from '../boardPopup/BoardPopup';
import type { CardModalKind } from '../cardModals/CardModals';
import { EDGE_DOT_REACH } from '../edgeDots/EdgeDots';

interface Props {
  popupCard: Computed<PopupCard | null>;
  linkSeed: LinkSeed;
  onOpen(kind: CardModalKind, url: string): void;
}

export default function SelectionPopup(props: Props) {
  const card = useValue(props.popupCard);
  if (!card) return null;
  if (card.kind === 'collection') {
    return <CollectionPopup card={card} onOpen={props.onOpen} />;
  }
  return (
    <LinkPopup card={card} linkSeed={props.linkSeed} onOpen={props.onOpen} />
  );
}

// Above the selection where there's room, else below it, clear by reach
export function usePopupPosition(reach: number) {
  const editor = useEditor();
  return useValue(
    'popup position',
    () => {
      const bounds = editor.getSelectionPageBounds();
      if (!bounds) return null;
      const top = editor.pageToViewport(bounds.point);
      const bottom = editor.pageToViewport({ x: bounds.maxX, y: bounds.maxY });
      const above = top.y > ROOM_ABOVE;
      const gap = GAP + reach * editor.getZoomLevel();
      return {
        left: (top.x + bottom.x) / 2,
        top: above ? top.y - gap : bottom.y + gap,
        transform: above ? 'translate(-50%, -100%)' : 'translate(-50%, 0)',
      };
    },
    [editor, reach],
  );
}

interface CollectionPopupProps {
  card: PopupCard;
  onOpen: Props['onOpen'];
}

function CollectionPopup(props: CollectionPopupProps) {
  const { data: link } = useCanvasLink(props.card.url);
  const position = usePopupPosition(0);
  if (!position) return null;

  return (
    <BoardPopup position={position}>
      <SaveButton
        saved={!!link?.saved}
        onClick={() => props.onOpen('save', props.card.url)}
      />
      <ConnectButton onClick={() => props.onOpen('connect', props.card.url)} />
      <OpenPageButton href={new URL(props.card.url).pathname} />
    </BoardPopup>
  );
}

function SaveButton(props: {
  saved: boolean;
  disabled?: boolean;
  onClick(): void;
}) {
  const label = props.saved ? 'Update' : 'Save';
  return (
    <Tooltip label={label} withArrow withinPortal={false}>
      <ActionIcon
        {...ICON_PROPS}
        aria-label={label}
        disabled={props.disabled}
        onClick={props.onClick}
      >
        {props.saved ? <IoMdCheckmark size={16} /> : <FiPlus size={16} />}
      </ActionIcon>
    </Tooltip>
  );
}

function ConnectButton(props: { disabled?: boolean; onClick(): void }) {
  return (
    <Tooltip label="Connect" withArrow withinPortal={false}>
      <ActionIcon
        {...ICON_PROPS}
        aria-label="Connect"
        disabled={props.disabled}
        onClick={props.onClick}
      >
        <TbPlugConnected size={16} />
      </ActionIcon>
    </Tooltip>
  );
}

export function OpenPageButton(props: { href: string }) {
  return (
    <Tooltip label="Open page" withArrow withinPortal={false}>
      <ActionIcon
        {...ICON_PROPS}
        component={Link}
        href={props.href}
        aria-label="Open page"
      >
        <MdOpenInNew size={16} />
      </ActionIcon>
    </Tooltip>
  );
}

// Shown only for a post whose labelled media is hidden
export function MediaButton(props: {
  cardId: TLShapeId;
  link: ReturnType<typeof useCanvasLink>['data'];
}) {
  const mediaReveals = useMediaReveals();
  const mediaRevealed = useMediaRevealed(props.cardId);
  const preview = linkCardPreview(props.link);
  const hidesMedia = preview.kind === 'post' && !!preview.mediaHiddenBecause;
  if (!hidesMedia || !mediaReveals) return null;
  const label = mediaRevealed ? 'Hide media' : 'Show media';

  return (
    <Tooltip label={label} withArrow withinPortal={false}>
      <ActionIcon
        {...ICON_PROPS}
        aria-label={label}
        onClick={() => mediaReveals.toggle(props.cardId)}
      >
        {mediaRevealed ? <LuEyeOff size={16} /> : <LuEye size={16} />}
      </ActionIcon>
    </Tooltip>
  );
}

interface PopupProps {
  card: PopupCard;
  linkSeed: LinkSeed;
  onOpen: Props['onOpen'];
}

function LinkPopup(props: PopupProps) {
  const { data: link } = useCanvasLink(props.card.url);
  // Clear of the card's edge dots
  const position = usePopupPosition(EDGE_DOT_REACH);
  const unplaced = useValue(
    'unplaced links',
    () => props.linkSeed.unplaced(props.card.id).length,
    // Counted again when the link's connections refresh
    [props.linkSeed, props.card.id, link],
  );
  const placedSome = useValue(
    'placed some connected links',
    () => unplaced < props.linkSeed.connectedCount(props.card.id),
    [props.linkSeed, props.card.id, unplaced, link],
  );
  const [placingMore, setPlacingMore] = useState(false);
  if (!position) return null;

  const placeMore = async () => {
    setPlacingMore(true);
    try {
      await props.linkSeed.placeMore(props.card.id);
    } finally {
      setPlacingMore(false);
    }
  };
  const placeMoreLabel = placedSome
    ? `Place more connected links (${unplaced} left)`
    : `Place connected links (${unplaced})`;

  const open = (kind: CardModalKind) => () =>
    props.onOpen(kind, props.card.url);
  // Its modals need the annotation itself
  const loading = isAnnotationPage(props.card.url) && !link?.annotation;

  return (
    <BoardPopup position={position}>
      <SaveButton
        saved={!!link?.saved}
        disabled={loading}
        onClick={open('save')}
      />
      <ConnectButton disabled={loading} onClick={open('connect')} />
      <MediaButton cardId={props.card.id} link={link} />
      {unplaced > 0 && (
        <Tooltip label={placeMoreLabel} withArrow withinPortal={false}>
          <ActionIcon
            {...ICON_PROPS}
            aria-label={placeMoreLabel}
            loading={placingMore}
            onClick={placeMore}
          >
            <TbTopologyStar3 size={16} />
          </ActionIcon>
        </Tooltip>
      )}
      {!isAnnotationPage(props.card.url) && (
        <AnnotationsButton card={props.card} linkSeed={props.linkSeed} />
      )}
      <OpenPageButton href={pageHref(props.card.url, link)} />
    </BoardPopup>
  );
}

function AnnotationsButton(props: { card: PopupCard; linkSeed: LinkSeed }) {
  const server = useCanvasServer();
  const { data: annotations } = useQuery(
    annotationsQuery(server, props.card.url),
  );
  const unplaced = useValue(
    'unplaced annotations',
    () => props.linkSeed.notOnBoard(annotations ?? []).length,
    [props.linkSeed, annotations],
  );
  const [placing, setPlacing] = useState(false);
  if (unplaced === 0) return null;

  const place = async () => {
    setPlacing(true);
    try {
      await props.linkSeed.placeAnnotations(props.card.id);
    } finally {
      setPlacing(false);
    }
  };
  const label =
    unplaced < (annotations?.length ?? 0)
      ? `Place more annotations (${unplaced} left)`
      : `Place annotations (${unplaced})`;

  return (
    <Tooltip label={label} withArrow withinPortal={false}>
      <ActionIcon
        {...ICON_PROPS}
        aria-label={label}
        loading={placing}
        onClick={place}
      >
        <LuHighlighter size={16} />
      </ActionIcon>
    </Tooltip>
  );
}

// An annotation's page is on Semble already
export const pageHref = (url: string, link: LinkInfo | undefined) =>
  link?.annotation
    ? getAnnotationHref(link.annotation.cid)
    : getSembleHref(url);
