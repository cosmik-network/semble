'use client';

import {
  Alert,
  Box,
  Button,
  Container,
  Popover,
  ScrollArea,
  Stack,
  Text,
  Title,
} from '@mantine/core';
import { notifications } from '@mantine/notifications';
import { useMediaQuery } from '@mantine/hooks';
import { MdErrorOutline } from 'react-icons/md';
import type { UseQueryResult } from '@tanstack/react-query';
import { useEffect, useRef, useState } from 'react';
import type { TextQuoteSelector } from '@semble/types';
import { BsExclamation } from 'react-icons/bs';
import type { ReaderContent } from '@/app/api/reader/route';
import { useScrollFade } from '@/hooks/useScrollFade';
import useAddAnnotation from '@/features/cards/lib/mutations/useAddAnnotation';
import useRemoveCardFromLibrary from '@/features/cards/lib/mutations/useRemoveCardFromLibrary';
import { parseReaderContent } from '../../lib/parseReaderContent';
import { textQuoteSelectorFromSelection } from '../../lib/textQuoteSelectorFromSelection';
import { usePassageHighlight } from '../../lib/usePassageHighlight';
import AnnotationNoteForm from '../AnnotationNoteForm/AnnotationNoteForm';
import AnnotationSavedBar from '../AnnotationSavedBar/AnnotationSavedBar';
import SelectionToolbar from '../SelectionToolbar/SelectionToolbar';
import {
  READER_CONTAINER_SIZE,
  type ReaderSettings,
} from '../ReaderTextSettings/ReaderTextSettings';
import ReaderArticleSkeleton from './Skeleton.ReaderArticle';
import styles from './ReaderArticle.module.css';

interface Passage {
  id: number;
  selector: TextQuoteSelector;
  range: Range;
  rect: { top: number; left: number; width: number; height: number };
}

type Stage = 'select' | 'saved' | 'note';

interface ActivePassage {
  passage: Passage;
  stage: Stage;
  savedCardId?: string;
}

// Relative to the article, so the anchor scrolls with the text
function rectWithin(range: Range, container: HTMLElement) {
  const rect = range.getBoundingClientRect();
  const containerRect = container.getBoundingClientRect();
  return {
    top: rect.top - containerRect.top,
    left: rect.left - containerRect.left,
    width: rect.width,
    height: rect.height,
  };
}

function showError(message: string) {
  notifications.show({
    color: 'red',
    message,
    position: 'top-center',
    autoClose: 5000,
    withCloseButton: true,
    icon: <BsExclamation />,
  });
}

interface Props {
  reader: UseQueryResult<ReaderContent>;
  settings: ReaderSettings;
  articleUrl: string;
}

export default function ReaderArticle(props: Props) {
  const { reader, settings, articleUrl } = props;
  const { setViewport, maskImage, updateFade } = useScrollFade();

  // Hover opens the popover and click opens the link; on touch, tap opens the popover
  const isHoverDevice = useMediaQuery(
    '(hover: hover) and (pointer: fine)',
    true,
    { getInitialValueInEffect: false },
  );

  const articleRef = useRef<HTMLDivElement>(null);
  const passageCount = useRef(0);
  const [active, setActive] = useState<ActivePassage | null>(null);
  const addAnnotation = useAddAnnotation();
  const removeAnnotation = useRemoveCardFromLibrary();

  const stage = active?.stage;
  const activeId = active?.passage.id;
  const savedCardId = active?.savedCardId;

  usePassageHighlight(
    active && stage !== 'select' ? active.passage.range : null,
  );

  // Font size and width changes reflow the text out from under the anchor
  useEffect(() => {
    const container = articleRef.current;
    if (!container || activeId === undefined) return;
    const observer = new ResizeObserver(() => {
      setActive(
        (current) =>
          current && {
            ...current,
            passage: {
              ...current.passage,
              rect: rectWithin(current.passage.range, container),
            },
          },
      );
    });
    observer.observe(container);
    return () => observer.disconnect();
  }, [activeId]);

  const close = () => setActive(null);

  const setStage = (next: Stage) =>
    setActive((current) => current && { ...current, stage: next });

  // Async results may land after the user has moved on to another passage
  const updateIfStill = (
    id: number,
    update: (current: ActivePassage) => ActivePassage | null,
  ) =>
    setActive((current) =>
      current?.passage.id === id ? update(current) : current,
    );

  const handleTextSelection = () => {
    // Writing a note owns the passage until it closes
    if (stage === 'note') return;

    const selection = document.getSelection();
    const container = articleRef.current;
    if (!selection || !container) return;

    const selector = textQuoteSelectorFromSelection(selection, container);
    if (!selector) {
      close();
      return;
    }

    const range = selection.getRangeAt(0).cloneRange();
    passageCount.current += 1;
    setActive({
      stage: 'select',
      passage: {
        id: passageCount.current,
        selector,
        range,
        rect: rectWithin(range, container),
      },
    });
  };

  const annotate = () => {
    if (!active) return;
    const { id, selector } = active.passage;
    setStage('saved');
    document.getSelection()?.removeAllRanges();

    // mutateAsync, not mutate: per-call callbacks are dropped if the reader
    // closes mid-request, and the error must still surface
    addAnnotation
      .mutateAsync({ url: articleUrl, selectors: [selector] })
      .then((saved) =>
        updateIfStill(id, (current) => ({
          ...current,
          savedCardId: saved.annotationCardId,
        })),
      )
      .catch(() => {
        updateIfStill(id, () => null);
        showError('Could not save annotation');
      });
  };

  const undo = () => {
    if (!active?.savedCardId) return;
    const { id } = active.passage;
    removeAnnotation
      .mutateAsync(active.savedCardId)
      .then(() => updateIfStill(id, () => null))
      .catch(() => showError('Could not undo annotation'));
  };

  const content = reader.data?.content ?? '';
  const article = parseReaderContent(content, {
    articleUrl,
    showLinks: settings.showLinks,
    isHoverDevice,
  });

  return (
    <ScrollArea
      style={{ flex: 1 }}
      viewportRef={setViewport}
      onScrollPositionChange={updateFade}
      styles={{
        viewport: maskImage
          ? { maskImage, WebkitMaskImage: maskImage }
          : undefined,
      }}
    >
      <Container
        size={READER_CONTAINER_SIZE[settings.width]}
        px="xl"
        style={{
          paddingTop: '2.5rem',
          paddingBottom: '7rem',
          transition: 'max-width 0.25s ease',
        }}
      >
        {reader.isPending && <ReaderArticleSkeleton />}

        {reader.isError && (
          <Stack gap="md">
            <Alert
              icon={<MdErrorOutline size={20} />}
              title="Could not load reader"
              color="red"
              variant="light"
            >
              {reader.error.message}
            </Alert>
            <Button
              variant="default"
              size="sm"
              radius="xl"
              onClick={() => reader.refetch()}
            >
              Try again
            </Button>
          </Stack>
        )}

        {reader.data && (
          <Stack gap="xs">
            {reader.data.siteName && (
              <Text size="xs" c="dimmed" tt="uppercase" fw={600}>
                {reader.data.siteName}
              </Text>
            )}
            {reader.data.title && (
              <Title order={1} style={{ lineHeight: 1.2, fontSize: '1.75rem' }}>
                {reader.data.title}
              </Title>
            )}
            {reader.data.byline && (
              <Text size="sm" c="dimmed" mt={2}>
                {reader.data.byline}
              </Text>
            )}
            {/* The popover sits beside the article so the article's link
                styles don't reach its buttons */}
            <Box pos="relative" mt="1.5rem">
              <Box
                component="article"
                ref={articleRef}
                className={styles.readerContent}
                onMouseUp={handleTextSelection}
                onTouchEnd={handleTextSelection}
                style={{
                  fontSize: `${settings.fontSize}px`,
                  lineHeight: 1.8,
                  color: 'var(--mantine-color-text)',
                }}
              >
                {article}
              </Box>

              {active && (
                <Popover
                  key={active.passage.id}
                  opened
                  onClose={close}
                  position={stage === 'note' ? 'bottom' : 'top'}
                  withinPortal={false}
                  closeOnClickOutside={stage !== 'note'}
                  closeOnEscape={stage !== 'note'}
                  trapFocus={stage === 'note'}
                  returnFocus={false}
                  radius="lg"
                  shadow="md"
                >
                  <Popover.Target>
                    <span
                      className={styles.anchor}
                      style={active.passage.rect}
                    />
                  </Popover.Target>
                  <Popover.Dropdown p={stage === 'note' ? 'sm' : 4}>
                    {stage === 'select' && (
                      <SelectionToolbar
                        quote={active.passage.selector.exact}
                        url={articleUrl}
                        onAnnotate={annotate}
                      />
                    )}
                    {stage === 'saved' && (
                      <AnnotationSavedBar
                        isSaved={!!savedCardId}
                        isUndoing={removeAnnotation.isPending}
                        onAddNote={() => setStage('note')}
                        onUndo={undo}
                        onDismiss={close}
                      />
                    )}
                    {stage === 'note' && savedCardId && (
                      <AnnotationNoteForm
                        url={articleUrl}
                        annotationCardId={savedCardId}
                        onClose={close}
                      />
                    )}
                  </Popover.Dropdown>
                </Popover>
              )}
            </Box>
          </Stack>
        )}
      </Container>
    </ScrollArea>
  );
}
