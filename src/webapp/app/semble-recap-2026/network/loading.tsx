import { Center } from '@mantine/core';
import RecapLoader from '@/features/recap/components/recapLoader/RecapLoader';
import RecapShell from '@/features/recap/components/recapShell/RecapShell';

export default function Loading() {
  return (
    <RecapShell fixed>
      <Center flex={1} p="md">
        <RecapLoader label="Rounding up everyone’s highlights…" />
      </Center>
    </RecapShell>
  );
}
