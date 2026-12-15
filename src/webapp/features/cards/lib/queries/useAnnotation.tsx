import { useQuery } from '@tanstack/react-query';
import { getAnnotation } from '../dal';
import { cardKeys } from '../cardKeys';

interface Props {
  /** The passage's stable content ID */
  cid: string;
  enabled?: boolean;
}

/** The passage's annotation view — entity-level counts, no session needed */
export default function useAnnotation(props: Props) {
  return useQuery({
    queryKey: cardKeys.annotation(props.cid),
    queryFn: () => getAnnotation(props.cid),
    enabled: props.enabled,
  });
}
