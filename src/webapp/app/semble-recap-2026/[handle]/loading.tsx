import { Center } from '@mantine/core';
import RecapLoader from '@/features/recap/components/recapLoader/RecapLoader';
import RecapShell from '@/features/recap/components/recapShell/RecapShell';

export default function Loading() {
  return (
    <RecapShell fixed>
      <Center flex={1} p="md">
        <RecapLoader label="Gathering the year’s best…" />
      </Center>
    </RecapShell>
  );
}
