import { formatCount } from '../../../lib/recapText';
import type { RecapPartProps } from '../../../lib/recapView';
import { getCommunityCopy } from '../../../lib/storyCopy';
import StoryCollections from '../../storyCollections/StoryCollections';
import SlideFrame from '../slideFrame/SlideFrame';

const getCardsAdded = (count: number) =>
  `${formatCount(count)} ${count === 1 ? 'card' : 'cards'} added`;

export default function CommunitySlide(props: RecapPartProps) {
  const copy = getCommunityCopy(props);
  const collections = props.recap.contributedCollections;

  // Only a number to show, so it gets the page
  if (collections.length === 0) return <SlideFrame cover display {...copy} />;

  return (
    <SlideFrame
      cover
      {...copy}
      action={
        <StoryCollections
          items={collections}
          getBadge={getCardsAdded}
          showAuthor
        />
      }
    />
  );
}
