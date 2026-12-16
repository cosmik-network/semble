import type { GetCollectionPageResponse } from '@semble/types';
import type { GetProfileResponse } from '@/api-client';
import type { Recap } from './buildRecap';

export interface RecapPerson {
  profile: GetProfileResponse;
  count: number;
}

export interface RecapCollection {
  collection: GetCollectionPageResponse;
  count: number;
}

/** Everything the story and the overview render, with ids resolved. */
export interface RecapView extends Omit<
  Recap,
  | 'topCollections'
  | 'contributedCollections'
  | 'referredTo'
  | 'referredBy'
  | 'overlap'
> {
  profile: GetProfileResponse;
  topCollections: RecapCollection[];
  contributedCollections: RecapCollection[];
  referredTo: RecapPerson[];
  referredBy: RecapPerson[];
  overlap: RecapPerson[];
  // Passed down so client code doesn't bundle the network JSON
  network: { cardsSaved: number; usersFirstLinked: number };
}

export interface RecapPartProps {
  recap: RecapView;
  isOwner: boolean;
}
