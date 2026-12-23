import { useQuery } from '@tanstack/react-query';
import { getCollectionPageByAtUri } from '../dal';
import { collectionKeys } from '../collectionKeys';

interface Props {
  handle: string;
  rkey: string;
  enabled?: boolean;
}

/** A collection's own details, for showing it without its cards */
export default function useCollectionPreview(props: Props) {
  return useQuery({
    queryKey: collectionKeys.preview(props.handle, props.rkey),
    queryFn: () =>
      getCollectionPageByAtUri({
        recordKey: props.rkey,
        handle: props.handle,
        params: { limit: 1 },
      }),
    enabled: props.enabled,
    // Callers show a plain link instead, sooner than retries would allow
    retry: false,
  });
}
