'use client';

import { Container, Stack } from '@mantine/core';
import { Suspense } from 'react';
import AnnotationHeader from '../../components/annotationHeader/AnnotationHeader';
import AnnotationTabs from '../../components/annotationTabs/AnnotationTabs';
import SembleHeaderBackground from '@/features/semble/containers/sembleContainer/SembleHeaderBackground';

interface Props {
  url: string;
  /** Exact text of the annotation's TextQuoteSelector */
  exact: string;
  /** The passage's stable content ID */
  cid: string;
}

/**
 * The annotation page: the passage's own semble-style page. The header shows
 * the annotation (passage, source page, entity counts, save/connect) where
 * the URL semble page's header shows the link's metadata.
 */
export default function AnnotationContainer(props: Props) {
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
