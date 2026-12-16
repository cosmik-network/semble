import type { RecapPartProps } from '../../../lib/recapView';
import { getSavesCopy } from '../../../lib/storyCopy';
import SlideFrame from '../slideFrame/SlideFrame';

export default function SavesSlide(props: RecapPartProps) {
  return <SlideFrame cover display {...getSavesCopy(props)} />;
}
