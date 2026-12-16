'use client';

import { useState, type ReactNode } from 'react';
import { ActionIcon, Card, Group, Stack, Text } from '@mantine/core';
import { IoMdClose } from 'react-icons/io';
import { SUBTITLE_COLOR } from '@/features/onboarding/components/homeOnboardingBanner/HomeOnboardingBannerCard';
import OnboardingBackground from '@/features/onboarding/components/onboardingBackground/OnboardingBackground';
import {
  getRecapDismissedCookie,
  type RecapPromoPlacement,
} from '../../lib/recapPromo';
import RecapGlow from '../recapGlow/RecapGlow';
import RecapCtaButton from './RecapCtaButton';
import classes from './RecapBanner.module.css';

const ONE_YEAR = 60 * 60 * 24 * 365;

interface Props {
  title: ReactNode;
  description: string;
  href: string;
  cta: string;
  placement: RecapPromoPlacement;
  layout?: 'compact' | 'feature';
}

export function RecapYear() {
  return <span className={classes.year}>2026</span>;
}

export default function RecapBanner(props: Props) {
  const [dismissed, setDismissed] = useState(false);

  if (dismissed) return null;

  const dismiss = () => {
    // A cookie, not localStorage, so the server can leave it out with no flash
    document.cookie = `${getRecapDismissedCookie(props.placement)}=1; path=/; max-age=${ONE_YEAR}; samesite=lax`;
    setDismissed(true);
  };

  return (
    <Card
      withBorder
      radius="lg"
      p={
        props.layout === 'feature'
          ? { base: 'lg', sm: 'xl' }
          : { base: 'md', sm: 'lg' }
      }
      pos="relative"
      className={classes.root}
    >
      <OnboardingBackground variant="recapBanner" />
      <RecapGlow />

      {props.layout === 'feature' ? (
        <Stack gap="lg" align="flex-start" maw={460} pos="relative">
          <Stack gap="xs">
            <Text fw={700} fz={{ base: 'h3', sm: 'h2' }} lh={1.15} c="bright">
              {props.title}
            </Text>
            <Text fw={600} c={SUBTITLE_COLOR} style={{ textWrap: 'pretty' }}>
              {props.description}
            </Text>
          </Stack>
          <RecapCtaButton href={props.href} placement={props.placement}>
            {props.cta}
          </RecapCtaButton>
        </Stack>
      ) : (
        <Group
          justify="space-between"
          align="flex-end"
          wrap="wrap"
          gap="md"
          pos="relative"
        >
          <Stack gap="xxs" miw={0} flex="999 0 auto">
            <Text fw={700} fz="lg" c="bright">
              {props.title}
            </Text>

            <Text fz="sm" fw={600} c={SUBTITLE_COLOR}>
              {props.description}
            </Text>
          </Stack>

          <RecapCtaButton
            href={props.href}
            placement={props.placement}
            flex="1 0 auto"
          >
            {props.cta}
          </RecapCtaButton>
        </Group>
      )}

      <ActionIcon
        variant="subtle"
        color="gray"
        radius="md"
        aria-label="Dismiss recap banner"
        onClick={dismiss}
        pos="absolute"
        top={8}
        right={8}
      >
        <IoMdClose size={18} />
      </ActionIcon>
    </Card>
  );
}
