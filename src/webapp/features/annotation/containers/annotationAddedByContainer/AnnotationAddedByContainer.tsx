'use client';

import { Stack } from '@mantine/core';
import { LuLibrary } from 'react-icons/lu';
import InfiniteScroll from '@/components/contentDisplay/infiniteScroll/InfiniteScroll';
import EmptyState from '@/components/contentDisplay/emptyState/EmptyState';
import ProfileCard from '@/features/profile/components/profileCard/ProfileCard';
import useAnnotationLibraries from '@/features/cards/lib/queries/useAnnotationLibraries';

interface Props {
  url: string;
  exact: string;
}

export default function AnnotationAddedByContainer(props: Props) {
  const { data, fetchNextPage, hasNextPage, isFetchingNextPage, isPending } =
    useAnnotationLibraries({ url: props.url, exact: props.exact });

  const allLibraries = data.pages.flatMap((page) => page.libraries ?? []);

  if (allLibraries.length === 0) {
    return (
      <EmptyState
        message="No one has added this passage to their library yet"
        icon={LuLibrary}
      />
    );
  }

  return (
    <InfiniteScroll
      dataLength={allLibraries.length}
      hasMore={!!hasNextPage}
      isInitialLoading={isPending}
      isLoading={isFetchingNextPage}
      loadMore={fetchNextPage}
    >
      <Stack gap="xs">
        {allLibraries.map((item) => (
          <ProfileCard
            key={item.card.id}
            profile={item.user}
            addedAt={item.card.createdAt}
          />
        ))}
      </Stack>
    </InfiniteScroll>
  );
}
