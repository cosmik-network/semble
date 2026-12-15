import type { CSSProperties } from 'react';
import type { Archetype } from '../../../lib/archetypes';
import { ARCHETYPE_COLORS } from './archetypeColors';
import classes from './ArchetypeTint.module.css';

/** The archetype's color, rising over the sky. It goes in the shell and not in
    the slide, so it also reaches behind the header and the buttons. */
export default function ArchetypeTint(props: { archetype: Archetype }) {
  const { color } = ARCHETYPE_COLORS[props.archetype];

  return (
    <div
      className={classes.root}
      style={
        {
          '--tint-light': `var(--mantine-color-${color}-2)`,
          '--tint-dark': `var(--mantine-color-${color}-9)`,
        } as CSSProperties
      }
    />
  );
}
