import { Fragment, type ReactNode } from 'react';
import { Stack, Text } from '@mantine/core';
import { LinkAvatar } from '@/components/link/MantineLink';
import { ARCHETYPES } from '../../../lib/archetypes';
import type { RecapTotals } from '../../../lib/buildRecap';
import { formatCount, getRecapName } from '../../../lib/recapText';
import type { RecapPartProps, RecapPerson } from '../../../lib/recapView';
import { getOutroCopy } from '../../../lib/storyCopy';
import SlideFrame from '../slideFrame/SlideFrame';
import classes from './OutroSlide.module.css';
import RecapShare from '../../recapShare/RecapShare';

const MAX_FACES = 3;

const FACTS: {
  total: keyof RecapTotals;
  one: string;
  many: string;
  /** The app's color for it. */
  color?: string;
}[] = [
  {
    total: 'cardsSaved',
    one: 'card',
    many: 'cards',
  },
  {
    total: 'collectionsCreated',
    one: 'collection',
    many: 'collections',
    color: 'grape',
  },
  {
    total: 'connectionsCreated',
    one: 'connection',
    many: 'connections',
    color: 'green',
  },
  {
    total: 'linksFoundFirst',
    one: 'link found first',
    many: 'links found first',
    color: 'blue',
  },
];

/** A part that stands out from the faded words around it. */
function Mark(props: { color?: string; children: ReactNode }) {
  return (
    <Text span inherit c={props.color} className={classes.mark}>
      {props.children}
    </Text>
  );
}

/** The people the story was about, once each. */
function getFaces({ recap }: RecapPartProps): RecapPerson[] {
  const people = [recap.referredTo, recap.referredBy, recap.overlap].flat();
  return people
    .filter(
      ({ profile }, index) =>
        people.findIndex((person) => person.profile.id === profile.id) ===
        index,
    )
    .slice(0, MAX_FACES);
}

function getSeparator(index: number, count: number) {
  if (index === 0) return '';
  return index === count - 1 ? ' and ' : ', ';
}

export default function OutroSlide(props: RecapPartProps) {
  const { totals, archetype, ranks } = props.recap;
  const facts = FACTS.flatMap((fact) => {
    const count = totals[fact.total];
    return count ? [{ ...fact, count }] : [];
  });
  const faces = getFaces(props);
  const best = ranks.at(0);

  return (
    <div className={classes.root}>
      <SlideFrame
        {...getOutroCopy(props)}
        action={
          <Stack gap="lg" align="flex-start">
            <Text className={classes.sentence}>
              {facts.map(({ total, count, one, many, color }, index) => (
                <Fragment key={total}>
                  {getSeparator(index, facts.length)}
                  <Mark color={color}>{formatCount(count)}</Mark>
                  {/* Keeps the number on the line of its word */}
                  {` ${count === 1 ? one : many}`}
                </Fragment>
              ))}
              {faces.length > 0 && (
                <>
                  {facts.length > 0 ? ', in ' : 'In '}
                  {'good company with '}
                  {/* Keeps the full stop on the line of the faces */}
                  <span className={classes.company}>
                    <span className={classes.faces}>
                      {faces.map(({ profile }) => (
                        <LinkAvatar
                          key={profile.id}
                          href={`/profile/${profile.handle}`}
                          src={profile.avatarUrl}
                          alt={`${getRecapName(profile)}’s profile`}
                          size="1.1em"
                          radius="22%"
                          classNames={{
                            root: classes.face,
                            image: classes.picture,
                            placeholder: classes.picture,
                          }}
                        />
                      ))}
                    </span>
                    .
                  </span>{' '}
                </>
              )}
              {facts.length > 0 && faces.length === 0 && '. '}
              {archetype && (
                <>
                  {ARCHETYPES[archetype].article === 'an'
                    ? 'An\u00a0'
                    : 'A\u00a0'}
                  <Mark>{ARCHETYPES[archetype].label}</Mark>
                  {best ? ', and ' : '.'}
                </>
              )}
              {best && (
                <>
                  <Mark>{`#${best.rank}`}</Mark>
                  {` for ${best.activity}.`}
                </>
              )}
            </Text>
            <RecapShare recap={props.recap} isOwner={props.isOwner} download />
          </Stack>
        }
      />
    </div>
  );
}
