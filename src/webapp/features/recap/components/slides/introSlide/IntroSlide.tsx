import { Avatar } from '@mantine/core';
import { getRecapName } from '../../../lib/recapText';
import type { RecapPartProps } from '../../../lib/recapView';
import { getIntroCopy } from '../../../lib/storyCopy';
import SlideFrame from '../slideFrame/SlideFrame';
import classes from './IntroSlide.module.css';

export default function IntroSlide(props: RecapPartProps) {
  const { profile } = props.recap;

  return (
    <div className={classes.root}>
      <SlideFrame
        cover
        display
        staged
        {...getIntroCopy(props)}
        media={
          <Avatar
            src={profile.avatarUrl}
            alt={getRecapName(profile)}
            size="clamp(5.75rem, 17.5svh, 9.5rem)"
            radius="xl"
            className={classes.avatar}
          />
        }
      />
    </div>
  );
}
