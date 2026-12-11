'use client';

import { Suspense, useState } from 'react';
import { LuHighlighter } from 'react-icons/lu';
import { useQuery } from '@tanstack/react-query';
import useAnnotationsForUrl from '@/features/cards/lib/queries/useAnnotationsForUrl';
import InfiniteScroll from '@/components/contentDisplay/infiniteScroll/InfiniteScroll';
import { Grid, Group, Scroller, SegmentedControl, Stack } from '@mantine/core';
import ErrorState from '@/components/contentDisplay/errorState/ErrorState';
import EmptyState from '@/components/contentDisplay/emptyState/EmptyState';

import { useNavbarContext } from '@/providers/navbar';
import { useSettings } from '@/providers/settings';
import AnnotationCard from '@/features/cards/components/annotationCard/AnnotationCard';
import { CardSaveSource } from '@/features/analytics/types';
import { useAuth } from '@/hooks/useAuth';
import { lookupBlueskyProfile } from '@/features/platforms/bluesky/lib/dal';
import ProfileFilter from '@/features/search/components/profileFilter/ProfileFilter';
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
  const [handle, setHandle] = useState<string | null>(null);

  // The unfiltered list decides whether there is anything to filter; it's the
  // same query the Everyone list runs, so it's cached either way
  const { data } = useAnnotationsForUrl({ url: props.url });
  const isEmpty = data.pages[0]?.annotations.length === 0;
  const mine = author === 'mine' && !!myId;
  const byHandle = !mine && !!handle;

  // Same query ProfileFilter runs for its avatar, so it resolves from cache
  const profile = useQuery({
    queryKey: ['bluesky profile', handle],
    queryFn: () => lookupBlueskyProfile(handle!),
    enabled: byHandle,
    staleTime: Infinity,
  });

  const showScope = !!myId && (!isEmpty || mine);
  const showHandle = !mine && (!isEmpty || !!handle);

  let list;
  if (mine) {
    list = (
      <AnnotationList
        url={props.url}
        authorIds={[myId]}
        emptyMessage="You haven't annotated this page yet"
      />
    );
  } else if (!byHandle) {
    list = <AnnotationList url={props.url} emptyMessage="No annotations" />;
  } else if (profile.isError) {
    list = <ErrorState message={`Could not load @${handle}'s profile`} />;
  } else if (!profile.data) {
    list = <SembleAnnotationsContainerSkeleton />;
  } else {
    list = (
      <AnnotationList
        url={props.url}
        authorIds={[profile.data.did]}
        emptyMessage={`@${profile.data.handle} hasn't annotated this page`}
      />
    );
  }

  return (
    <Stack gap="md">
      {(showScope || showHandle) && (
        // Scroller's content is inline-flex; without a min width, space-between has nothing to spread
        <Scroller styles={{ content: { minWidth: '100%' } }}>
          <Group
            gap="xs"
            wrap="nowrap"
            justify={showScope ? 'space-between' : 'flex-end'}
            flex={1}
            py={2}
          >
            {showScope && (
              <SegmentedControl
                radius="xl"
                size="sm"
                data={SCOPES}
                value={author}
                onChange={(value) => setAuthor(value as AuthorScope)}
              />
            )}
            {showHandle && (
              <ProfileFilter value={handle} onChange={setHandle} />
            )}
          </Group>
        </Scroller>
      )}
      <Suspense
        key={mine ? 'mine' : byHandle ? `@${handle}` : 'everyone'}
        fallback={<SembleAnnotationsContainerSkeleton />}
      >
        {list}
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
