import { Text } from '@mantine/core';
import { formatCount } from '../../../lib/recapText';
import type { RecapPartProps } from '../../../lib/recapView';
import { getNetworkCopy } from '../../../lib/storyCopy';
import RankedRows from '../../rankedRows/RankedRows';
import SlideFrame from '../slideFrame/SlideFrame';

// The overview lists every rank
const MAX_ROWS = 4;

export default function NetworkSlide(props: RecapPartProps) {
  const [best, ...rest] = props.recap.ranks;
  if (!best) return null;
  const hidden = rest.length - MAX_ROWS;

  return (
    <SlideFrame {...getNetworkCopy(props, best)}>
      {rest.length > 0 && (
        <div>
          <RankedRows
            rows={rest.slice(0, MAX_ROWS).map((rank) => ({
              key: rank.label,
              rank: `#${rank.rank}`,
              name: rank.stat,
              count: formatCount(rank.count),
            }))}
          />
          {hidden > 0 && (
            <Text c="dimmed" fw={600} mt="md">
              and {hidden} more in the full recap
            </Text>
          )}
        </div>
      )}
    </SlideFrame>
  );
}
