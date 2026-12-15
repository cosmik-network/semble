import type { CSSProperties } from 'react';
import { Avatar, Badge, Stack, Text, Title } from '@mantine/core';
import { ARCHETYPES } from '../../lib/archetypes';
import { getRecapName } from '../../lib/recapText';
import type { RecapPartProps } from '../../lib/recapView';
import { ARCHETYPE_COLORS } from '../slides/archetypeSlide/archetypeColors';
import classes from './Overview.module.css';

/** The story's archetype slide, as a closing moment on the page */
export default function Archetype(props: RecapPartProps) {
  const archetype = props.recap.archetype;
  if (!archetype) return null;
  const details = ARCHETYPES[archetype];
  const { color, deep } = ARCHETYPE_COLORS[archetype];

  return (
    <Stack
      component="section"
      gap="lg"
      align="center"
      ta="center"
      className={classes.archetype}
      style={
        {
          '--ink-light': deep,
          '--ink-dark': `var(--mantine-color-${color}-2)`,
          '--tint-light': `var(--mantine-color-${color}-2)`,
          '--tint-dark': `var(--mantine-color-${color}-9)`,
        } as CSSProperties
      }
    >
      <Badge variant="default">Archetype</Badge>
      <Avatar
        src={props.recap.profile.avatarUrl}
        alt=""
        size={96}
        radius="xl"
        className={classes.avatar}
      />
      <Stack gap="sm" align="center">
        <Title order={2} className={classes.archetypeHeadline}>
          {props.isOwner
            ? `You’re ${details.article} `
            : `${getRecapName(props.recap.profile)} is ${details.article} `}
          <span className={classes.archetypeLabel}>{details.label}</span>
        </Title>
        <Text className={classes.archetypeSupport}>
          {props.isOwner ? details.description : details.visitorDescription}
        </Text>
      </Stack>
    </Stack>
  );
}
