'use client';

import {
  Alert,
  Box,
  Button,
  Container,
  ScrollArea,
  Stack,
  Text,
  Title,
} from '@mantine/core';
import { useMediaQuery } from '@mantine/hooks';
import { MdErrorOutline } from 'react-icons/md';
import type { UseQueryResult } from '@tanstack/react-query';
import { useCallback, useRef, useState } from 'react';
import type { TextQuoteSelector } from '@semble/types';
import { BsHighlighter } from 'react-icons/bs';
import type { ReaderContent } from '@/app/api/reader/route';
import { useScrollFade } from '@/hooks/useScrollFade';
import { parseReaderContent } from '../../lib/parseReaderContent';
import { textQuoteSelectorFromSelection } from '../../lib/textQuoteSelectorFromSelection';
import AddAnnotationToModal from '../AddAnnotationToModal/AddAnnotationToModal';
import type {
  ReaderSettings,
  ReaderWidth,
} from '../ReaderTextSettings/ReaderTextSettings';
import ReaderArticleSkeleton from './Skeleton.ReaderArticle';
import styles from './ReaderArticle.module.css';

interface Props {
  reader: UseQueryResult<ReaderContent>;
  settings: ReaderSettings;
  articleUrl: string;
}

const CONTAINER_SIZE: Record<ReaderWidth, 'xs' | 'sm' | 'md'> = {
  narrow: 'xs',
  cozy: 'sm',
  wide: 'md',
};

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
  // The pending selector outlives the button: the modal reads it after the
  // button is dismissed
  const [pendingSelector, setPendingSelector] =
    useState<TextQuoteSelector | null>(null);
  const [annotateButtonPos, setAnnotateButtonPos] = useState<{
    top: number;
    left: number;
  } | null>(null);
  const [isAnnotationModalOpen, setIsAnnotationModalOpen] = useState(false);

  // Capture a text selection inside the article as a pending annotation
  const handleTextSelection = useCallback(() => {
    const selection = document.getSelection();
    const container = articleRef.current;
    if (!selection || !container) return;

    const selector = textQuoteSelectorFromSelection(selection, container);
    if (!selector) {
      setPendingSelector(null);
      setAnnotateButtonPos(null);
      return;
    }

    // Position the annotate button above the selection, relative to the
    // article so it scrolls with the content (and is dismissed on scroll)
    const rect = selection.getRangeAt(0).getBoundingClientRect();
    const articleRect = container.getBoundingClientRect();
    setPendingSelector(selector);
    setAnnotateButtonPos({
      top: Math.max(rect.top - articleRect.top, 0),
      left: rect.left - articleRect.left + rect.width / 2,
    });
  }, []);

  const openAnnotationModal = () => {
    setIsAnnotationModalOpen(true);
    setAnnotateButtonPos(null);
    document.getSelection()?.removeAllRanges();
  };

  const closeAnnotationModal = () => {
    setIsAnnotationModalOpen(false);
    setPendingSelector(null);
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
      onScrollPositionChange={() => {
        updateFade();
        // The selection rect is stale the moment the viewport scrolls
        setAnnotateButtonPos(null);
      }}
      styles={{
        viewport: maskImage
          ? { maskImage, WebkitMaskImage: maskImage }
          : undefined,
      }}
    >
      <Container
        size={CONTAINER_SIZE[settings.width]}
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
            <Box
              component="article"
              ref={articleRef}
              className={styles.readerContent}
              onMouseUp={handleTextSelection}
              onTouchEnd={handleTextSelection}
              style={{
                position: 'relative',
                fontSize: `${settings.fontSize}px`,
                lineHeight: 1.8,
                color: 'var(--mantine-color-text)',
                marginTop: '1.5rem',
              }}
            >
              {article}

              {annotateButtonPos && pendingSelector && (
                <Button
                  size="compact-xs"
                  variant="light"
                  color="blue"
                  radius="xl"
                  leftSection={<BsHighlighter size={13} />}
                  style={{
                    position: 'absolute',
                    top: annotateButtonPos.top,
                    left: annotateButtonPos.left,
                    transform: 'translate(-50%, calc(-100% - 8px))',
                    zIndex: 5,
                  }}
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={openAnnotationModal}
                >
                  Annotate
                </Button>
              )}
            </Box>
          </Stack>
        )}
      </Container>

      {pendingSelector && (
        <AddAnnotationToModal
          opened={isAnnotationModalOpen}
          onClose={closeAnnotationModal}
          url={articleUrl}
          selector={pendingSelector}
          pageTitle={reader.data?.title ?? undefined}
          // Above the reader Drawer
          zIndex={300}
        />
      )}
    </ScrollArea>
  );
}
