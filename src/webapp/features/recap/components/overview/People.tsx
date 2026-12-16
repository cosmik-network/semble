import type { CSSProperties } from 'react';
import { Stack, Text } from '@mantine/core';
import { formatCount, getSubject } from '../../lib/recapText';
import type { RecapPartProps } from '../../lib/recapView';
import { getPeopleUnit, type PeopleSlideId } from '../../lib/storyCopy';
import classes from './Overview.module.css';
import PersonBars from './PersonBars';

export function getPeopleLists(props: RecapPartProps) {
  const subject = getSubject(props.recap.profile, props.isOwner);
  const lists: { id: PeopleSlideId; title: string; suffix?: string }[] = [
    {
      id: 'referredTo',
      title: `Saved from ${props.isOwner ? 'your' : subject.possessive} library`,
    },
    { id: 'referredBy', title: `Libraries ${subject.object} saved from` },
    { id: 'overlap', title: 'Most similar taste', suffix: ' in common' },
  ];
  return lists.filter((list) => props.recap[list.id].length > 0);
}

export default function People(props: RecapPartProps) {
  const lists = getPeopleLists(props);
  return (
    <div
      className={`${classes.tray} ${classes.columns}`}
      style={{ '--lists': lists.length } as CSSProperties}
    >
      {lists.map((list) => {
        const people = props.recap[list.id];
        return (
          <Stack key={list.id} gap="xs" className={classes.tile}>
            <Text component="h3" fw={600} c="dimmed" fz="md" m={0}>
              {list.title}
            </Text>
            <PersonBars
              people={people.map((person) => ({
                profile: person.profile,
                count: person.count,
                label: `${formatCount(person.count)} ${getPeopleUnit(list.id, person.count)}${list.suffix ?? ''}`,
              }))}
            />
          </Stack>
        );
      })}
    </div>
  );
}
