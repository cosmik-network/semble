import { useSuspenseInfiniteQuery } from '@tanstack/react-query';
import { getSimilarCardsForUrl } from '../dal';
import { sembleKeys } from '../sembleKeys';
import { UrlType } from '@semble/types';

interface Props {
  url: string;
  limit?: number;
  threshold?: number;
  urlType?: UrlType;
  cardType?: 'URL' | 'ANNOTATION';
}

export default function useSimilarCards(props: Props) {
  const limit = props?.limit ?? 16;

  const similarCards = useSuspenseInfiniteQuery({
    queryKey: sembleKeys.similarCardsInfinite(
      props.url,
      props.limit,
      props.urlType,
      props.cardType,
    ),
    initialPageParam: 1,
    queryFn: ({ pageParam = 1 }) => {
      return getSimilarCardsForUrl(props.url, {
        page: pageParam,
        limit,
        ...(props.threshold && { threshold: props.threshold }),
        urlType: props.urlType,
        cardType: props.cardType,
      });
    },
    getNextPageParam: (lastPage) => {
      if (lastPage.pagination.hasMore) {
        return lastPage.pagination.currentPage + 1;
      }
      return undefined;
    },
  });

  return similarCards;
}
