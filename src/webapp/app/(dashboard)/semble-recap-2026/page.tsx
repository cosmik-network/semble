import type { Metadata } from 'next';
import { Badge, Card, Container, Stack, Text, Title } from '@mantine/core';
import { Suspense, type ReactNode } from 'react';
import { verifySessionOnServer } from '@/lib/auth/dal.server';
import { redirect } from 'next/navigation';
import { getRecap } from '@/features/recap/lib/dal.server';
import { ARCHETYPES, classifyArchetype } from '@/features/recap/lib/archetypes';
import { getNetworkRanks } from '@/features/recap/lib/networkRanks';
import RecapStatTiles from '@/features/recap/components/RecapStatTiles';
import RecapUserList from '@/features/recap/components/RecapUserList';
import RecapCollectionList from '@/features/recap/components/RecapCollectionList';
import RecapLinkList from '@/features/recap/components/RecapLinkList';
import { LinkAnchor } from '@/components/link/MantineLink';

export const metadata: Metadata = {
  title: '2026 Recap',
};

/** First row/column of a one-row scalar count, as a display string. */
function scalar(rows: unknown, fallback = '0'): string {
  if (!Array.isArray(rows) || rows.length === 0) return fallback;
  return String(Object.values(rows[0])[0] ?? fallback);
}

function Section(props: { title: string; children: ReactNode }) {
  return (
    <Stack gap="sm">
      <Title order={2} fz="h3" c="bright">
        {props.title}
      </Title>
      {props.children}
    </Stack>
  );
}

export default async function Page() {
  const user = await verifySessionOnServer({ redirectOnFail: true });
  // 'unresolved' sessions aren't redirected above; this page is useless
  // without a DID, so send them to login rather than crash the render.
  if (!user) redirect('/login');
  const recap = await getRecap(user.id);
  const archetype = classifyArchetype(recap);
  const ranks = getNetworkRanks(user.id);

  return (
    <Container size="xl" p="sm">
      <Stack gap="xl">
        <Stack gap="xs">
          <Title order={1} fz="h1" c="bright">
            Your 2026 on Semble
          </Title>
          <Text c="dimmed" fz="sm">
            <LinkAnchor href="/semble-recap-2026/network" fz="sm">
              See the network-wide recap
            </LinkAnchor>
          </Text>
        </Stack>

        <Card withBorder radius="lg" p="md">
          <Stack gap="xs">
            <Text c="dimmed" fz="sm" fw={600}>
              Your curator archetype
            </Text>
            <Title order={2} fz="h2" c="bright">
              {ARCHETYPES[archetype].label}
            </Title>
            <Text c="dimmed" fz="sm">
              {ARCHETYPES[archetype].description}
            </Text>
            {ranks.length > 0 && (
              <Stack gap="xxs" align="flex-start" mt="xs">
                <Text c="dimmed" fz="sm" fw={600}>
                  Network-wide top 20
                </Text>
                {ranks.map((rank) => (
                  <Badge
                    key={rank.label}
                    variant="light"
                    radius="md"
                    color={
                      rank.rank <= 3
                        ? 'yellow'
                        : rank.rank <= 10
                          ? 'blue'
                          : 'gray'
                    }
                  >
                    #{rank.rank} {rank.label}
                  </Badge>
                ))}
              </Stack>
            )}
          </Stack>
        </Card>

        <RecapStatTiles
          stats={[
            { label: 'cards saved', value: scalar(recap.cardsCreated) },
            {
              label: 'collections created',
              value: scalar(recap.collectionsCreated),
            },
            {
              label: 'connections created',
              value: scalar(recap.connectionsCreated),
            },
            {
              label: 'collections followed',
              value: scalar(recap.collectionsFollowed),
            },
            {
              label: 'people followed',
              value: scalar(recap.usersFollowed),
            },
            {
              label: 'followers gained',
              value: scalar(recap.followersGained),
            },
            {
              label: 'collection followers',
              value: scalar(recap.collectionFollowers),
            },
            {
              label: 'links only you saved',
              value: scalar(recap.linksOnlyYouSaved),
            },
            {
              label: 'links you found first',
              value: scalar(recap.linksFirstInteracted),
            },
            {
              label: 'contributions received on open collections',
              value: scalar(recap.openCollectionContributionsReceived),
            },
          ]}
        />

        <Section title="Your most-followed collections">
          <Suspense fallback={null}>
            <RecapCollectionList
              rows={(recap.topCollectionsByFollowers ?? []).map((row) => ({
                collectionId: row.collection_id,
                count: row.follower_count,
                countLabel: 'followers',
              }))}
            />
          </Suspense>
        </Section>

        <Section title="Links you found first">
          <Suspense fallback={null}>
            <RecapLinkList
              rows={(recap.firstLinksMostInteractions ?? []).map((row) => ({
                url: row.url,
                count: row.interaction_count,
                countLabel: 'others joined in',
              }))}
            />
          </Suspense>
        </Section>

        <Section title="People you shared the most with">
          <Suspense fallback={null}>
            <RecapUserList
              rows={(recap.topReferredTo ?? []).map((row) => ({
                did: row.referred_did,
                count: row.cards_via_you,
                countLabel: 'cards via you',
              }))}
            />
          </Suspense>
        </Section>

        <Section title="People who pointed you to the most">
          <Suspense fallback={null}>
            <RecapUserList
              rows={(recap.topReferredBy ?? []).map((row) => ({
                did: row.referrer_did,
                count: row.cards_referred,
                countLabel: 'cards via them',
              }))}
            />
          </Suspense>
        </Section>

        <Section title="Most URL overlap with">
          <Suspense fallback={null}>
            <RecapUserList
              rows={(recap.topUrlOverlap ?? []).map((row) => ({
                did: row.other_did,
                count: row.shared_urls,
                countLabel: 'shared links',
              }))}
            />
          </Suspense>
        </Section>

        <Section title="Open collections you contributed to">
          <Suspense fallback={null}>
            <RecapCollectionList
              rows={(recap.openCollectionsContributedTo ?? []).map((row) => ({
                collectionId: row.collection_id,
                count: row.contribution_count,
                countLabel: 'contributions',
              }))}
            />
          </Suspense>
        </Section>

        {Object.keys(recap.errors).length > 0 && (
          <Text c="dimmed" fz="xs">
            Some stats failed to load: {Object.keys(recap.errors).join(', ')}
          </Text>
        )}
      </Stack>
    </Container>
  );
}
