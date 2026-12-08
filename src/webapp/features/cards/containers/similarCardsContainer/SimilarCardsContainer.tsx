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
  const selectedUrlType = searchParams.get('type') as UrlType;
  // Annotation cards filter as a card type, not a URL type
  const annotationOnly = searchParams.get('cardType') === 'ANNOTATION';

  const { data, fetchNextPage, hasNextPage, isFetchingNextPage, isPending } =
    useSimilarCards({
      url: props.url,
      urlType: selectedUrlType,
      // Without an explicit URL filter the server mixes in annotation hits that
      // the grid drops, leaving short or empty pages
      cardType: annotationOnly ? 'ANNOTATION' : 'URL',
    });

  // Without the annotation filter the grid renders URL cards only —
  // annotations surface via the filter or the search page
  const allSimilarUrls =
    data?.pages.flatMap((page) =>
      (page.results ?? []).filter(
        (result): result is Extract<typeof result, { cardType: 'URL' }> =>
          result.cardType === 'URL',
      ),
    ) ?? [];
  const allSimilarAnnotations =
    data?.pages.flatMap((page) =>
      (page.results ?? []).filter(
        (
          result,
        ): result is Extract<typeof result, { cardType: 'ANNOTATION' }> =>
          result.cardType === 'ANNOTATION',
      ),
    ) ?? [];

  const { depthVisit } = props;
  const listRef = useRef<HTMLDivElement>(null);

  // The annotation filter swaps the grid to annotation cards entirely
  const shownItems = annotationOnly ? allSimilarAnnotations : allSimilarUrls;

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
            message={`No similar ${annotationOnly ? 'annotation' : `${selectedUrlType ? `${selectedUrlType} ` : ''}cards`} found`}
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
