import {
  getRecapCollection,
  getRecapCollectionByAtUri,
} from '../lib/dal.server';
import { hydrateTop } from '../lib/hydrateTop';
import RecapCollectionGrid from './RecapCollectionGrid';

interface Row {
  /** Resolve by collection id... */
  collectionId?: string;
  /** ...or by author handle + record key (from a semble.so collection URL). */
  handle?: string;
  recordKey?: string;
  count: number;
  countLabel: string;
}

interface Props {
  rows: Row[];
  limit?: number;
}

/** Resolves collection ids (or handle/rkey pairs) + counts into a card grid. */
export default async function RecapCollectionList(props: Props) {
  const hydrated = await hydrateTop(
    props.rows,
    (row) =>
      row.collectionId
        ? getRecapCollection(row.collectionId)
        : getRecapCollectionByAtUri(row.handle!, row.recordKey!),
    props.limit,
  );

  return (
    <RecapCollectionGrid
      items={hydrated.map(({ row, item }) => ({
        collection: item,
        count: row.count,
        countLabel: row.countLabel,
      }))}
    />
  );
}
