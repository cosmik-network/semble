'use client';

import useSemanticSearch from '@/features/search/lib/queries/useSemanticSearch';
import InfiniteScroll from '@/components/contentDisplay/infiniteScroll/InfiniteScroll';
import { Grid } from '@mantine/core';
import ErrorState from '@/components/contentDisplay/errorState/ErrorState';
import EmptyState from '@/components/contentDisplay/emptyState/EmptyState';
import { BiLink } from 'react-icons/bi';
import SimilarUrlCard from '@/features/semble/components/similarUrlCard/SimilarUrlCard';
import { CardSaveSource } from '@/features/analytics/types';

interface Props {
  /** The passage text — the semantic similarity query */
  exact: string;
}

/**
 * Similar links for an annotation: semantic search over the passage text,
 * where the URL semble page's equivalent tab searches for URLs similar to
 * the page.
 */
export default function AnnotationSimilarContainer(props: Props) {
  const {
    data,
    error,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
    isPending,
  } = useSemanticSearch({ query: props.exact });

  // Similar-links grid renders URL cards — annotation passages surface via
  // the main search page
  const allSimilarUrls =
    data?.pages.flatMap((page) =>
      (page.results ?? []).filter(
        (result): result is Extract<typeof result, { cardType: 'URL' }> =>
          result.cardType === 'URL',
      ),
    ) ?? [];

  if (error) {
    return <ErrorState message="Could not load similar links" />;
  }

  if (allSimilarUrls.length === 0) {
    return <EmptyState message="No similar links found" icon={BiLink} />;
  }

  return (
    <InfiniteScroll
      dataLength={allSimilarUrls.length}
      hasMore={!!hasNextPage}
      isInitialLoading={isPending}
      isLoading={isFetchingNextPage}
      loadMore={fetchNextPage}
    >
      <Grid gap="sm" mx={'auto'} maw={600} w={'100%'}>
        {allSimilarUrls.map((urlView, index) => (
          <Grid.Col
            key={urlView.url}
            data-analytics-position={index + 1}
            span={12}
            style={{
              contentVisibility: 'auto',
              containIntrinsicSize: 'auto 300px',
            }}
          >
            <SimilarUrlCard
              urlView={urlView}
              analyticsContext={{
                saveSource: CardSaveSource.SIMILAR_CARDS,
                pagePath: '/annotation',
                listPosition: index + 1,
              }}
            />
          </Grid.Col>
        ))}
      </Grid>
    </InfiniteScroll>
  );
}
