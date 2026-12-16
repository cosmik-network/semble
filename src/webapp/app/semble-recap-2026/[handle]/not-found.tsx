import { Center, Stack, Text, Title } from '@mantine/core';
import { LinkButton } from '@/components/link/MantineLink';
import RecapShell from '@/features/recap/components/recapShell/RecapShell';
import { RECAP_PATH } from '@/features/recap/lib/recapLinks';

export default function NotFound() {
  return (
    <RecapShell>
      <Center flex={1} p="md">
        <Stack align="center">
          <Title order={1}>Recap not found</Title>
          <Text c="dimmed" ta="center" maw={320}>
            The handle may have changed, or the account no longer exists.
          </Text>
          <LinkButton href={RECAP_PATH}>See your own recap</LinkButton>
        </Stack>
      </Center>
    </RecapShell>
  );
}
