'use client';

import { Box, Text } from '@mantine/core';
import { LinkButton } from '@/components/link/MantineLink';
import pillClasses from '@/features/feeds/components/picksFilter/PicksFilter.module.css';
import RecapGlow from '@/features/recap/components/recapGlow/RecapGlow';
import { useFeatureFlags } from '@/lib/clientFeatureFlags';
import { getRecordKey } from '@/lib/utils/atproto';
import { getCollectionHref } from '@/lib/utils/link';
import useUserPicksOf2026Collections from '../../lib/queries/useUserPicksOf2026Collections';

interface Props {
  handle: string;
}

/** Links to someone's picks, once they have a link in them */
export default function ProfilePicksOf2026Button(props: Props) {
  const { data: featureFlags } = useFeatureFlags();
  const { data } = useUserPicksOf2026Collections(
    featureFlags?.picksOf2026 ? props.handle : undefined,
  );
  const picks = data?.find((collection) => collection.cardCount > 0);

  if (!picks) return null;

  return (
    <LinkButton
      href={getCollectionHref(props.handle, getRecordKey(picks.uri!))}
      variant="default"
      radius="xl"
      className={pillClasses.pill}
    >
      <RecapGlow variant="pill" tone="violet" />
      <Box component="span" pos="relative">
        <Text span inherit c="violet" fw={800}>
          2026
        </Text>{' '}
        Picks
      </Box>
    </LinkButton>
  );
}
