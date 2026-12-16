import type { CSSProperties } from 'react';
import { Text } from '@mantine/core';
import type { IconType } from 'react-icons';
import {
  TbBellRinging,
  TbBoxMultiple,
  TbCards,
  TbInbox,
  TbLink,
  TbPlugConnected,
  TbStackPush,
  TbRosetteNumber1,
  TbUserHeart,
  TbUserPlus,
  TbUsersGroup,
  TbWorld,
} from 'react-icons/tb';
import type { RecapTotals } from '../../lib/buildRecap';
import { getLedger, getWeeklyPace } from '../../lib/ledger';
import { formatCount } from '../../lib/recapText';
import type { RecapPartProps } from '../../lib/recapView';
import classes from './Overview.module.css';

const ICONS: Record<keyof RecapTotals, IconType> = {
  cardsSaved: TbCards,
  connectionsCreated: TbPlugConnected,
  collectionsCreated: TbBoxMultiple,
  contributionsMade: TbStackPush,
  linksFoundFirst: TbRosetteNumber1,
  linksOnlyYouSaved: TbLink,
  peopleFollowed: TbUserPlus,
  collectionsFollowed: TbBellRinging,
  followersGained: TbUserHeart,
  collectionFollowers: TbUsersGroup,
  contributionsReceived: TbInbox,
};

/** A large icon cropped by the tile's corner, behind its text */
function Watermark(props: { icon: IconType }) {
  const Icon = props.icon;
  return <Icon className={classes.watermark} aria-hidden />;
}

/** Columns one tile takes so the final row ends flush, in a grid of
    `columns` where the other tiles fill `cells` */
export const fill = (cells: number, columns: number) =>
  ((columns - (cells % columns) - 1) % columns) + 1;

export default function Ledger(props: RecapPartProps) {
  const ledger = getLedger(props);
  const pace = ledger.lead && getWeeklyPace(ledger.lead.count);
  // The lead is 2×2 in four columns and a full row in two; the network tile
  // spans two in both
  const wide = (ledger.lead ? 6 : 0) + ledger.stats.length;
  const narrow = (ledger.lead ? 4 : 0) + ledger.stats.length;
  // The biggest figure takes the spare room, so no tile sits alone at the end
  const counts = ledger.stats.map((stat) => props.recap.totals[stat.key] ?? 0);
  const biggest = counts.indexOf(Math.max(...counts));

  return (
    <div className={classes.bentoWrap}>
      <ul className={`${classes.tray} ${classes.bento}`}>
        {ledger.lead && (
          <li
            className={`${classes.tile} ${classes.bentoTile} ${classes.bentoLead}`}
          >
            <Watermark icon={TbCards} />
            <Text fw={600} c="dimmed">
              Cards saved
            </Text>
            <div>
              <span className={classes.leadValue}>{ledger.lead.value}</span>
              {pace && (
                <Text fw={600} fz="lg" c="dimmed">
                  About <b className={classes.strong}>{pace}</b> a week
                </Text>
              )}
            </div>
          </li>
        )}

        {ledger.lead && (
          <li
            className={`${classes.tile} ${classes.bentoTile} ${classes.bentoWide}`}
          >
            <Watermark icon={TbWorld} />
            <Text fw={600} c="dimmed">
              Everyone on Semble saved
            </Text>
            <div>
              <span className={classes.statValue}>
                {formatCount(props.recap.network.cardsSaved)}
              </span>
              <Text fw={600} fz="lg" c="dimmed">
                cards together
              </Text>
            </div>
          </li>
        )}

        {ledger.stats.map((stat, index) => {
          const stretch = index === biggest;
          return (
            <li
              key={stat.key}
              className={`${classes.tile} ${classes.bentoTile}`}
              style={
                stretch
                  ? ({
                      '--span-wide': fill(wide - 1, 4),
                      '--span-narrow': fill(narrow - 1, 2),
                    } as CSSProperties)
                  : undefined
              }
            >
              <Watermark icon={ICONS[stat.key]} />
              <Text fw={600} c="dimmed" className={classes.capitalize}>
                {stat.label}
              </Text>
              <span className={classes.statValue}>{stat.value}</span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
