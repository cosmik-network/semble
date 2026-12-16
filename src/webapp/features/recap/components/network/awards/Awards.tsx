import type { ReactNode } from 'react';
import { Text } from '@mantine/core';
import type { GetProfileResponse } from '@/api-client';
import { hydrateTop } from '../../../lib/hydrateTop';
import { getProfileOrSkip } from '../../../lib/profile';
import { getRecapName } from '../../../lib/recapText';
import overview from '../../overview/Overview.module.css';
import { hueVars, type Hue } from '../hues';
import Podium, { type PodiumPerson } from './Podium';
import classes from './Awards.module.css';

const PODIUM = 5;

export const loadTop = <Row,>(rows: Row[], didOf: (row: Row) => string) =>
  hydrateTop(rows, (row) => getProfileOrSkip(didOf(row)), PODIUM).then((top) =>
    top.map(({ row, item }) => ({ row, profile: item })),
  );

export const oneDecimal = new Intl.NumberFormat('en-US', {
  maximumFractionDigits: 1,
});

export const onPodium = (
  profile: GetProfileResponse,
  count: number,
  value: string,
  detail: string,
): PodiumPerson => ({
  id: profile.id,
  handle: profile.handle,
  name: getRecapName(profile),
  avatarUrl: profile.avatarUrl,
  count,
  value,
  detail,
});

export const Name = (props: { children: string }) => (
  <Text span inherit fw={600}>
    {props.children}
  </Text>
);

const timesWord = (ratio: number) =>
  ratio >= 1.8 && ratio < 1.95
    ? 'nearly twice'
    : ratio >= 1.95 && ratio < 2.15
      ? 'twice'
      : `${oneDecimal.format(ratio)} times`;

/** How far ahead of the next curator the winner's count put them */
export function lead(
  people: PodiumPerson[],
  said: (winner: ReactNode) => ReactNode,
): ReactNode {
  const [first, second] = people;
  const head = said(<Name>{first.name}</Name>);
  if (!second || second.count <= 0) return <>{head}.</>;

  const ratio = first.count / second.count;
  if (ratio < 1.15) {
    return (
      <>
        {head}, just ahead of <Name>{second.name}</Name>.
      </>
    );
  }
  if (ratio < 1.5) return <>{head}.</>;
  return (
    <>
      {head}, {timesWord(ratio)} as many as anyone else.
    </>
  );
}

export function Award(props: {
  title: string;
  note: string;
  hue: Hue;
  lede: ReactNode;
  legend?: ReactNode;
  people: PodiumPerson[];
}) {
  return (
    <figure
      className={`${overview.tile} ${classes.award}`}
      style={hueVars(props.hue)}
    >
      <figcaption className={classes.awardText}>
        <Text component="h3" fz="md" fw={700} c="bright" lh={1.3} m={0}>
          {props.title}
        </Text>
        <Text fz="sm" fw={500} c="dimmed">
          {props.note}
        </Text>
        {props.legend}
      </figcaption>
      <Podium people={props.people} />
      <Text className={classes.lede}>{props.lede}</Text>
    </figure>
  );
}

export function AwardGrid(props: { children: ReactNode }) {
  return (
    <div className={classes.wrap}>
      <div className={`${overview.tray} ${classes.grid}`}>{props.children}</div>
    </div>
  );
}
