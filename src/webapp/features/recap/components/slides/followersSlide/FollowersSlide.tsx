import type { RecapPartProps } from '../../../lib/recapView';
import { getFollowersCopy } from '../../../lib/storyCopy';
import SlideFrame from '../slideFrame/SlideFrame';

export default function FollowersSlide(props: RecapPartProps) {
  return <SlideFrame cover display {...getFollowersCopy(props)} />;
}
