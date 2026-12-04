import { useQuery } from '@tanstack/react-query';
import type { AnnotationView } from '@semble/types';
import { cardKeys } from '@/features/cards/lib/cardKeys';
import { getAnnotationsForUrl } from '@/features/cards/lib/dal';

const PAGE_SIZE = 100;

async function getAllAnnotationsForUrl(url: string) {
  const annotations: AnnotationView[] = [];
  for (let page = 1; ; page++) {
    const response = await getAnnotationsForUrl(url, {
      page,
      limit: PAGE_SIZE,
    });
    annotations.push(...response.annotations);
    if (!response.pagination.hasMore) return annotations;
  }
}

/** Every annotated passage on a page, across all pages */
export default function useReaderAnnotations(props: {
  url: string;
  enabled: boolean;
}) {
  return useQuery({
    queryKey: cardKeys.annotationsForUrlAll(props.url),
    queryFn: () => getAllAnnotationsForUrl(props.url),
    enabled: props.enabled,
  });
}
