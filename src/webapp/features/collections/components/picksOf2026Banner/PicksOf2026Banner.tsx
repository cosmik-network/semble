'use client';

import { useState } from 'react';
import { ActionIcon, Card, Group, Stack, Text } from '@mantine/core';
import { notifications } from '@mantine/notifications';
import { IoMdClose } from 'react-icons/io';
import { LinkAnchor, LinkButton } from '@/components/link/MantineLink';
import { useAuth } from '@/hooks/useAuth';
import RecapGlow from '@/features/recap/components/recapGlow/RecapGlow';
import {
  PICKS_OF_2026_DISMISSED_COOKIE,
  PICKS_OF_2026_PATH,
} from '../../lib/picksOf2026';
import PicksOf2026AddLinkButton from '../picksOf2026AddLinkButton/PicksOf2026AddLinkButton';
import PicksOf2026CreateButton from '../picksOf2026CreateButton/PicksOf2026CreateButton';
import PicksOf2026Year from '../picksOf2026Year/PicksOf2026Year';
import useMyPicksOf2026Collection from '../../lib/queries/useMyPicksOf2026Collection';
import classes from './PicksOf2026Banner.module.css';

const ONE_YEAR = 60 * 60 * 24 * 365;
const EXPLORE_NOTE_ID = 'picks-of-2026-on-explore';

function showExploreNote() {
  notifications.show({
    id: EXPLORE_NOTE_ID,
    message: (
      <>
        Picks of 2026 are still on{' '}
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
  /**
   * Hidden once theirs has a link in it. Held back until we know, so it never
   * flashes for them
   */
  hideIfMine?: boolean;
  dismissible?: boolean;
}

export default function PicksOf2026Banner(props: Props) {
  const [dismissed, setDismissed] = useState(false);
  const { isAuthenticated } = useAuth();
  const { data: mine, isPending } = useMyPicksOf2026Collection();

  const emptyPicks = mine?.cardCount === 0 ? mine : undefined;

  if (dismissed) return null;

  if (
    props.hideIfMine &&
    isAuthenticated &&
    (isPending || (mine && !emptyPicks))
  )
    return null;

  const dismiss = () => {
    // A cookie, not localStorage, so the server can leave it out with no flash
    document.cookie = `${PICKS_OF_2026_DISMISSED_COOKIE}=1; path=/; max-age=${ONE_YEAR}; samesite=lax`;
    setDismissed(true);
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
      <RecapGlow tone="violet" />
      <Group
        justify="space-between"
        align="flex-end"
        wrap="wrap"
        gap="md"
        pos="relative"
      >
        <Stack gap="xxs" miw={0} flex="999 1 auto">
          <Text fw={700} fz="lg" c="bright">
            Your Picks of <PicksOf2026Year />
          </Text>
          <Text
            fz="sm"
            fw={600}
            c="light-dark(var(--mantine-color-violet-9), var(--mantine-color-violet-1))"
          >
            {emptyPicks
              ? 'Add a link, and they show up with everyone else’s'
              : 'The links that stuck with you this year'}
          </Text>
        </Stack>

        <Group gap="xs">
          {emptyPicks ? (
            <PicksOf2026AddLinkButton collection={emptyPicks} />
          ) : (
            <PicksOf2026CreateButton label="Make yours" />
          )}
          <LinkButton href={PICKS_OF_2026_PATH} variant="default">
            See all
          </LinkButton>
        </Group>
      </Group>

      {props.dismissible && (
        <ActionIcon
          variant="subtle"
          color="gray"
          radius="md"
          aria-label="Dismiss Picks of 2026 banner"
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
