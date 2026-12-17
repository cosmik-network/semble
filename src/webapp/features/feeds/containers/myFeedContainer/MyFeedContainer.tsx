'use client';

import { Fragment, Suspense } from 'react';
import {
  Box,
  Button,
  Card,
  Container,
  Group,
  Stack,
  Text,
} from '@mantine/core';
import { FaBluesky } from 'react-icons/fa6';
import { LinkButton, LinkText } from '@/components/link/MantineLink';
import { useLoginHref } from '@/hooks/useLoginHref';
import { ActivitySource, ActivityType, UrlType } from '@semble/types';
import useGlobalFeed from '@/features/feeds/lib/queries/useGlobalFeed';
import useFollowingFeed from '@/features/feeds/lib/queries/useFollowingFeed';
import useBskyFollowingFeed from '@/features/feeds/lib/queries/useBskyFollowingFeed';
import { useSettings } from '@/providers/settings';
import { useFeatureFlags } from '@/lib/clientFeatureFlags';
import { useAuth } from '@/hooks/useAuth';
import { feedViewRequiresAuth } from '@/features/feeds/lib/feedOptions';
import { hasFeedFilters } from '@/features/feeds/lib/feedEmptyState';
import FeedLoginCta from '@/features/feeds/components/feedLoginCta/FeedLoginCta';
import PicksOf2026Banner from '@/features/collections/components/picksOf2026Banner/PicksOf2026Banner';
import { isPicksOf2026Tag } from '@/features/collections/lib/picksOf2026';
import {
  HomeFeedState,
  homeFeedStateFromSettings,
  trackHomeFeedFiltersCleared,
} from '@/features/feeds/lib/analytics';
import FeedList from './FeedList';
import MyFeedContainerSkeleton from './Skeleton.MyFeedContainer';
import { BiRightArrowAlt } from 'react-icons/bi';

/** The filter arguments every feed query takes. */
interface FeedFilters {
  urlType?: UrlType;
  source?: ActivitySource;
  activityTypes?: ActivityType[];
  tags?: string[];
  includeKnownBots: boolean;
}

interface ViewProps {
  filters: FeedFilters;
  feedState: HomeFeedState;
  hasFilters: boolean;
  onClearFilters: () => void;
}

/*
 * One component per view, each mounting only its own query: react-query omits
 * `enabled` from `UseSuspenseInfiniteQueryOptions`, so a suspense query cannot
 * be held back once its component has called it. A single component calling
 * all three would request — and suspend on — the global feed while showing one
 * of the other two.
 */
function GlobalFeed(props: ViewProps) {
  const query = useGlobalFeed(props.filters);

  return (
    <FeedList
      query={query}
      view="global"
      feedState={props.feedState}
      urlType={props.filters.urlType}
      hasFilters={props.hasFilters}
      onClearFilters={props.onClearFilters}
    />
  );
}

function FollowingFeed(props: ViewProps) {
  const query = useFollowingFeed(props.filters);

  return (
    <FeedList
      query={query}
      view="following"
      feedState={props.feedState}
      urlType={props.filters.urlType}
      hasFilters={props.hasFilters}
      onClearFilters={props.onClearFilters}
    />
  );
}

function BskyFollowingFeed(props: ViewProps & { identifier?: string }) {
  const query = useBskyFollowingFeed({
    ...props.filters,
    identifier: props.identifier,
  });

  return (
    <FeedList
      query={query}
      view="bskyFollowing"
      feedState={props.feedState}
      urlType={props.filters.urlType}
      hasFilters={props.hasFilters}
      onClearFilters={props.onClearFilters}
    />
  );
}

/**
 * Whose follows a guest is reading, and the way back to the prompt — without
 * it a mistyped handle sits in settings with nothing to undo it.
 */
function GuestBskyHandleBar(props: { handle: string; onChange: () => void }) {
  const loginHref = useLoginHref();

  return (
    <Container p="xs" pb={0} size="xl">
      <Card
        radius="lg"
        p={'sm'}
        maw={600}
        mx="auto"
        w="100%"
        bg="light-dark(var(--mantine-color-gray-1), var(--mantine-color-dark-6))"
      >
        <Stack gap="sm">
          <Group gap={'xs'} wrap="nowrap" miw={0}>
            <FaBluesky size={16} color="#0085ff" style={{ flexShrink: 0 }} />
            <Text fz="sm" fw={500} c="dimmed">
              {'Saves from people '}
              <LinkText
                span
                href={`/profile/${props.handle}`}
                fw={600}
                c="bright"
              >
                @{props.handle}
              </LinkText>
              {' follows on Bluesky'}
            </Text>
          </Group>
          <Group gap={'xs'} wrap="nowrap" justify="flex-start">
            <LinkButton
              href={loginHref}
              size="sm"
              radius="xl"
              variant="inverse"
              rightSection={<BiRightArrowAlt size={22} />}
            >
              Log in to use your account
            </LinkButton>
            <Button
              variant="default"
              size="sm"
              radius="xl"
              onClick={props.onChange}
            >
              Change handle
            </Button>
          </Group>
        </Stack>
      </Card>
    </Container>
  );
}

export default function MyFeedContainer() {
  const { settings, updateSetting, updateSettings, isHydrated } = useSettings();
  const { data: featureFlags } = useFeatureFlags();
  const { isAuthenticated } = useAuth();

  // Until localStorage has been read, `settings` still holds the defaults, and
  // mounting a feed now would request the wrong one — see the note above on why
  // a suspense query cannot be held back once mounted. Only a hard load of this
  // page reaches that state: `useSettings` reads the app-wide provider, which
  // has already hydrated by the time anything navigates here from inside.
  if (!isHydrated) return <MyFeedContainerSkeleton />;

  const filters: FeedFilters = {
    urlType: settings.feedUrlType ?? undefined,
    source: settings.feedSource ?? undefined,
    activityTypes: settings.feedActivityType
      ? [settings.feedActivityType]
      : undefined,
    tags: settings.feedTag ? [settings.feedTag] : undefined,
    includeKnownBots: settings.includeKnownBots,
  };

  const feedState = homeFeedStateFromSettings(settings);
  const viewProps: ViewProps = {
    filters,
    feedState,
    hasFilters: hasFeedFilters(settings),
    onClearFilters: () => {
      trackHomeFeedFiltersCleared(feedState, 'empty_state');
      updateSettings({
        feedUrlType: null,
        feedSource: null,
        feedActivityType: null,
        feedTag: null,
      });
    },
  };
  // A new list per feed, so list depth is reported per feed and positions
  // restart
  const feedKey = JSON.stringify(feedState);

  // `Dashboard` holds the whole tree behind a skeleton until the session
  // resolves, so `isAuthenticated` is settled by the time this mounts.
  const view = settings.feedView;

  // `following` can only 401 for a guest, so the CTA stands in for it. The
  // Bluesky view is answered for whichever account is named, so it is a real
  // feed as soon as a guest has given us a handle.
  if (feedViewRequiresAuth(view) && !isAuthenticated) {
    if (view !== 'bskyFollowing' || !settings.bskyHandle) {
      return <FeedLoginCta view={view} />;
    }

    return (
      <Suspense fallback={<MyFeedContainerSkeleton />}>
        <GuestBskyHandleBar
          handle={settings.bskyHandle}
          onChange={() => updateSetting('bskyHandle', null)}
        />
        <BskyFollowingFeed
          key={feedKey}
          {...viewProps}
          identifier={settings.bskyHandle}
        />
      </Suspense>
    );
  }

  const isPicksFilter =
    !!featureFlags?.picksOf2026 &&
    settings.feedTag !== null &&
    isPicksOf2026Tag(settings.feedTag);

  // The suspense `useGlobalFeed` throws would otherwise bubble past this
  // container to the nearest ancestor boundary, blanking the page during a
  // client-side transition from explore.
  return (
    <Fragment>
      {isPicksFilter && (
        <Container px="xs" size="xl">
          <Box maw={600} mx="auto" w="100%">
            <PicksOf2026Banner hideIfMine />
          </Box>
        </Container>
      )}
      <Suspense fallback={<MyFeedContainerSkeleton />}>
        {view === 'following' ? (
          <FollowingFeed key={feedKey} {...viewProps} />
        ) : view === 'bskyFollowing' ? (
          <BskyFollowingFeed key={feedKey} {...viewProps} />
        ) : (
          <GlobalFeed key={feedKey} {...viewProps} />
        )}
      </Suspense>
    </Fragment>
  );
}
