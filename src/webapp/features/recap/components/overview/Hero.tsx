import { Group, Stack, Text, Title } from '@mantine/core';
import { TbArrowRight } from 'react-icons/tb';
import Link from 'next/link';
import { LinkButton } from '@/components/link/MantineLink';
import { getRecapStoryHref, RECAP_PATH } from '../../lib/recapLinks';
import { getSubject } from '../../lib/recapText';
import type { RecapPartProps } from '../../lib/recapView';
import RecapShare from '../recapShare/RecapShare';
import RecapYear from '../recapYear/RecapYear';
import shellClasses from '../recapShell/RecapShell.module.css';
import classes from './Overview.module.css';
import Thread from './Thread';

export default function Hero(props: RecapPartProps & { thread?: boolean }) {
  const profile = props.recap.profile;
  const storyHref = getRecapStoryHref(profile.handle);

  return (
    <Stack component="header" gap="lg" align="center" className={classes.hero}>
      {!props.isOwner && (
        <Link href={RECAP_PATH} className={classes.eyebrow}>
          See your own 2026 recap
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

      <Group gap="xs" justify="center">
        <LinkButton href={storyHref} size="md" className={shellClasses.press}>
          {props.isOwner ? 'Replay the story' : 'Play the story'}
        </LinkButton>
        <RecapShare {...props} size="md" />
      </Group>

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
