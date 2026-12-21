import { useQueries } from '@tanstack/react-query';
import { getProfile } from '@/features/profile/lib/dal';
import { profileKeys } from '@/features/profile/lib/profileKeys';
import type { AnnotationGroup } from '../annotationGroups';

const SHOWN = 2;

export default function useAnnotators(
  group: Pick<AnnotationGroup, 'annotatorIds' | 'annotatorCount'>,
  /** Lists the viewer first, as "You" */
  myId?: string,
) {
  const ids =
    myId && group.annotatorIds.includes(myId)
      ? [myId, ...group.annotatorIds.filter((id) => id !== myId)]
      : group.annotatorIds;
  const results = useQueries({
    queries: ids.slice(0, SHOWN).map((id) => ({
      queryKey: profileKeys.profile(id),
      queryFn: () => getProfile(id),
    })),
  });

  // Together, so the avatars don't shift as each one loads
  const people = results.some((result) => result.isPending)
    ? []
    : results.flatMap((result) => result.data ?? []);
  const more = people.length ? group.annotatorCount - people.length : 0;
  const names = people.map((user) =>
    user.id === myId ? 'You' : user.name || `@${user.handle}`,
  );
  const label =
    more > 0
      ? `${names.join(', ')} and ${more} ${more === 1 ? 'other' : 'others'}`
      : names.join(' and ');

  return { people, more, label };
}
