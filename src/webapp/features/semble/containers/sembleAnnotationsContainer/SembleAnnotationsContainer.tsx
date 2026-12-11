'use client';

import { Suspense, useState } from 'react';
import { LuHighlighter } from 'react-icons/lu';
import useAnnotationsForUrl from '@/features/cards/lib/queries/useAnnotationsForUrl';
import InfiniteScroll from '@/components/contentDisplay/infiniteScroll/InfiniteScroll';
import { Grid, SegmentedControl, Stack } from '@mantine/core';
import ErrorState from '@/components/contentDisplay/errorState/ErrorState';
import EmptyState from '@/components/contentDisplay/emptyState/EmptyState';

import { useNavbarContext } from '@/providers/navbar';
import { useSettings } from '@/providers/settings';
import AnnotationCard from '@/features/cards/components/annotationCard/AnnotationCard';
import { CardSaveSource } from '@/features/analytics/types';
import { useAuth } from '@/hooks/useAuth';
import SembleAnnotationsContainerSkeleton from './Skeleton.SembleAnnotationsContainer';

type AuthorScope = 'everyone' | 'mine';

const SCOPES: { label: string; value: AuthorScope }[] = [
  { label: 'Everyone', value: 'everyone' },
  { label: 'Mine', value: 'mine' },
];

interface Props {
  url: string;
}

export default function SembleAnnotationsContainer(props: Props) {
  const myId = useAuth().user?.id;
  const [author, setAuthor] = useState<AuthorScope>('everyone');

  // The unfiltered list decides whether there is anything to filter; it's the
  // same query the Everyone list runs, so it's cached either way
  const { data } = useAnnotationsForUrl({ url: props.url });
  const isEmpty = data.pages[0]?.annotations.length === 0;
  const mine = author === 'mine' && !!myId;
  const showFilter = !!myId && (!isEmpty || mine);

  return (
    <Stack gap="md">
      {showFilter && (
        <SegmentedControl
          radius="xl"
          size="sm"
          data={SCOPES}
          value={author}
          onChange={(value) => setAuthor(value as AuthorScope)}
          style={{ alignSelf: 'flex-start' }}
        />
      )}
      <Suspense key={author} fallback={<SembleAnnotationsContainerSkeleton />}>
        <AnnotationList
          url={props.url}
          authorIds={mine ? [myId] : undefined}
          emptyMessage={
            mine ? "You haven't annotated this page yet" : 'No annotations'
          }
        />
      </Suspense>
    </Stack>
  );
}

interface ListProps {
  url: string;
  authorIds?: string[];
  emptyMessage: string;
}

function AnnotationList(props: ListProps) {
  const { desktopOpened } = useNavbarContext();
  const { settings } = useSettings();

  const {
    data,
    error,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
    isPending,
  } = useAnnotationsForUrl({ url: props.url, authorIds: props.authorIds });

  const allAnnotations = data?.pages.flatMap((page) => page.annotations) ?? [];

  if (error) {
    return <ErrorState message="Could not load annotations" />;
  }

  if (allAnnotations.length === 0) {
    return <EmptyState message={props.emptyMessage} icon={LuHighlighter} />;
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
        {allAnnotations.map((annotation) => (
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
