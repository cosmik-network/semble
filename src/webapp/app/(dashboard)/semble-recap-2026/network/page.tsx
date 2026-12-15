import type { Metadata } from 'next';
import { Box, Container, Stack, Text, Title } from '@mantine/core';
import { Suspense, type ReactNode } from 'react';
import {
  networkRecap,
  networkTotals,
} from '@/features/recap/lib/networkRecapData';
import RecapUserList from '@/features/recap/components/RecapUserList';
import RecapCollectionList from '@/features/recap/components/RecapCollectionList';
import RecapBackground from '@/features/recap/components/recapBackground/RecapBackground';
import RecapGridSkeleton from '@/features/recap/components/RecapGridSkeleton';
import RecapStatTiles from '@/features/recap/components/RecapStatTiles';
import RecapMonthlyBars from '@/features/recap/components/RecapMonthlyBars';
import RecapUrlTypeBars from '@/features/recap/components/RecapUrlTypeBars';
import { RECAP_PATH } from '@/features/recap/lib/recapLinks';
import { LinkAnchor } from '@/components/link/MantineLink';

export const metadata: Metadata = {
  title: '2026 network recap',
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

function Section(props: {
  title: string;
  subtext?: string;
  children: ReactNode;
}) {
  return (
    <Stack gap="sm">
      <Title order={2} fz="h3" c="bright">
        {props.title}
      </Title>
      {props.subtext && (
        <Text c="dimmed" fz="sm">
          {props.subtext}
        </Text>
      )}
      {props.children}
    </Stack>
  );
}

const fmt = new Intl.NumberFormat('en-US');

export default async function Page() {
  // Static data + public hydration endpoints — no session required.
  const recap = networkRecap;
  const totals = networkTotals;

  return (
    <Box pos="relative" mih="100svh" style={{ isolation: 'isolate' }}>
      <RecapBackground />
      <Container size="xl" p="sm">
        <Stack gap="xl">
          <Stack gap="xs">
            <Title order={1} fz="h1" c="bright">
              The Semble network in 2026
            </Title>
            <Text c="dimmed" fz="sm">
              Top curators, collections and links across all of Semble.{' '}
              <LinkAnchor
                href={RECAP_PATH}
                inherit
                c="bright"
                fw={600}
                underline="always"
              >
                See your own recap
              </LinkAnchor>
            </Text>
          </Stack>

          <Section
            title="2026 by the numbers"
            subtext={`${fmt.format(totals.usersFirstLinked)} curators joined Semble this year`}
          >
            <RecapStatTiles
              stats={[
                { label: 'cards saved', value: fmt.format(totals.cardsSaved) },
                {
                  label: 'collections created',
                  value: fmt.format(totals.collectionsCreated),
                },
                {
                  label: 'connections created',
                  value: fmt.format(totals.connectionsCreated),
                },
                {
                  label: 'people followed',
                  value: fmt.format(totals.peopleFollows),
                },
                {
                  label: 'collections followed',
                  value: fmt.format(totals.collectionFollows),
                },
                {
                  label: 'curators who joined',
                  value: fmt.format(totals.usersFirstLinked),
                },
              ]}
            />
          </Section>

          <Section title="Month by month">
            <RecapMonthlyBars rows={totals.monthlyRollup} />
          </Section>

          <Section title="What the network saved">
            <RecapUrlTypeBars rows={totals.urlCardsByUrlType} />
          </Section>

          <Section title="Most cards saved">
            <Suspense fallback={<RecapGridSkeleton of="people" count={3} />}>
              <RecapUserList
                limit={3}
                rows={recap.topUsersByCards.map((row) => ({
                  did: row.did,
                  count: row.cards_created,
                  countLabel: 'cards saved',
                }))}
              />
            </Suspense>
          </Section>

          <Section title="Most connections created">
            <Suspense fallback={<RecapGridSkeleton of="people" count={3} />}>
              <RecapUserList
                limit={3}
                rows={recap.topUsersByConnections.map((row) => ({
                  did: row.did,
                  count: row.connections_created,
                  countLabel: 'connections created',
                }))}
              />
            </Suspense>
          </Section>

          <Section title="Most-followed collections">
            <Suspense
              fallback={<RecapGridSkeleton of="collections" count={3} />}
            >
              <RecapCollectionList
                limit={3}
                rows={recap.topCollectionsByFollowers.map((row) => ({
                  collectionId: row.collection_id,
                  count: row.follower_count,
                  countLabel: 'followers',
                }))}
              />
            </Suspense>
          </Section>

          <Section title="Most saved and connected collections">
            <Suspense
              fallback={<RecapGridSkeleton of="collections" count={3} />}
            >
              <RecapCollectionList
                limit={3}
                rows={recap.topCollectionsBySavesConnections.flatMap((row) => {
                  const parsed = parseCollectionUrl(row.collection_url);
                  return parsed
                    ? [
                        {
                          handle: parsed.handle,
                          recordKey: parsed.recordKey,
                          count: row.total_saves,
                          countLabel: 'saves and connections',
                        },
                      ]
                    : [];
                })}
              />
            </Suspense>
          </Section>

          <Section
            title="Top recommenders"
            subtext="Accounts whose saves led others to save the same content"
          >
            <Suspense fallback={<RecapGridSkeleton of="people" count={3} />}>
              <RecapUserList
                limit={3}
                rows={recap.topInfluencers.map((row) => ({
                  did: row.influencer_did,
                  count: row.referrals,
                  countLabel: 'cards saved via them',
                }))}
              />
            </Suspense>
          </Section>

          <Section title="Top open collection contributors">
            <Suspense fallback={<RecapGridSkeleton of="people" count={3} />}>
              <RecapUserList
                limit={3}
                rows={recap.topCollaborators.map((row) => ({
                  did: row.collaborator_did,
                  count: row.contributions,
                  countLabel: 'contributions to others’ collections',
                }))}
              />
            </Suspense>
          </Section>

          <Section title="Top open collection stewards">
            <Suspense fallback={<RecapGridSkeleton of="people" count={3} />}>
              <RecapUserList
                limit={3}
                rows={recap.topCommunityOrganizers.map((row) => ({
                  did: row.organizer_did,
                  count: row.contributions_received,
                  countLabel: 'contributions received',
                }))}
              />
            </Suspense>
          </Section>

          <Section title="Top trend setters">
            <Suspense fallback={<RecapGridSkeleton of="people" count={3} />}>
              <RecapUserList
                limit={3}
                rows={recap.topTrendSetters.map((row) => ({
                  did: row.did,
                  count: row.trendsetter_links,
                  countLabel: 'links they found first',
                }))}
              />
            </Suspense>
          </Section>

          <Section title="Top discourse masters">
            <Suspense fallback={<RecapGridSkeleton of="people" count={3} />}>
              <RecapUserList
                limit={3}
                rows={recap.topDiscourseMasters.map((row) => ({
                  did: row.did,
                  count: row.total,
                  countLabel: 'Supports & Opposes connections',
                }))}
              />
            </Suspense>
          </Section>

          <Section title="Top meta-organizers">
            <Suspense fallback={<RecapGridSkeleton of="people" count={3} />}>
              <RecapUserList
                limit={3}
                rows={recap.topMetaOrganizers.map((row) => ({
                  did: row.did,
                  count: row.collection_refs,
                  countLabel: 'collections saved and connected',
                }))}
              />
            </Suspense>
          </Section>

          <Section title="Top scholarly curators">
            <Suspense fallback={<RecapGridSkeleton of="people" count={3} />}>
              <RecapUserList
                limit={3}
                rows={recap.topScholarlyCurators.map((row) => ({
                  did: row.did,
                  count: row.research_cards,
                  countLabel: 'research links saved',
                }))}
              />
            </Suspense>
          </Section>

          <Section title="Top context weavers">
            <Suspense fallback={<RecapGridSkeleton of="people" count={3} />}>
              <RecapUserList
                limit={3}
                rows={recap.topInterminglers.map((row) => ({
                  did: row.did,
                  count: row.avg_associations_per_url,
                  countLabel: 'connections/collections per link',
                }))}
              />
            </Suspense>
          </Section>
        </Stack>
      </Container>
    </Box>
  );
}
