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
    cardType,
  });

  const shownItems = data?.pages.flatMap((page) => page.results ?? []) ?? [];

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
              <CardFilters.CardTypeSelect />
              <CardFilters.TypeFilter />
            </CardFilters.Root>
          </Group>
          <Text c={'gray'} fw={600}>
            {[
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
            <CardFilters.CardTypeSelect />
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
