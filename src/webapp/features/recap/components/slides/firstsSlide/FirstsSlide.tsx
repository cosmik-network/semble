import type { RecapPartProps } from '../../../lib/recapView';
import { getFirstsCopy } from '../../../lib/storyCopy';
import SlideFrame from '../slideFrame/SlideFrame';
import AheadPicture from './AheadPicture';

export default function FirstsSlide(props: RecapPartProps) {
  return (
    <SlideFrame
      cover
      display
      {...getFirstsCopy(props)}
      media={<AheadPicture profile={props.recap.profile} />}
    />
  );
}
