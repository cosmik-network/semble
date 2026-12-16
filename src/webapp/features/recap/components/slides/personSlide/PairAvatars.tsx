import type { GetProfileResponse } from '@/api-client';
import { LinkAvatar } from '@/components/link/MantineLink';
import { getRecapName } from '../../../lib/recapText';
import classes from './PairAvatars.module.css';

interface Props {
  /** In the headline's order. The second one lies on top. */
  people: [GetProfileResponse, GetProfileResponse];
}

export default function PairAvatars(props: Props) {
  return (
    <div className={classes.root}>
      {props.people.map((profile) => (
        <LinkAvatar
          key={profile.id}
          href={`/profile/${profile.handle}`}
          src={profile.avatarUrl}
          alt={`${getRecapName(profile)}’s profile`}
          size={96}
          radius="lg"
          classNames={{
            root: classes.avatar,
            image: classes.picture,
            placeholder: classes.picture,
          }}
        />
      ))}
    </div>
  );
}
