'use client';

import { Button, Center, Stack, Text, Title } from '@mantine/core';
import RecapShell from '@/features/recap/components/recapShell/RecapShell';

interface Props {
  error: unknown;
  retry: () => void;
}

export default function Error(props: Props) {
  return (
    <RecapShell>
      <Center flex={1} p="md">
        <Stack align="center">
          <Title order={1}>This recap didn’t load</Title>
          <Text c="dimmed" ta="center" maw={320}>
            Adding up a whole year can take a moment. Try again.
          </Text>
          <Button onClick={props.retry}>Try again</Button>
        </Stack>
      </Center>
    </RecapShell>
  );
}
