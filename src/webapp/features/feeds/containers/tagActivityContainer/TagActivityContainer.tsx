'use client';

import { Suspense } from 'react';
import { ErrorBoundary } from 'react-error-boundary';
import { Container } from '@mantine/core';
import ErrorState from '@/components/contentDisplay/errorState/ErrorState';
import TagActivityFeed from './TagActivityFeed';
import TagActivityContainerSkeleton from './Skeleton.TagActivityContainer';

interface Props {
  tag: string;
}

export default function TagActivityContainer({ tag }: Props) {
  return (
    <ErrorBoundary
      fallback={
        <Container p="xs" size="xl">
          <ErrorState message="Could not load activity" />
        </Container>
      }
    >
      <Suspense fallback={<TagActivityContainerSkeleton />}>
        <TagActivityFeed tag={tag} />
      </Suspense>
    </ErrorBoundary>
  );
}
