'use client';

import { AppShellAside, Grid, Group, Stack, Text } from '@mantine/core';
import useSimilarCards from '../../lib/queries/useSimilarCards';
import ErrorState from '@/components/contentDisplay/errorState/ErrorState';
import InfiniteScroll from '@/components/contentDisplay/infiniteScroll/InfiniteScroll';
import SimilarUrlCard from '../../components/similarUrlCard/SimilarUrlCard';
import AnnotationCard from '@/features/cards/components/annotationCard/AnnotationCard';
import { useSearchParams } from 'next/navigation';
import { UrlType } from '@semble/types';
import { CardFilters } from '@/features/cards/components/cardFilters/CardFilters';

interface Props {
  url: string;
}

export default function SembleAside(props: Props) {
  const searchParams = useSearchParams();
  const selectedUrlType = searchParams.get('type') as UrlType;
  // Annotation cards filter as a card type, not a URL type
  const annotationOnly = searchParams.get('cardType') === 'ANNOTATION';

  const {
    data,
    error,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
    isPending,
  } = useSimilarCards({
    url: props.url,
    urlType: selectedUrlType,
    // Without an explicit URL filter the server mixes in annotation hits that
    // the list drops, leaving short or empty pages
    cardType: annotationOnly ? 'ANNOTATION' : 'URL',
  });

  // The annotation filter swaps the grid to annotation cards entirely
  const shownItems = annotationOnly
    ? (data?.pages.flatMap((page) =>
        (page.results ?? []).filter(
          (
            result,
          ): result is Extract<typeof result, { cardType: 'ANNOTATION' }> =>
            result.cardType === 'ANNOTATION',
        ),
      ) ?? [])
    : (data?.pages.flatMap((page) =>
        (page.results ?? []).filter(
          (result): result is Extract<typeof result, { cardType: 'URL' }> =>
            result.cardType === 'URL',
        ),
      ) ?? []);

  if (error) {
    return (
      <AppShellAside p={'sm'} style={{ overflow: 'scroll' }}>
        <Stack gap={'xs'}>
          <Text fz={'xl'} fw={600}>
            Similar cards
          </Text>
          <ErrorState message="Could not load similar cards" />
        </Stack>
      </AppShellAside>
    );
  }

  if (shownItems.length === 0) {
    return (
      <AppShellAside p={'sm'} style={{ overflow: 'scroll' }}>
        <Stack gap={'xs'}>
          <Group gap={'xs'} justify="space-between">
            <Text fz={'xl'} fw={600}>
              Similar cards
            </Text>
            <CardFilters.Root>
              <CardFilters.TypeFilter />
            </CardFilters.Root>
          </Group>
          <Text c={'gray'} fw={600}>
            No similar {annotationOnly ? 'annotation' : selectedUrlType} cards
            found
          </Text>
        </Stack>
      </AppShellAside>
    );
  }

  return (
    <AppShellAside p={'sm'} style={{ overflow: 'scroll' }}>
      <Stack gap={'xs'}>
        <Group gap={'xs'} justify="space-between">
          <Text fz={'xl'} fw={600}>
            Similar cards
          </Text>
          <CardFilters.Root>
            <CardFilters.TypeFilter />
          </CardFilters.Root>
        </Group>
        <InfiniteScroll
          dataLength={shownItems.length}
          hasMore={!!hasNextPage}
          isInitialLoading={isPending}
          isLoading={isFetchingNextPage}
          loadMore={fetchNextPage}
        >
          <Grid gap="xs" mx={'auto'} maw={'100%'}>
            {shownItems.map((item) =>
              item.cardType === 'ANNOTATION' ? (
                <Grid.Col key={item.id} span={12}>
                  <AnnotationCard
                    annotation={item}
                    linkToAnnotation
                    showAuthor
                    showActions
                  />
                </Grid.Col>
              ) : (
                <Grid.Col key={item.url} span={12}>
                  <SimilarUrlCard urlView={item} />
                </Grid.Col>
              ),
            )}
          </Grid>
        </InfiniteScroll>
      </Stack>
    </AppShellAside>
  );
}
