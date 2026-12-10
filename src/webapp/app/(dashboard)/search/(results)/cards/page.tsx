import CardSearchResultsContainer from '@/features/search/containers/cardSearchResultsContainer/CardSearchResultsContainer';
import CardSearchResultsContainerSkeleton from '@/features/search/containers/cardSearchResultsContainer/Skeleton.CardSearchresultsContainerSkeleton';
import { UrlType } from '@semble/types';
import { Suspense } from 'react';
import type { CardTypeFilter } from '@/features/search/lib/useSearchFilterParams';

interface Props {
  searchParams: Promise<{
    query: string;
    handle?: string;
    urlType?: UrlType;
    cardType?: CardTypeFilter;
  }>;
}

export default async function Page(props: Props) {
  const { query, handle, cardType, ...rest } = await props.searchParams;
  const urlType = cardType === 'ANNOTATION' ? undefined : rest.urlType;

  return (
    <Suspense
      fallback={<CardSearchResultsContainerSkeleton />}
      key={`${query}|${handle ?? ''}|${urlType ?? ''}|${cardType ?? ''}`}
    >
      <CardSearchResultsContainer
        query={query}
        handle={handle}
        urlType={urlType}
        cardType={cardType}
      />
    </Suspense>
  );
}
