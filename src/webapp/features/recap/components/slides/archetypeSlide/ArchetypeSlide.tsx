import type { CSSProperties } from 'react';
import { Avatar } from '@mantine/core';
import type { RecapPartProps } from '../../../lib/recapView';
import { getArchetypeCopy } from '../../../lib/storyCopy';
import SlideFrame from '../slideFrame/SlideFrame';
import { ARCHETYPE_COLORS } from './archetypeColors';
import classes from './ArchetypeSlide.module.css';

export default function ArchetypeSlide(props: RecapPartProps) {
  const { archetype, profile } = props.recap;
  if (!archetype) return null;
  const { color, deep } = ARCHETYPE_COLORS[archetype];

  return (
    <div
      className={classes.root}
      style={
        {
          '--text-light': deep,
          '--text-dark': `var(--mantine-color-${color}-2)`,
        } as CSSProperties
      }
    >
      <SlideFrame
        cover
        display
        staged
        {...getArchetypeCopy(archetype, props)}
        media={
          // The headline has the name
          <Avatar
            src={profile.avatarUrl}
            alt=""
            size="clamp(6.5rem, 20svh, 11rem)"
            radius="xl"
            className={classes.avatar}
          />
        }
      />
    </div>
  );
}
