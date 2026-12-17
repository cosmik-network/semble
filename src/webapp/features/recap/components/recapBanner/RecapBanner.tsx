'use client';

import { useState, type ReactNode } from 'react';
import { ActionIcon, Card, Group, Stack, Text } from '@mantine/core';
import { notifications } from '@mantine/notifications';
import { IoMdClose } from 'react-icons/io';
import { LinkAnchor } from '@/components/link/MantineLink';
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
const EXPLORE_NOTE_ID = 'recap-on-explore';

function showExploreNote() {
  notifications.show({
    id: EXPLORE_NOTE_ID,
    message: (
      <>
        The 2026 network recap is still on{' '}
        <LinkAnchor
          href="/explore"
          fw={600}
          c="blue"
          onClick={() => notifications.hide(EXPLORE_NOTE_ID)}
        >
          Explore
        </LinkAnchor>
      </>
    ),
    position: 'top-center',
    autoClose: 6000,
    withCloseButton: true,
  });
}

interface Props {
  title: ReactNode;
  description: string;
  href: string;
  cta: string;
  placement: RecapPromoPlacement;
  dismissible?: boolean;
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
    if (props.placement === 'home' || props.placement === 'home-network')
      showExploreNote();
  };

  return (
    <Card
      withBorder
      radius="lg"
      p={{ base: 'md', sm: 'lg' }}
      pos="relative"
      className={classes.root}
    >
      <OnboardingBackground variant="recapBanner" />
      <RecapGlow />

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

        <RecapCtaButton href={props.href} placement={props.placement}>
          {props.cta}
        </RecapCtaButton>
      </Group>

      {props.dismissible !== false && (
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
      )}
    </Card>
  );
}
