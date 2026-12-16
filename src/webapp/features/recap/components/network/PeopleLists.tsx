import { Stack, Text } from '@mantine/core';
import type { GetProfileResponse } from '@/api-client';
import { getProfileOrSkip } from '../../lib/profile';
import { hydrateTop } from '../../lib/hydrateTop';
import overview from '../overview/Overview.module.css';
import PersonBars from '../overview/PersonBars';
import classes from './Network.module.css';

const ROWS = 5;

export interface PeopleList {
  title: string;
  /** What the counts are, since the rows show bare numbers */
  note: string;
  rows: { did: string; count: number }[];
}

export interface LoadedPeopleList {
  title: string;
  note: string;
  people: { profile: GetProfileResponse; count: number }[];
}

const countFormat = new Intl.NumberFormat('en-US', {
  maximumFractionDigits: 1,
});

/** Each list's top curators who still exist; lists left with none are dropped */
export async function loadPeopleLists(
  lists: PeopleList[],
): Promise<LoadedPeopleList[]> {
  const loaded = await Promise.all(
    lists.map(async (list) => ({
      title: list.title,
      note: list.note,
      people: (
        await hydrateTop(list.rows, (row) => getProfileOrSkip(row.did), ROWS)
      ).map(({ row, item }) => ({ profile: item, count: row.count })),
    })),
  );
  return loaded.filter((list) => list.people.length > 0);
}

export default function PeopleLists(props: { lists: LoadedPeopleList[] }) {
  return (
    <div className={`${overview.tray} ${classes.lists}`}>
      {props.lists.map((list) => (
        <Stack key={list.title} gap="xs" className={overview.tile}>
          <Text component="h3" fw={600} c="bright" fz="md" m={0}>
            {list.title}
          </Text>
          <Text fz="sm" fw={500} c="dimmed" className={classes.listNote}>
            {list.note}
          </Text>
          <PersonBars
            people={list.people.map((person) => ({
              ...person,
              label: countFormat.format(person.count),
            }))}
          />
        </Stack>
      ))}
    </div>
  );
}
