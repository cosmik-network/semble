import { useMatches } from '@mantine/core';
import { LinkAvatar } from '@/components/link/MantineLink';
import { formatCount, getRecapName } from '../../../lib/recapText';
import type { RecapPartProps } from '../../../lib/recapView';
import {
  getPeopleCopy,
  getPeopleUnit,
  type PeopleSlideId,
} from '../../../lib/storyCopy';
import RankedRows from '../../rankedRows/RankedRows';
import SlideFrame from '../slideFrame/SlideFrame';
import PairAvatars from './PairAvatars';

interface Props extends RecapPartProps {
  id: PeopleSlideId;
}

export default function PersonSlide(props: Props) {
  const avatarSize = useMatches({ base: 32, md: 40 });
  const [top, ...rest] = props.recap[props.id];
  if (!top) return null;

  return (
    <SlideFrame
      person
      {...getPeopleCopy(props.id, props, top)}
      media={
        props.id === 'overlap' ? (
          <PairAvatars people={[props.recap.profile, top.profile]} />
        ) : (
          <LinkAvatar
            href={`/profile/${top.profile.handle}`}
            src={top.profile.avatarUrl}
            alt={`${getRecapName(top.profile)}’s profile`}
            size={96}
            radius="lg"
          />
        )
      }
    >
      {rest.length > 0 && (
        <RankedRows
          avatarSize={avatarSize}
          rows={rest.map((person, index) => ({
            rank: String(index + 2),
            key: person.profile.id,
            href: `/profile/${person.profile.handle}`,
            avatarUrl: person.profile.avatarUrl,
            name: getRecapName(person.profile),
            count: `${formatCount(person.count)} ${getPeopleUnit(props.id, person.count)}`,
          }))}
        />
      )}
    </SlideFrame>
  );
}
