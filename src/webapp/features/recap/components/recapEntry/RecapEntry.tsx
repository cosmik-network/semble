'use client';

import { useEffect } from 'react';
import { Center, Group, Stack, Text, Title } from '@mantine/core';
import { useRouter } from 'next/navigation';
import { LinkButton } from '@/components/link/MantineLink';
import { useAuth } from '@/hooks/useAuth';
import { getLoginPathWithRedirect } from '@/lib/auth/redirect';
import {
  getRecapStoryHref,
  NETWORK_RECAP_PATH,
  RECAP_PATH,
} from '../../lib/recapLinks';
import RecapLoader from '../recapLoader/RecapLoader';
import overviewClasses from '../overview/Overview.module.css';
import RecapShell from '../recapShell/RecapShell';
import shellClasses from '../recapShell/RecapShell.module.css';

/**
 * Shown when the server found no verified session: either a guest, or someone
 * whose token only the client can refresh. The latter go on to their story.
 */
export default function RecapEntry() {
  const router = useRouter();
  const { user, isLoading } = useAuth();
  const handle = user?.handle;

  useEffect(() => {
    if (handle) router.replace(getRecapStoryHref(handle));
  }, [handle, router]);

  return (
    <RecapShell>
      <Center flex={1} p="md">
        {isLoading || handle ? (
          <RecapLoader label="Finding your recap…" />
        ) : (
          <Stack align="center" gap="xl" maw={480}>
            <Stack align="center" gap="xs">
              <Title order={1} className={overviewClasses.heroTitle}>
                Your <span className={overviewClasses.year}>2026</span> on
                Semble
              </Title>
              <Text
                fw={500}
                fz="lg"
                c="dimmed"
                ta="center"
                maw={360}
                style={{ textWrap: 'balance' }}
              >
                Log in to see what you saved, connected and found first this
                year.
              </Text>
            </Stack>
            <Group justify="center" gap="xs">
              <LinkButton
                size="md"
                href={getLoginPathWithRedirect(RECAP_PATH)}
                className={shellClasses.press}
              >
                Log in
              </LinkButton>
              <LinkButton
                size="md"
                href={NETWORK_RECAP_PATH}
                variant="default"
                className={shellClasses.press}
              >
                See the network recap
              </LinkButton>
            </Group>
          </Stack>
        )}
      </Center>
    </RecapShell>
  );
}
