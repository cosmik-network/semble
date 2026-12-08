'use client';

import { CardSortField, UrlType, isUrlCard } from '@semble/types';
import CardsContainerSkeleton from '../cardsContainer/Skeleton.CardsContainer';
import ErrorState from '@/components/contentDisplay/errorState/ErrorState';
import { Container, Divider, Grid, Stack } from '@mantine/core';
import EmptyState from '@/components/contentDisplay/emptyState/EmptyState';
import InfiniteScroll from '@/components/contentDisplay/infiniteScroll/InfiniteScroll';
import UrlCard from '../../components/urlCard/UrlCard';
import AnnotationCard from '../../components/annotationCard/AnnotationCard';
import useCards from '../../lib/queries/useCards';
import { useNavbarContext } from '@/providers/navbar';
import { FaRegNoteSticky } from 'react-icons/fa6';
import { Fragment } from 'react';
import { useSettings } from '@/providers/settings';
import { useSearchParams, usePathname } from 'next/navigation';
import { CardSaveSource } from '@/features/analytics/types';
import { getCardsSortParams } from '../../lib/utils';

interface Props {
  handle: string;
  query?: string;
}

export default function CardsContainerContent(props: Props) {
  const pathname = usePathname();
  const { desktopOpened } = useNavbarContext();
  const { settings } = useSettings();

  const searchParams = useSearchParams();
  const cardType = searchParams.get('cardType');
  // Annotations carry no url_type, so the list can't filter them by it
  const selectedUrlType =
    cardType === 'ANNOTATION'
      ? undefined
      : ((searchParams.get('type') as UrlType | null) ?? undefined);
  const cardTypeLabel =
    cardType === 'ANNOTATION' ? 'annotation' : cardType === 'URL' ? 'link' : '';
  const uncollected = searchParams.get('uncollected') === 'true';

  const sortBy =
    (searchParams.get('sort') as CardSortField) ?? CardSortField.UPDATED_AT;

  const {
    data,
    error,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
    isPending,
  } = useCards({
    didOrHandle: props.handle,
    sortBy: sortBy,
    sortOrder: getCardsSortParams(sortBy).sortOrder,
    urlType: selectedUrlType,
    uncollected,
    query: props.query,
    cardTypes:
      cardType === 'URL' || cardType === 'ANNOTATION'
        ? [cardType]
        : ['URL', 'ANNOTATION'],
  });

  const allCards = data?.pages.flatMap((page) => page.cards ?? []) ?? [];

  if (isPending) {
    return <CardsContainerSkeleton />;
  }

  if (error) {
    return (
      <Container p="xs" size="xl">
        <ErrorState message="Could not load cards" />
      </Container>
    );
  }

  if (allCards.length === 0) {
    return (
      <Container px="xs" py={'xl'} size="xl">
        <EmptyState
          message={
            props.query
              ? 'No results'
              : uncollected
                ? 'No unsorted cards'
                : ['No', selectedUrlType, cardTypeLabel, 'cards']
                    .filter(Boolean)
                    .join(' ')
          }
          icon={FaRegNoteSticky}
        />
      </Container>
    );
  }

  return (
    <InfiniteScroll
      dataLength={allCards.length}
      hasMore={!!hasNextPage}
      isInitialLoading={isPending}
      isLoading={isFetchingNextPage}
      loadMore={fetchNextPage}
    >
      <Grid gap={settings.cardView === 'list' ? 0 : 'xs'}>
        {allCards.map((card, index) => (
          <Fragment key={card.id}>
            {settings.cardView === 'list' && index > 0 && (
              <Grid.Col span={12}>
                <Divider />
              </Grid.Col>
            )}
            <Grid.Col
              span={{
                base: 12,
                xs: settings.cardView !== 'grid' ? 12 : desktopOpened ? 12 : 6,
                sm: settings.cardView !== 'grid' ? 12 : desktopOpened ? 6 : 4,
                md: settings.cardView !== 'grid' ? 12 : 4,
                lg: settings.cardView !== 'grid' ? 12 : 3,
              }}
            >
              {isUrlCard(card) ? (
                <UrlCard
                  id={card.id}
                  url={card.url}
                  uri={card.uri}
                  cardContent={card.cardContent}
                  note={card.note}
                  authorHandle={props.handle}
                  cardAuthor={card.author}
                  urlLibraryCount={card.urlLibraryCount}
                  urlIsInLibrary={card.urlInLibrary}
                  urlConnectionCount={card.urlConnectionCount ?? 0}
                  urlIsConnected={card.urlIsConnected}
                  viaCardId={card.id}
                  analyticsContext={{
                    saveSource: CardSaveSource.PROFILE,
                    activeFilters: {
                      urlType: selectedUrlType,
                      sort: sortBy,
                    },
                    pagePath: pathname,
                  }}
                />
              ) : (
                <AnnotationCard
                  annotation={card}
                  cardAuthor={card.author}
                  showAuthor
                  showActions
                  linkToAnnotation
                  analyticsContext={{
                    saveSource: CardSaveSource.PROFILE,
                    activeFilters: {
                      urlType: selectedUrlType,
                      sort: sortBy,
                    },
                    pagePath: pathname,
                  }}
                />
              )}
            </Grid.Col>
          </Fragment>
        ))}
      </Grid>
    </InfiniteScroll>
  );
}
