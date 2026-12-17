import { Avatar } from '@mantine/core';
import { getRecapName } from '../../../lib/recapText';
import type { RecapPartProps } from '../../../lib/recapView';
import { PuffedFace, WobblyFace } from './ChaserFaces';
import SpeedLines from './SpeedLines';
import classes from './AheadPicture.module.css';

const CHASERS = [PuffedFace, WobblyFace];

interface Props {
  profile: RecapPartProps['recap']['profile'];
}

/** The owner racing ahead of two people who are nobody in particular. */
export default function AheadPicture(props: Props) {
  return (
    <div className={classes.root}>
      <div className={classes.others} aria-hidden>
        {CHASERS.map((Face, index) => (
          <div key={index} className={classes.other}>
            <SpeedLines />
            <Face />
          </div>
        ))}
      </div>
      <SpeedLines owner />
      <Avatar
        src={props.profile.avatarUrl}
        alt={getRecapName(props.profile)}
        size="var(--size)"
        radius="lg"
        className={classes.avatar}
      />
    </div>
  );
}
