import { formatCount } from '../../../lib/recapText';
import type { RecapPartProps } from '../../../lib/recapView';
import { getCollectionsCopy } from '../../../lib/storyCopy';
import StoryCollections from '../../storyCollections/StoryCollections';
import SlideFrame from '../slideFrame/SlideFrame';

const getFollowers = (count: number) =>
  `${formatCount(count)} ${count === 1 ? 'follower' : 'followers'}`;

export default function CollectionsSlide(props: RecapPartProps) {
  const collections = props.recap.topCollections;
  const [top] = collections;
  if (!top) return null;

  return (
    <SlideFrame
      cover
      {...getCollectionsCopy(props, top)}
      action={<StoryCollections items={collections} getBadge={getFollowers} />}
    />
  );
}
