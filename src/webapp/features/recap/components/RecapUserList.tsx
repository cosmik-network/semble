import { Badge, SimpleGrid, Text } from '@mantine/core';
import ProfileCard from '@/features/profile/components/profileCard/ProfileCard';
import { getProfile } from '@/features/profile/lib/dal';
import type { GetProfileResponse } from '@/api-client';

interface Row {
  did: string;
  count: string | number;
  countLabel: string;
}

/**
 * Hydrates a recap user list (bare DIDs + counts) into ProfileCards.
 * Unresolvable DIDs (deleted accounts) are skipped rather than failing
 * the section. With `limit`, rows hydrate in batches just large enough to
 * backfill failures, so e.g. the top 3 shown are the top 3 that resolve.
 */
export default async function RecapUserList({
  rows,
  limit,
}: {
  rows: Row[];
  limit?: number;
}) {
  const items: { row: Row; profile: GetProfileResponse }[] = [];
  const pending = [...rows];
  const max = limit ?? rows.length;

  while (items.length < max && pending.length > 0) {
    const batch = pending.splice(0, max - items.length);
    const entries = await Promise.all(
      batch.map((row) =>
        getProfile(row.did)
          .then((profile) => ({ row, profile }))
          .catch(() => null),
      ),
    );
    items.push(
      ...entries.filter(
        (entry): entry is { row: Row; profile: GetProfileResponse } =>
          entry !== null,
      ),
    );
  }

  if (items.length === 0) {
    return <Text c="dimmed">Nothing here yet.</Text>;
  }

  return (
    <SimpleGrid
      cols={{ base: 1, xs: 2, lg: 3 }}
      spacing="sm"
      component="ul"
      style={{ listStyle: 'none' }}
    >
      {items.map(({ row, profile }) => (
        <li key={row.did}>
          <ProfileCard profile={profile}>
            <Badge variant="light" color="green" radius="md">
              {row.count} {row.countLabel}
            </Badge>
          </ProfileCard>
        </li>
      ))}
    </SimpleGrid>
  );
}
