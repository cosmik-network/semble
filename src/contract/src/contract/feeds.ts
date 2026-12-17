import { initContract } from '@ts-rest/core';
import { z } from 'zod';
import {
  paths,
  UrlTypeSchema,
  ActivitySourceSchema,
  TagMatchSchema,
  GetGlobalFeedResponseSchema,
} from '@semble/types';

const c = initContract();

const FeedQuery = z.object({
  page: z.coerce.number().optional(),
  limit: z.coerce.number().optional(),
  urlType: UrlTypeSchema.optional(),
  source: ActivitySourceSchema.optional(),
  // Accept a single value or an array; normalize to an array
  activityTypes: z
    .union([z.string(), z.array(z.string())])
    .optional()
    .transform((val) => (val === undefined ? undefined : [val].flat())),
  actorIds: z
    .union([z.string(), z.array(z.string())])
    .optional()
    .transform((val) => (val === undefined ? undefined : [val].flat())),
  includeKnownBots: z.coerce.boolean().optional(),
  // Filter activities by #tags in the text most relevant to each activity
  // type: the collected annotation card's note or the actor's note on the URL
  // card, the descriptions of the collections in this activity, the
  // connection note, or any batched annotation note
  tags: z
    .union([z.string(), z.array(z.string())])
    .optional()
    .transform((val) => (val === undefined ? undefined : [val].flat())),
  // How multiple tags combine: ANY (default) matches if any tag is present,
  // ALL requires every tag
  tagMatch: TagMatchSchema.optional(),
});

export const feedsContract = c.router(
  {
    globalFeed: {
      method: 'GET',
      path: paths.globalFeed,
      query: FeedQuery.extend({
        beforeActivityId: z.string().optional(),
      }),
      responses: { 200: GetGlobalFeedResponseSchema },
      summary: 'Get global feed',
      description:
        'Returns a paginated activity feed across all users, ordered by recency, with optional filters.',
    },
    gemFeed: {
      method: 'GET',
      path: paths.gemFeed,
      query: FeedQuery,
      responses: { 200: GetGlobalFeedResponseSchema },
      summary: 'Get gem feed',
      description:
        'Returns a curated feed of highly-saved URLs (gems), ordered by library count.',
      metadata: { internal: true } as const,
    },
    followingFeed: {
      method: 'GET',
      path: paths.followingFeed,
      query: FeedQuery.extend({
        beforeActivityId: z.string().optional(),
      }),
      responses: { 200: GetGlobalFeedResponseSchema },
      summary: 'Get following feed',
      description:
        'Returns an activity feed of users and collections the authenticated user follows.',
    },
    bskyFollowingFeed: {
      method: 'GET',
      path: paths.bskyFollowingFeed,
      query: FeedQuery.omit({ actorIds: true }).extend({
        beforeActivityId: z.string().optional(),
        identifier: z.string().optional(),
      }),
      responses: { 200: GetGlobalFeedResponseSchema },
      summary: 'Get Bluesky following feed',
      description:
        'Returns an activity feed of the Semble users a given account follows on Bluesky. Defaults to the authenticated user; pass `identifier` (DID or handle) to view another account’s feed. Requires either authentication or `identifier`.',
    },
  },
  { strictStatusCodes: true },
);
