'use client';

import { Card, Group, Stack, Text } from '@mantine/core';
import { LinkButton } from '@/components/link/MantineLink';
import { SUBTITLE_COLOR } from '@/features/onboarding/components/homeOnboardingBanner/HomeOnboardingBannerCard';
import RecapGlow from '@/features/recap/components/recapGlow/RecapGlow';
import { PICKS_OF_2026_PATH } from '../../lib/picksOf2026';
import PicksOf2026CreateButton from '../picksOf2026CreateButton/PicksOf2026CreateButton';
import classes from './PicksOf2026Banner.module.css';

export default function PicksOf2026Banner() {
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
          <LinkButton href={PICKS_OF_2026_PATH} variant="default">
            See all
          </LinkButton>
        </Group>
      </Group>
    </Card>
  );
}
