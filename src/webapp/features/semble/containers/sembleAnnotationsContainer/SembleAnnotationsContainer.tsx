'use client';

import useAnnotationsForUrl from '@/features/cards/lib/queries/useAnnotationsForUrl';
import InfiniteScroll from '@/components/contentDisplay/infiniteScroll/InfiniteScroll';
import { Grid } from '@mantine/core';
import ErrorState from '@/components/contentDisplay/errorState/ErrorState';
import EmptyState from '@/components/contentDisplay/emptyState/EmptyState';
import { BsHighlighter } from 'react-icons/bs';
import { useNavbarContext } from '@/providers/navbar';
import { useSettings } from '@/providers/settings';
import AnnotationCard from '@/features/cards/components/annotationCard/AnnotationCard';
import { CardSaveSource } from '@/features/analytics/types';

interface Props {
  url: string;
}

export default function SembleAnnotationsContainer(props: Props) {
  const { desktopOpened } = useNavbarContext();
  const { settings } = useSettings();

  const {
    data,
    error,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
    isPending,
  } = useAnnotationsForUrl({ url: props.url });

  const allAnnotations = data?.pages.flatMap((page) => page.annotations) ?? [];

  if (error) {
    return <ErrorState message="Could not load annotations" />;
  }

  if (allAnnotations.length === 0) {
    return <EmptyState message="No annotations" icon={BsHighlighter} />;
  }

  return (
    <InfiniteScroll
      dataLength={allAnnotations.length}
      hasMore={!!hasNextPage}
      isInitialLoading={isPending}
      isLoading={isFetchingNextPage}
      loadMore={fetchNextPage}
    >
      <Grid gap={settings.cardView === 'list' ? 0 : 'xs'}>
        {allAnnotations.map((annotation, index) => (
          <Grid.Col
            key={annotation.id}
            span={{
              base: 12,
              xs: settings.cardView !== 'grid' ? 12 : desktopOpened ? 12 : 6,
              sm: settings.cardView !== 'grid' ? 12 : desktopOpened ? 6 : 4,
              md: settings.cardView !== 'grid' ? 12 : 4,
              lg: settings.cardView !== 'grid' ? 12 : 3,
            }}
          >
            <AnnotationCard
              annotation={annotation}
              showActions
              linkToAnnotation
              viaCardId={annotation.id}
              analyticsContext={{
                saveSource: CardSaveSource.SEMBLE_PAGE,
                pagePath: '/url',
              }}
            />
          </Grid.Col>
        ))}
      </Grid>
    </InfiniteScroll>
  );
}
