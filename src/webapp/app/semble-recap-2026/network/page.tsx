import type { Metadata } from 'next';
import { Fragment, type ReactNode } from 'react';
import { Container, Group, Stack, Text, Title } from '@mantine/core';
import Link from 'next/link';
import { TbArrowRight, TbLink, TbUsers } from 'react-icons/tb';
import { LinkButton } from '@/components/link/MantineLink';
import Concentration from '@/features/recap/components/network/Concentration';
import CollectionLists, {
  loadCollectionLists,
  type CollectionList,
} from '@/features/recap/components/network/CollectionLists';
import LinkTypes from '@/features/recap/components/network/LinkTypes';
import { LINK_TYPE_LABELS } from '@/features/recap/components/network/linkTypeLabels';
import MonthlyCharts from '@/features/recap/components/network/MonthlyCharts';
import NetworkLedger from '@/features/recap/components/network/NetworkLedger';
import PeopleLists, {
  loadPeopleLists,
  type PeopleList,
} from '@/features/recap/components/network/PeopleLists';
import overview from '@/features/recap/components/overview/Overview.module.css';
import Section from '@/features/recap/components/overview/Section';
import Thread from '@/features/recap/components/overview/Thread';
import RecapShell from '@/features/recap/components/recapShell/RecapShell';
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

/** The two biggest kinds of link, and their share of everything saved */
function linkTypesNote() {
  const [first, second] = [...networkTotals.urlCardsByUrlType]
    .filter((row) => row.url_type !== '(none)')
    .sort((a, b) => b.url_cards - a.url_cards);
  const all = networkTotals.urlCardsByUrlType.reduce(
    (sum, row) => sum + row.url_cards,
    0,
  );
  if (!first || !second || all === 0) return 'Cards saved, by kind of link.';
  const percent = Math.round(
    ((first.url_cards + second.url_cards) / all) * 100,
  );
  return `${LINK_TYPE_LABELS[first.url_type] ?? first.url_type} and ${(
    LINK_TYPE_LABELS[second.url_type] ?? second.url_type
  ).toLowerCase()} made up ${percent}% of every card saved.`;
}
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

const communityLists: PeopleList[] = [
  {
    title: 'Top recommenders',
    note: 'Cards others saved after finding them in their library',
    rows: recap.topInfluencers.map((row) => ({
      did: row.influencer_did,
      count: row.referrals,
    })),
  },
  {
    title: 'Top contributors',
    note: 'Cards added to other people’s open collections',
    rows: recap.topCollaborators.map((row) => ({
      did: row.collaborator_did,
      count: row.contributions,
    })),
  },
  {
    title: 'Top stewards',
    note: 'Cards others added to their open collections',
    rows: recap.topCommunityOrganizers.map((row) => ({
      did: row.organizer_did,
      count: row.contributions_received,
    })),
  },
];

const standoutLists: PeopleList[] = [
  {
    title: 'Trend setters',
    note: 'Links they saved before anyone else did',
    rows: recap.topTrendSetters.map((row) => ({
      did: row.did,
      count: row.trendsetter_links,
    })),
  },
  {
    title: 'Discourse masters',
    note: 'Supports and opposes connections made',
    rows: recap.topDiscourseMasters.map((row) => ({
      did: row.did,
      count: row.total,
    })),
  },
  {
    title: 'Meta-organizers',
    note: 'Collections they saved and connected',
    rows: recap.topMetaOrganizers.map((row) => ({
      did: row.did,
      count: row.collection_refs,
    })),
  },
  {
    title: 'Scholarly curators',
    note: 'Research links saved',
    rows: recap.topScholarlyCurators.map((row) => ({
      did: row.did,
      count: row.research_cards,
    })),
  },
  {
    title: 'Context weavers',
    note: 'Collections and connections per link, on average',
    rows: recap.topInterminglers.map((row) => ({
      did: row.did,
      count: row.avg_associations_per_url,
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
  // Loaded before anything renders, so a list or section with no one left in
  // it is left out instead of shown empty
  const [active, collections, community, standouts] = await Promise.all([
    loadPeopleLists(activeLists),
    loadCollectionLists(collectionLists),
    loadPeopleLists(communityLists),
    loadPeopleLists(standoutLists),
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
      badge: 'Month by month',
      title: 'How the year unfolded',
      show: totals.monthlyRollup.length > 0,
      content: (
        <MonthlyCharts
          rows={totals.monthlyRollup}
          through={networkDataThrough}
        />
      ),
    },
    {
      badge: 'Links',
      title: 'What everyone saved',
      description: linkTypesNote(),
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
      description:
        'Whose finds others picked up, and who built open collections.',
      show: community.length > 0,
      content: <PeopleLists lists={community} />,
    },
    {
      badge: 'Standouts',
      title: 'Curators with a signature move',
      show: standouts.length > 0,
      content: <PeopleLists lists={standouts} />,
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
                See your own 2026 recap
                <span className={overview.eyebrowArrow}>
                  <TbArrowRight size={14} aria-hidden />
                </span>
              </Link>
              <Title order={1} className={overview.heroTitle}>
                Everyone’s <span className={overview.year}>2026</span> on Semble
              </Title>
              <Text
                fw={500}
                fz="lg"
                c="dimmed"
                ta="center"
                maw={380}
                style={{ textWrap: 'balance' }}
              >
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
            <Title order={2}>That was 2026</Title>
            <Text fw={500} fz="lg" c="dimmed" maw={340}>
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
