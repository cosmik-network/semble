import { Text } from '@mantine/core';
import { getRecapProfile } from '../../lib/dal.server';
import { formatCount, getRecapName } from '../../lib/recapText';
import overview from '../overview/Overview.module.css';
import CuratorHeaps from './CuratorHeaps';
import { crowd } from './heap';
import classes from './Network.module.css';

/** Radius of the biggest face; every circle's area is to scale with it */
const BIGGEST = 56;

const sum = (values: number[]) => values.reduce((a, b) => a + b, 0);

const percent = (part: number, whole: number) =>
  `${Math.round((part / whole) * 100)}%`;

/**
 * How much of everything a handful of curators saved: their faces in one
 * heap, a grain for each other curator in another, both to the same scale
 */
export default async function Concentration(props: {
  /** The top curators, biggest first */
  rows: { did: string; count: number }[];
  total: number;
  /** Everyone who saved anything, the top curators included */
  people: number;
}) {
  // A face that won't load is drawn blank instead of dropping its curator
  const profiles = await Promise.all(
    props.rows.map((row) => getRecapProfile(row.did).catch(() => null)),
  );
  const top = sum(props.rows.map((row) => row.count));
  const rest = Math.max(0, props.total - top);
  const others = props.people - props.rows.length;

  const scale = BIGGEST / Math.sqrt(props.rows[0].count);
  const layout = crowd(
    props.rows.map((row) => Math.sqrt(row.count) * scale),
    rest > 0 ? Math.max(0, others) : 0,
    others > 0 ? Math.sqrt(rest / others) * scale : 0,
  );

  return (
    <div className={overview.tray}>
      <figure className={`${overview.tile} ${classes.concentration}`}>
        <Text component="h3" fw={600} fz="md" m={0}>
          {props.rows.length} curators saved {percent(top, props.total)} of all
          cards
        </Text>
        <Text fz="sm" fw={500} c="dimmed" mt={4}>
          Each face is one curator, sized by the cards they saved. Around them,
          a gray dot for each other curator, sharing the rest evenly.
        </Text>
        <CuratorHeaps
          faces={props.rows.map((row, index) => {
            const profile = profiles[index];
            return {
              name: profile ? getRecapName(profile) : 'A curator',
              href: profile ? `/profile/${profile.handle}` : undefined,
              avatar: profile?.avatarUrl,
              detail: `saved ${formatCount(row.count)} cards, ${percent(row.count, props.total)} of all`,
            };
          })}
          crowd={layout}
          topValue={top}
          restValue={rest}
          topShare={percent(top, props.total)}
          topLabel={`saved by these ${props.rows.length} curators`}
          restShare={percent(rest, props.total)}
          restLabel={`saved by the other ${formatCount(others)}`}
        />
      </figure>
    </div>
  );
}
