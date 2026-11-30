'use client';

import useAnnotationNotes from '@/features/cards/lib/queries/useAnnotationNotes';
import InfiniteScroll from '@/components/contentDisplay/infiniteScroll/InfiniteScroll';
import { Grid } from '@mantine/core';
import ErrorState from '@/components/contentDisplay/errorState/ErrorState';
import NoteCard from '@/features/notes/components/noteCard/NoteCard';
import EmptyState from '@/components/contentDisplay/emptyState/EmptyState';
import { FaRegNoteSticky } from 'react-icons/fa6';
import { useNavbarContext } from '@/providers/navbar';

interface Props {
  url: string;
  /** Exact text of the annotation's TextQuoteSelector */
  exact: string;
}

export default function AnnotationNotesContainer(props: Props) {
  const { desktopOpened } = useNavbarContext();

  const {
    data,
    error,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
    isPending,
  } = useAnnotationNotes({ url: props.url, exact: props.exact });

  const allNotes = data?.pages.flatMap((page) => page.notes ?? []) ?? [];

  if (error) {
    return <ErrorState message="Could not load notes" />;
  }

  if (allNotes.length === 0) {
    return <EmptyState message="No notes" icon={FaRegNoteSticky} />;
  }

  return (
    <InfiniteScroll
      dataLength={allNotes.length}
      hasMore={!!hasNextPage}
      isInitialLoading={isPending}
      isLoading={isFetchingNextPage}
      loadMore={fetchNextPage}
    >
      <Grid gap="xs">
        {allNotes.map((note) => (
          <Grid.Col
            key={note.id}
            span={{
              base: 12,
              xs: desktopOpened ? 12 : 6,
              sm: desktopOpened ? 6 : 4,
              lg: 4,
            }}
          >
            <NoteCard
              id={note.id}
              author={note.author}
              createdAt={note.createdAt}
              note={note.note}
            />
          </Grid.Col>
        ))}
      </Grid>
    </InfiniteScroll>
  );
}
