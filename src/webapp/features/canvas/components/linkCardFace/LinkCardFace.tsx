'use client';

import { Badge, Box, Card, Stack, Text, ThemeIcon } from '@mantine/core';
import { useEffect } from 'react';
import {
  useDelaySvgExport,
  useEditor,
  useSvgExportContext,
  useValue,
} from 'tldraw';
import { MdOutlineStickyNote2 } from 'react-icons/md';
import { getDomain } from '@/lib/utils/link';
import LinkCardContent from '@/features/cards/components/urlCardContent/LinkCardContent';
import CardAuthorRow from '@/features/cards/components/cardAuthorRow/CardAuthorRow';
import NoteCardInline from '@/features/notes/components/noteCardInline/NoteCardInline';
import {
  LINK_CARD_WIDTH,
  NOTE_LINES,
  LINK_CARD_GAP,
  LINK_CARD_PADDING,
  linkCardPreview,
  shownNote,
  entryCardOf,
} from '../../model/linkCards';
import type { DetailLevel } from '../../model/detailLevel';
import { detailLevel } from '../../shapes/detailLevel';
import {
  cardNotes,
  hidesNote,
  shownCardHeight,
} from '../../shapes/linkCard/cardNotes';
import type { LinkCardShape } from '../../shapes/linkCard/LinkCardShapeUtil';
import { useCopyState } from '../../lib/canvasCopiesContext';
import { useMediaRevealed } from '../../lib/canvasMediaRevealsContext';
import useCanvasLink from '../../lib/queries/useCanvasLink';
import EdgeDots from '../edgeDots/EdgeDots';
import ExportLineClamp from '../exportLineClamp/ExportLineClamp';
import AnnotationCardContent from './AnnotationCardContent';
import LinkCardPreviewContent from './LinkCardPreviewContent';

interface Props {
  card: LinkCardShape;
}

// Only its edge dots take clicks: the selection popup holds the card's actions
export default function LinkCardFace(props: Props) {
  const { id } = props.card;
  const { url } = props.card.props;
  // A collection entry's card, rather than the viewer's own
  const entry = entryCardOf(props.card.meta);
  const { data: link, isPending } = useCanvasLink(url);
  // Rendered into the board's thumbnail, which waits for the link to load
  const exporting = !!useSvgExportContext();
  const exportReady = useDelaySvgExport();
  const preview = linkCardPreview(link);
  const note = shownNote(link, entry);
  const copyState = useCopyState(id, url);
  const mediaRevealed = useMediaRevealed(id);
  const editor = useEditor();
  const level = useValue('detail level', () => detailLevel(editor), [editor]);
  const full = exporting || level === 'full';
  const { height, noteHidden } = useValue(
    'card note',
    () => {
      const inThumbnail =
        exporting && cardNotes(editor).thumbnailsDrawing.get() > 0;
      const as = inThumbnail ? 'saved' : 'viewed';
      return {
        height: shownCardHeight(editor, props.card, as),
        noteHidden: hidesNote(editor, props.card, as),
      };
    },
    [editor, props.card, exporting],
  );

  useEffect(() => {
    if (!isPending) exportReady();
  }, [isPending, exportReady]);

  return (
    <Box pos="relative">
      <ExportLineClamp />
      <Card
        withBorder
        radius="lg"
        p={LINK_CARD_PADDING}
        w={LINK_CARD_WIDTH}
        h={height}
        shadow="none"
        style={{
          pointerEvents: 'none',
          outline:
            copyState.isOutlined && !exporting
              ? '2px dashed var(--mantine-primary-color-filled)'
              : undefined,
          outlineOffset: 2,
        }}
      >
        {/* The controller sized the card to its content. The By row and the
            note take what they need, and the link's content the rest. */}
        <Stack gap={LINK_CARD_GAP} h="100%">
          <Box flex={1} mih={0} style={{ overflow: 'hidden' }}>
            {!full ? (
              <TitleOnly
                level={level}
                title={
                  (preview.kind === 'annotation' && preview.quote) ||
                  link?.metadata.title ||
                  getDomain(link?.annotation ? link.metadata.url : url)
                }
              />
            ) : link && preview.kind === 'annotation' ? (
              <AnnotationCardContent
                metadata={link.metadata}
                quote={preview.quote}
              />
            ) : link &&
              preview.kind !== 'plain' &&
              preview.kind !== 'annotation' ? (
              <LinkCardPreviewContent
                metadata={link.metadata}
                preview={preview}
                mediaRevealed={mediaRevealed}
              />
            ) : (
              <LinkCardContent
                cardContent={link?.metadata ?? { url: url }}
                cardView="grid"
              />
            )}
          </Box>
          {full && entry?.byRow && <CardAuthorRow author={entry.author} />}
          {full && note && !noteHidden && (
            <NoteCardInline
              note={note}
              cardAuthor={note.author}
              lineClamp={NOTE_LINES}
            />
          )}
        </Stack>
      </Card>
      {full && copyState.count > 1 && (
        <Badge
          pos="absolute"
          top={-10}
          right={-10}
          variant="default"
          size="lg"
          radius="xl"
          tt="none"
          fw={600}
          style={{
            zIndex: 1,
            boxShadow: 'var(--mantine-shadow-sm)',
            fontVariantNumeric: 'tabular-nums',
          }}
        >
          ×{copyState.count}
        </Badge>
      )}
      {full && note && noteHidden && (
        <ThemeIcon
          pos="absolute"
          bottom={-10}
          right={-10}
          variant="default"
          size={26}
          radius="xl"
          c="dimmed"
          role="img"
          aria-label="Note hidden"
          style={{ zIndex: 1 }}
        >
          <MdOutlineStickyNote2 size={14} />
        </ThemeIcon>
      )}
      {!exporting && <EdgeDots cardId={id} />}
    </Box>
  );
}

interface TitleOnlyProps {
  level: Exclude<DetailLevel, 'full'>;
  title: string;
}

// What a card shows once it's too small on screen to read in full
function TitleOnly(props: TitleOnlyProps) {
  if (props.level === 'bar') {
    return (
      <Box
        h={16}
        w="80%"
        bg="var(--mantine-color-default-border)"
        style={{ borderRadius: 8 }}
      />
    );
  }

  return (
    <Text c="bright" lineClamp={2} fw={500}>
      {props.title}
    </Text>
  );
}
