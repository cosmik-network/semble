'use client';

import useSimilarCards from '@/features/semble/lib/queries/useSimilarCards';
import InfiniteScroll from '@/components/contentDisplay/infiniteScroll/InfiniteScroll';
import { Grid, Group, Stack } from '@mantine/core';
import SimilarUrlCard from '@/features/semble/components/similarUrlCard/SimilarUrlCard';
import AnnotationCard from '@/features/cards/components/annotationCard/AnnotationCard';
import EmptyState from '@/components/contentDisplay/emptyState/EmptyState';
import { BiLink } from 'react-icons/bi';
import { CardFilters } from '@/features/cards/components/cardFilters/CardFilters';
import { useSearchParams, usePathname } from 'next/navigation';
import { UrlType } from '@semble/types';
import { CardSaveSource } from '@/features/analytics/types';
import { useRef } from 'react';
import useListDepth from '@/features/analytics/useListDepth';
import { ListDepth } from '@/features/analytics/pageVisit';
import { trackSembleListDepth } from '@/features/semble/lib/analytics';
import { trackCollectionListDepth } from '@/features/collections/lib/analytics';

/** The page visit that list depth is reported against */
type DepthVisit =
  | { page: 'semble_page'; url: string }
  | { page: 'collection_page'; rkey: string };

function reportDepth(visit: DepthVisit, depth: ListDepth) {
  if (visit.page === 'semble_page') {
    trackSembleListDepth(visit.url, 'similar', depth);
  } else {
    trackCollectionListDepth(visit.rkey, 'similar', depth);
  }
}

interface Props {
  url: string;
  semblePageUrl?: string;
  depthVisit?: DepthVisit;
}

export default function SimilarCardsContainer(props: Props) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const cardTypeParam = searchParams.get('cardType');
  const cardType =
    cardTypeParam === 'URL' || cardTypeParam === 'ANNOTATION'
      ? cardTypeParam
      : undefined;
  // Annotations carry no url_type, so the list can't filter them by it
  const selectedUrlType =
    cardType === 'ANNOTATION'
      ? undefined
      : ((searchParams.get('type') as UrlType | null) ?? undefined);

  const { data, fetchNextPage, hasNextPage, isFetchingNextPage, isPending } =
    useSimilarCards({
      url: props.url,
      urlType: selectedUrlType,
      cardType,
    });

  const shownItems = data?.pages.flatMap((page) => page.results ?? []) ?? [];

  const { depthVisit } = props;
  const listRef = useRef<HTMLDivElement>(null);

  useListDepth({
    containerRef: listRef,
    itemsLoaded: shownItems.length,
    pagesLoaded: data?.pages.length ?? 0,
    hasMore: !!hasNextPage,
    urlType: selectedUrlType ?? undefined,
    onReport: depthVisit && ((depth) => reportDepth(depthVisit, depth)),
  });

  return (
    <Stack gap={'xs'} align="center">
      <Group justify="space-between" w={'100%'} maw={600}>
        <CardFilters.Root>
          <CardFilters.CardTypeSelect />
          <CardFilters.TypeFilter />
          <CardFilters.ViewToggle />
        </CardFilters.Root>
      </Group>
      <InfiniteScroll
        dataLength={shownItems.length}
        hasMore={!!hasNextPage}
        isInitialLoading={isPending}
        isLoading={isFetchingNextPage}
        loadMore={fetchNextPage}
      >
        {shownItems.length === 0 ? (
          <EmptyState
            message={[
              'No similar',
              selectedUrlType,
              cardType === 'ANNOTATION'
                ? 'annotation'
                : cardType === 'URL'
                  ? 'link'
                  : null,
              'cards found',
            ]
              .filter(Boolean)
              .join(' ')}
            icon={BiLink}
          />
        ) : (
          <Grid ref={listRef} gap="sm" mx={'auto'} maw={600} w={'100%'}>
            {shownItems.map((item, index) =>
              item.cardType === 'ANNOTATION' ? (
                <Grid.Col
                  key={item.id}
                  data-analytics-position={index + 1}
                  span={12}
                  style={{
                    contentVisibility: 'auto',
                    containIntrinsicSize: 'auto 300px',
                  }}
                >
                  <AnnotationCard
                    annotation={item}
                    linkToAnnotation
                    showAuthor
                    showActions
                    analyticsContext={{
                      saveSource: CardSaveSource.SIMILAR_CARDS,
                      activeFilters: {
                        urlType: selectedUrlType,
                      },
                      pagePath: pathname,
                      listPosition: index + 1,
                    }}
                  />
                </Grid.Col>
              ) : (
                <Grid.Col
                  key={item.url}
                  data-analytics-position={index + 1}
                  data-analytics-url-type={selectedUrlType ?? undefined}
                  span={12}
                  style={{
                    contentVisibility: 'auto',
                    containIntrinsicSize: 'auto 300px',
                  }}
                >
                  <SimilarUrlCard
                    urlView={item}
                    semblePageUrl={props.semblePageUrl}
                    analyticsContext={{
                      saveSource: CardSaveSource.SIMILAR_CARDS,
                      activeFilters: {
                        urlType: selectedUrlType,
                      },
                      pagePath: pathname,
                      listPosition: index + 1,
                    }}
                  />
                </Grid.Col>
              ),
            )}
          </Grid>
        )}
      </InfiniteScroll>
    </Stack>
  );
}
