'use client';

import { Container, Stack } from '@mantine/core';
import { Suspense, useEffect, useRef } from 'react';
import AnnotationHeader from '../../components/annotationHeader/AnnotationHeader';
import AnnotationTabs from '../../components/annotationTabs/AnnotationTabs';
import SembleHeaderBackground from '@/features/semble/containers/sembleContainer/SembleHeaderBackground';
import { buildSembleQuery } from '@/lib/utils/link';

interface Props {
  url: string;
  /** Exact text of the annotation's TextQuoteSelector */
  exact: string;
  /** The passage's stable content ID */
  cid: string;
  /** The card the viewer arrived through — credited on save, then stripped */
  viaCardId?: string;
}

/**
 * The annotation page: the passage's own semble-style page. The header shows
 * the annotation (passage, source page, entity counts, save/connect) where
 * the URL semble page's header shows the link's metadata.
 */
export default function AnnotationContainer(props: Props) {
  const cleanedUrlRef = useRef(false);

  // Clean viaCardId from the URL on mount, after the server captured it —
  // mirrors SemblePageClient. annotationTab stays (the tabs own it).
  useEffect(() => {
    if (props.viaCardId && !cleanedUrlRef.current) {
      const params = new URLSearchParams(window.location.search);
      const query = buildSembleQuery(params, { omit: ['viaCardId'] });
      window.history.replaceState(
        null,
        '',
        query === '?' ? window.location.pathname : query,
      );
      cleanedUrlRef.current = true;
    }
  }, [props.viaCardId]);

  return (
    <Container p={0} fluid>
      <SembleHeaderBackground />
      <Container px={'xs'} pb={'xs'} size={'xl'}>
        <Stack gap={'xl'}>
          <Suspense fallback={null} key={props.cid}>
            <AnnotationHeader
              url={props.url}
              exact={props.exact}
              cid={props.cid}
              viaCardId={props.viaCardId}
            />
          </Suspense>
        </Stack>
      </Container>

      <Suspense fallback={null}>
        <AnnotationTabs url={props.url} exact={props.exact} cid={props.cid} />
      </Suspense>
    </Container>
  );
}
