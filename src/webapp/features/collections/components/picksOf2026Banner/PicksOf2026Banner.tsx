'use client';

import { Card, Group, Stack, Text } from '@mantine/core';
import { LinkButton } from '@/components/link/MantineLink';
import { useAuth } from '@/hooks/useAuth';
import { SUBTITLE_COLOR } from '@/features/onboarding/components/homeOnboardingBanner/HomeOnboardingBannerCard';
import RecapGlow from '@/features/recap/components/recapGlow/RecapGlow';
import { PICKS_OF_2026_ACTIVITY_PATH } from '../../lib/picksOf2026';
import PicksOf2026CreateButton from '../picksOf2026CreateButton/PicksOf2026CreateButton';
import useMyPicksOf2026Collection from '../../lib/queries/useMyPicksOf2026Collection';
import classes from './PicksOf2026Banner.module.css';

interface Props {
  /** Held back until we know, so it never flashes for someone who has one */
  hideIfMine?: boolean;
}

export default function PicksOf2026Banner(props: Props) {
  const { isAuthenticated } = useAuth();
  const { data: mine, isPending } = useMyPicksOf2026Collection();

  if (props.hideIfMine && isAuthenticated && (isPending || mine)) return null;

  return (
    <Card
      withBorder
      radius="lg"
      p={{ base: 'md', sm: 'lg' }}
      pos="relative"
      className={classes.root}
    >
      <RecapGlow tone="violet" />
      <Group
        justify="space-between"
        align="flex-end"
        wrap="wrap"
        gap="md"
        pos="relative"
      >
        <Stack gap="xxs" miw={0} flex="999 0 auto">
          <Text fw={700} fz="lg" c="bright">
            Your picks of{' '}
            <Text span inherit c="violet" fw={800}>
              2026
            </Text>
          </Text>
          <Text fz="sm" fw={600} c={SUBTITLE_COLOR}>
            The links that stuck with you this year
          </Text>
        </Stack>

        <Group gap="xs">
          <PicksOf2026CreateButton label="Make yours" />
          <LinkButton href={PICKS_OF_2026_ACTIVITY_PATH} variant="default">
            See all
          </LinkButton>
        </Group>
      </Group>
    </Card>
  );
}
