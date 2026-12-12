import type { RecapResponse } from '../types';

/**
 * Curator archetypes for the personal 2026 recap.
 *
 * Classification is deterministic: compute ratios from the recap scalars,
 * check archetype conditions in rarity order, first hit wins. Thresholds
 * are calibrated against the network-wide top-20 cutoffs (see
 * features/recap/data/) so "high" means top-of-network behavior, not just
 * above-average:
 *
 * - catalyst:   #20 community organizer has 8 contributions received
 * - collaborator: #20 collaborator has 10 contributions made
 * - scout:     #20 trend setter has 84 first-interacted links
 * - connector: #20 connector has 64 connections created
 *
 * Rarity order (first match wins): getting others to contribute to your
 * open collections and being first-to-find links are structurally rarer
 * than connecting or collection-tending, which engaged users drift into.
 * Archivist is the fallback.
 */

export const ARCHETYPES = {
  CATALYST: {
    label: 'Catalyst',
    description:
      'Your open collections draw people in — others contributed to what you built.',
  },
  SCOUT: {
    label: 'Scout',
    description:
      'You find things first — a big share of your saves were links nobody else had touched yet.',
  },
  CONNECTOR: {
    label: 'Connector',
    description:
      'You link ideas together — connections are a natural part of how you save.',
  },
  COLLABORATOR: {
    label: 'Collaborator',
    description:
      "You show up in other people's open collections, adding to what they started.",
  },
  GARDENER: {
    label: 'Gardener',
    description:
      'You tend collections — organizing your saves into curated, growing spaces.',
  },
  ARCHIVIST: {
    label: 'Archivist',
    description:
      'You save voraciously and follow sparingly — the library is yours.',
  },
} as const;

export type Archetype = keyof typeof ARCHETYPES;

/** First row/column of a scalar count query, as a number (null → 0). */
function count(
  rows: Record<string, string | number>[] | null | undefined,
): number {
  if (!rows || rows.length === 0) return 0;
  return Number(Object.values(rows[0])[0] ?? 0);
}

export function classifyArchetype(recap: RecapResponse): Archetype {
  const saves = count(recap.cardsCreated);
  const connections = count(recap.connectionsCreated);
  const collections = count(recap.collectionsCreated);
  const firstSaves = count(recap.linksFirstInteracted);
  const contributionsReceived = count(
    recap.openCollectionContributionsReceived,
  );
  const contributionsMade = (recap.openCollectionsContributedTo ?? []).reduce(
    (sum, row) => sum + Number(row.contribution_count),
    0,
  );
  const curatesOpenCollections =
    (recap.topOpenCollectionsByContributions ?? []).length > 0;

  // Min-saves guard: ratios are meaningless on tiny accounts.
  const enoughSaves = saves >= 20;

  if (contributionsReceived >= 5) return 'CATALYST';
  if (enoughSaves && firstSaves >= 5 && firstSaves / saves >= 0.1) {
    return 'SCOUT';
  }
  if (enoughSaves && connections >= 15 && connections / saves >= 0.15) {
    return 'CONNECTOR';
  }
  if (contributionsMade >= 5) return 'COLLABORATOR';
  if (
    curatesOpenCollections ||
    (collections >= 3 && saves / Math.max(collections, 1) <= 25)
  ) {
    return 'GARDENER';
  }
  return 'ARCHIVIST';
}
