import type { Metadata } from 'next';
import { Fragment, type ReactNode } from 'react';
import { Container, Group, Stack, Text, Title } from '@mantine/core';
import Link from 'next/link';
import { connection } from 'next/server';
import { TbArrowRight, TbLink, TbUsers } from 'react-icons/tb';
import { LinkButton } from '@/components/link/MantineLink';
import Concentration from '@/features/recap/components/network/Concentration';
import CollectionLists, {
  loadCollectionLists,
  type CollectionList,
} from '@/features/recap/components/network/CollectionLists';
import LinkTypes from '@/features/recap/components/network/LinkTypes';
import NetworkLedger from '@/features/recap/components/network/NetworkLedger';
import PeopleLists, {
  loadPeopleLists,
  type PeopleList,
} from '@/features/recap/components/network/PeopleLists';
import overview from '@/features/recap/components/overview/Overview.module.css';
import Section from '@/features/recap/components/overview/Section';
import Thread from '@/features/recap/components/overview/Thread';
import Community, {
  hasCommunity,
  loadCommunity,
} from '@/features/recap/components/network/awards/Community';
import Standouts, {
  hasStandouts,
  loadStandouts,
} from '@/features/recap/components/network/awards/Standouts';
import RecapShell from '@/features/recap/components/recapShell/RecapShell';
import RecapYear from '@/features/recap/components/recapYear/RecapYear';
import shellClasses from '@/features/recap/components/recapShell/RecapShell.module.css';
import {
  networkDataThrough,
  networkRecap,
  networkTotals,
} from '@/features/recap/lib/networkRecapData';
import { RECAP_PATH } from '@/features/recap/lib/recapLinks';
import { formatCount } from '@/features/recap/lib/recapText';

export const metadata: Metadata = {
  title: 'The 2026 network recap',
  description:
    'What everyone on Semble saved, connected and organized together in 2026.',
};

/** Extract { handle, recordKey } from a semble.so profile collection URL. */
function parseCollectionUrl(
  url: string,
): { handle: string; recordKey: string } | null {
  try {
    const parts = new URL(url).pathname.split('/').filter(Boolean);
    if (
      parts.length === 4 &&
      parts[0] === 'profile' &&
      parts[2] === 'collections'
    ) {
      return {
        handle: decodeURIComponent(parts[1]),
        recordKey: parts[3],
      };
    }
  } catch {
    // not a parseable URL — fall through
  }
  return null;
}

const recap = networkRecap;
const totals = networkTotals;

const activeLists: PeopleList[] = [
  {
    title: 'Most cards saved',
    note: 'Cards saved this year',
    rows: recap.topUsersByCards.map((row) => ({
      did: row.did,
      count: row.cards_created,
    })),
  },
  {
    title: 'Most connections made',
    note: 'Connections made between links',
    rows: recap.topUsersByConnections.map((row) => ({
      did: row.did,
      count: row.connections_created,
    })),
  },
];

const collectionLists: CollectionList[] = [
  {
    title: 'Most followed',
    icon: TbUsers,
    unit: ['follower', 'followers'],
    rows: recap.topCollectionsByFollowers.map((row) => ({
      collectionId: row.collection_id,
      count: row.follower_count,
    })),
  },
  {
    title: 'Most saved and connected',
    icon: TbLink,
    unit: ['save or connection', 'saves and connections'],
    rows: recap.topCollectionsBySavesConnections.flatMap((row) => {
      const parsed = parseCollectionUrl(row.collection_url);
      return parsed ? [{ ...parsed, count: row.total_saves }] : [];
    }),
  },
];

export default async function Page() {
  // Rendered per request: at build time a failed lookup fails the deploy
  await connection();
  // Loaded before anything renders, so a list or section with no one left in
  // it is left out instead of shown empty
  const [active, collections, community, standouts] = await Promise.all([
    loadPeopleLists(activeLists),
    loadCollectionLists(collectionLists),
    loadCommunity(recap),
    loadStandouts(recap),
  ]);

  const sections: {
    badge: string;
    title: string;
    description?: string;
    show: boolean;
    content: ReactNode;
  }[] = [
    {
      badge: 'Totals',
      title: '2026 by the numbers',
      show: totals.cardsSaved > 0,
      content: <NetworkLedger totals={totals} through={networkDataThrough} />,
    },
    {
      badge: 'Links',
      title: 'What everyone saved',
      show: totals.urlCardsByUrlType.length > 0,
      content: <LinkTypes rows={totals.urlCardsByUrlType} />,
    },
    {
      badge: 'Most active',
      title: 'The busiest curators',
      show: active.length > 0,
      content: (
        <Stack gap="lg">
          {recap.topUsersByCards.length > 0 && (
            <Concentration
              rows={recap.topUsersByCards.map((row) => ({
                did: row.did,
                count: row.cards_created,
              }))}
              total={totals.cardsSaved}
              people={totals.distinctSavers}
            />
          )}
          <PeopleLists lists={active} />
        </Stack>
      ),
    },
    {
      badge: 'Collections',
      title: 'The collections people gathered around',
      show: collections.length > 0,
      content: <CollectionLists lists={collections} />,
    },
    {
      badge: 'Community',
      title: 'The people who shared the most',
      show: hasCommunity(community),
      content: <Community community={community} />,
    },
    {
      badge: 'Standouts',
      title: 'Curators with a signature move',
      show: hasStandouts(standouts),
      content: <Standouts standouts={standouts} />,
    },
  ];
  const shown = sections.filter((section) => section.show);

  return (
    <RecapShell glowBelow>
      <Container size="lg" w="100%" px="md" pb="14rem">
        <Stack gap="9rem" align="center">
          <Stack gap={0} align="center" w="100%">
            <Stack
              component="header"
              gap="lg"
              align="center"
              className={overview.hero}
            >
              <Link href={RECAP_PATH} className={overview.eyebrow}>
                See your own 2026 Recap
                <span className={overview.eyebrowArrow}>
                  <TbArrowRight size={14} aria-hidden />
                </span>
              </Link>
              <Title
                order={1}
                className={`${overview.heroTitle} ${overview.heroTitleLarge}`}
              >
                Everyone’s <RecapYear /> on Semble
              </Title>
              <Text fw={500} c="dimmed" ta="center" className={overview.lede}>
                {formatCount(totals.usersFirstLinked)} curators joined Semble,
                and {formatCount(totals.distinctSavers)} curators saved{' '}
                {formatCount(totals.cardsSaved)} cards.
              </Text>
              {shown.length > 0 && <Thread />}
            </Stack>

            {shown.map((section, index) => (
              <Fragment key={section.badge}>
                {index > 0 && <Thread between mirrored={index % 2 === 1} />}
                <Section
                  badge={section.badge}
                  title={section.title}
                  description={section.description}
                >
                  {section.content}
                </Section>
              </Fragment>
            ))}
          </Stack>

          <Stack component="footer" gap="xs" align="center" ta="center">
            <Title order={2} className={overview.sectionTitle}>
              That was 2026
            </Title>
            <Text fw={500} c="dimmed" className={overview.lede}>
              Now see the part you played in it.
            </Text>
            <Group gap="xs" justify="center" mt="sm">
              <LinkButton
                href={RECAP_PATH}
                size="md"
                className={shellClasses.press}
              >
                See your own recap
              </LinkButton>
            </Group>
          </Stack>
        </Stack>
      </Container>
    </RecapShell>
  );
}
