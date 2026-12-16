import { createElement } from 'react';
import { Text } from '@mantine/core';
import { TbDots } from 'react-icons/tb';
import type { UrlType } from '@semble/types';
import { getUrlTypeIcon } from '@/lib/utils/icon';
import { formatCount } from '../../lib/recapText';
import type { UrlCardsByUrlTypeRow } from '../../types';
import overview from '../overview/Overview.module.css';
import DotShelf, { apportion, DotKey } from './DotShelf';
import { LINK_TYPE_LABELS } from './linkTypeLabels';
import classes from './Network.module.css';

const iconFor = (type: string) =>
  type === '(none)' ? TbDots : getUrlTypeIcon(type as UrlType);

const nameOf = (kind: { label: string; units: number }) =>
  (kind.units === 1 ? kind.label.replace(/s$/, '') : kind.label).toLowerCase();

const join = (words: string[]) =>
  words.length < 2
    ? words.join('')
    : `${words.slice(0, -1).join(', ')} and ${words[words.length - 1]}`;

/** A pile of little cards per kind of link, a card for each in a hundred */
export default function LinkTypes(props: { rows: UrlCardsByUrlTypeRow[] }) {
  const rows = [...props.rows].sort((a, b) => b.url_cards - a.url_cards);
  const units = apportion(rows.map((row) => row.url_cards));
  const kinds = rows.map((row, index) => ({
    ...row,
    label: LINK_TYPE_LABELS[row.url_type] ?? row.url_type,
    units: units[index],
  }));
  const piled = kinds.filter((kind) => kind.units > 0);
  const slivers = kinds.filter((kind) => kind.units === 0);
  const sliverText = join(
    slivers.map(
      (kind) => `${kind.label.toLowerCase()} (${formatCount(kind.url_cards)})`,
    ),
  );

  return (
    <div className={overview.tray}>
      <figure className={`${overview.tile} ${classes.kinds}`}>
        <div className={classes.kindsHead}>
          <Text component="h3" fw={600} fz="md" m={0}>
            Out of every 100 cards saved
          </Text>
          <DotKey />
        </div>

        <DotShelf
          piles={piled.map((kind) => ({
            key: kind.url_type,
            units: kind.units,
            caption: (
              <>
                <Text
                  component="span"
                  fz="sm"
                  fw={600}
                  className={classes.pileName}
                >
                  {createElement(iconFor(kind.url_type), {
                    size: 14,
                    'aria-hidden': true,
                    className: classes.pileIcon,
                  })}
                  {nameOf(kind)}
                </Text>
                <Text component="span" fz="xs" fw={500} c="dimmed">
                  {formatCount(kind.url_cards)} cards
                  <br />
                  {formatCount(kind.distinct_savers)} curators
                </Text>
              </>
            ),
          }))}
        />

        {slivers.length > 0 && (
          <Text
            component="figcaption"
            fz="sm"
            fw={500}
            c="dimmed"
            className={classes.capitalize}
          >
            {sliverText} {slivers.length === 1 ? 'was' : 'were'} each fewer than
            one in a hundred.
          </Text>
        )}
      </figure>
    </div>
  );
}
