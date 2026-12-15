import { getProfile } from '@/features/profile/lib/dal';
import { hydrateTop } from '../lib/hydrateTop';
import RecapUserGrid from './RecapUserGrid';

interface Row {
  did: string;
  count: number;
  countLabel: string;
}

interface Props {
  rows: Row[];
  limit?: number;
}

/** Resolves bare DIDs + counts into a grid of profile cards. */
export default async function RecapUserList(props: Props) {
  const hydrated = await hydrateTop(
    props.rows,
    (row) => getProfile(row.did),
    props.limit,
  );

  return (
    <RecapUserGrid
      items={hydrated.map(({ row, item }) => ({
        profile: item,
        count: row.count,
        countLabel: row.countLabel,
      }))}
    />
  );
}
