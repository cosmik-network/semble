import { Group, Stack, Text, Title } from '@mantine/core';
import { TbArrowRight } from 'react-icons/tb';
import Link from 'next/link';
import { LinkButton } from '@/components/link/MantineLink';
import {
  getRecapStoryHref,
  NETWORK_RECAP_PATH,
  RECAP_PATH,
} from '../../lib/recapLinks';
import { getSubject } from '../../lib/recapText';
import type { RecapPartProps } from '../../lib/recapView';
import RecapShare from '../recapShare/RecapShare';
import RecapYear from '../recapYear/RecapYear';
import shellClasses from '../recapShell/RecapShell.module.css';
import classes from './Overview.module.css';
import Thread from './Thread';

interface Props extends RecapPartProps {
  thread?: boolean;
  /** Whether there are slides to play. */
  story: boolean;
  /** No activity at all in 2026: nothing to play or share. */
  empty: boolean;
}

function Empty(props: { isOwner: boolean }) {
  return (
    <Stack gap="lg" align="center">
      <Text fw={500} c="dimmed" ta="center" className={classes.lede}>
        Nothing saved, connected or followed in 2026.
        {props.isOwner && ' Next year’s yours.'}
      </Text>
      <LinkButton
        href={NETWORK_RECAP_PATH}
        size="md"
        className={shellClasses.press}
      >
        See the network recap
      </LinkButton>
    </Stack>
  );
}

export default function Hero(props: Props) {
  const profile = props.recap.profile;
  const storyHref = getRecapStoryHref(profile.handle);

  return (
    <Stack component="header" gap="lg" align="center" className={classes.hero}>
      {!props.isOwner && (
        <Link href={RECAP_PATH} className={classes.eyebrow}>
          See your own 2026 Recap
          <span className={classes.eyebrowArrow}>
            <TbArrowRight size={14} aria-hidden />
          </span>
        </Link>
      )}
      <Title
        order={1}
        className={`${classes.heroTitle} ${classes.heroTitleLarge}`}
      >
        <span>{getSubject(profile, props.isOwner).possessive}</span>{' '}
        <RecapYear avatarUrl={profile.avatarUrl} className={classes.heroYear} />{' '}
        <span>on Semble</span>
      </Title>

      {props.empty ? (
        <Empty isOwner={props.isOwner} />
      ) : (
        <Group gap="xs" justify="center">
          {props.story && (
            <LinkButton
              href={storyHref}
              size="md"
              className={shellClasses.press}
            >
              {props.isOwner ? 'Replay the story' : 'Play the story'}
            </LinkButton>
          )}
          <RecapShare recap={props.recap} isOwner={props.isOwner} size="md" />
        </Group>
      )}

      {props.recap.incomplete && (
        <Text c="dimmed" fw={500} ta="center" maw={340}>
          Some stats couldn’t load, so parts of this recap are missing. Check
          back later to see them all.
        </Text>
      )}

      {props.thread && <Thread />}
    </Stack>
  );
}
