'use client';

import { useEffect, useRef } from 'react';
import { Container, Stack } from '@mantine/core';
import { ErrorBoundary } from 'react-error-boundary';
import { useAuth } from '@/hooks/useAuth';
import { useFeatureFlags } from '@/lib/clientFeatureFlags';
import { useNavHistory } from '@/providers/navHistory';
import { resolveEntrySource } from '@/features/analytics/pageVisit';
import { startExploreVisit } from '../../lib/analytics';
import ErrorState from '@/components/contentDisplay/errorState/ErrorState';
import ExploreCards from '../../components/exploreCards/ExploreCards';
import ExplorePicksOf2026 from '../../components/explorePicksOf2026/ExplorePicksOf2026';
import ExploreCollections from '../../components/exploreCollections/ExploreCollections';
import ExploreProfiles from '../../components/exploreProfiles/ExploreProfiles';
import ExploreFeeds from '../../components/exploreFeeds/ExploreFeeds';
import ExploreProfilesSkeleton from '../../components/exploreProfiles/Skeleton.ExploreProfiles';

interface Props {
  /** From the server, so the shelf is there before the client's flags load */
  showPicksOf2026: boolean;
}

export default function ExploreContainer(props: Props) {
  const { isAuthenticated, isLoading: isAuthLoading } = useAuth();
  const { canGoBack } = useNavHistory();
  const { data: featureFlags } = useFeatureFlags();
  // The server can't identify a user whose token has expired; the client can
  const showPicksOf2026 = props.showPicksOf2026 || featureFlags?.picksOf2026;
  const startedRef = useRef(false);

  // Waits for auth so is_logged_in is accurate
  useEffect(() => {
    if (isAuthLoading || startedRef.current) return;
    startedRef.current = true;

    startExploreVisit({
      is_logged_in: isAuthenticated,
      // Nothing links here with a `ref`, so this tells in-app arrivals
      // (`other`) from direct loads (`external`)
      entry_source: resolveEntrySource(null, canGoBack),
    });
  }, [isAuthLoading, isAuthenticated, canGoBack]);

  return (
    <Container p="xs" size="xl">
      <Stack gap={80}>
        {showPicksOf2026 && (
          <ErrorBoundary fallback={null}>
            <ExplorePicksOf2026 />
          </ErrorBoundary>
        )}

        <ErrorBoundary fallback={<ErrorState message="Could not load cards" />}>
          <ExploreCards />
        </ErrorBoundary>

        <ErrorBoundary
          fallback={<ErrorState message="Could not load collections" />}
        >
          <ExploreCollections />
        </ErrorBoundary>

        <ErrorBoundary
          fallback={<ErrorState message="Could not load profiles" />}
        >
          {isAuthLoading ? (
            <ExploreProfilesSkeleton />
          ) : (
            isAuthenticated && <ExploreProfiles />
          )}
        </ErrorBoundary>

        <ErrorBoundary fallback={<ErrorState message="Could not load feeds" />}>
          <ExploreFeeds />
        </ErrorBoundary>
      </Stack>
    </Container>
  );
}
