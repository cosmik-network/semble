'use client';

import { useState } from 'react';
import { Button } from '@mantine/core';
import { RiArticleLine } from 'react-icons/ri';
import type { AnnotationVisibility } from '../../lib/annotationGroups';
import useReaderAnnotations from '../../lib/queries/useReaderAnnotations';
import useReaderContent from '../../lib/queries/useReaderContent';
import useReaderLinks from '../../lib/useReaderLinks';
import ReaderAnnotationsButton from '../ReaderAnnotationsButton/ReaderAnnotationsButton';
import {
  CLOSED_ANNOTATION_PANEL,
  type AnnotationPanelState,
} from '../ReaderAnnotationPanel/ReaderAnnotationPanel';
import ReaderArticle from '../ReaderArticle/ReaderArticle';
import ReaderShell, { type ReaderBodyProps } from '../ReaderShell/ReaderShell';
import { DEFAULT_READER_SETTINGS } from '../ReaderTextSettings/ReaderTextSettings';
import BlueskyThreadReader from '@/features/platforms/bluesky/container/blueskyThreadReader/BlueskyThreadReader';
import { trackSembleAction } from '@/features/semble/lib/analytics';
import { detectUrlPlatform, SupportedPlatform } from '@/lib/utils/link';

interface Props {
  url: string;
}

function ArticleReader(props: ReaderBodyProps) {
  const reader = useReaderContent({ url: props.url, enabled: props.opened });

  // Extracted from the original content so the list keeps working while
  // the show-links toggle is off
  const links = useReaderLinks(reader.data?.content ?? '', props.url);

  const { data: annotations, isPending: annotationsPending } =
    useReaderAnnotations({
      url: props.url,
      enabled: props.opened,
    });
  const [annotationPanel, setAnnotationPanel] = useState<AnnotationPanelState>(
    CLOSED_ANNOTATION_PANEL,
  );
  const [visibility, setVisibility] = useState<AnnotationVisibility>({
    mine: true,
    others: true,
  });
  const annotationCount = annotations?.reduce(
    (total, annotation) => total + annotation.libraryCount,
    0,
  );
  // Closing the reader starts the panel afresh next time, and with nothing
  // left to show, the panel goes with its button
  if (annotationPanel.opened && (!props.opened || annotationCount === 0)) {
    setAnnotationPanel({ ...annotationPanel, opened: false, cids: null });
  }
  // The filter lives only as long as the panel, so the article shows every
  // annotation again once it closes
  if (!annotationPanel.opened && !(visibility.mine && visibility.others)) {
    setVisibility({ mine: true, others: true });
  }

  return (
    <ReaderShell
      {...props}
      links={links}
      linkCount={reader.isPending ? undefined : links.length}
      toolbarControls={
        <ReaderAnnotationsButton
          count={annotationsPending ? undefined : (annotationCount ?? 0)}
          opened={annotationPanel.opened}
          // Opens on the page's list, wherever it was last
          onToggle={() =>
            setAnnotationPanel((current) =>
              current.opened
                ? { ...current, opened: false }
                : { opened: true, cids: null, seq: current.seq + 1 },
            )
          }
        />
      }
    >
      <ReaderArticle
        reader={reader}
        settings={props.settings}
        articleUrl={props.url}
        annotations={annotations}
        annotationVisibility={visibility}
        onAnnotationVisibilityChange={setVisibility}
        annotationPanel={annotationPanel}
        onAnnotationPanelChange={setAnnotationPanel}
      />
    </ReaderShell>
  );
}

const THREAD_PLATFORMS = new Set([
  SupportedPlatform.BLUESKY_POST,
  SupportedPlatform.BLACKSKY_POST,
]);

export default function ReaderButton(props: Props) {
  const [opened, setOpened] = useState(false);
  const [settings, setSettings] = useState(DEFAULT_READER_SETTINGS);
  // Readability can't read bsky.app, a client-rendered shell
  const isThread = THREAD_PLATFORMS.has(detectUrlPlatform(props.url).type);
  const Body = isThread ? BlueskyThreadReader : ArticleReader;

  return (
    <>
      <Button
        variant="light"
        color="gray"
        radius="xl"
        leftSection={<RiArticleLine size={18} />}
        onClick={() => {
          setOpened(true);
          trackSembleAction(props.url, 'reader');
        }}
        aria-label="Open reader mode"
      >
        Reader
      </Button>

      <Body
        url={props.url}
        opened={opened}
        onClose={() => setOpened(false)}
        settings={settings}
        onSettingsChange={setSettings}
      />
    </>
  );
}
