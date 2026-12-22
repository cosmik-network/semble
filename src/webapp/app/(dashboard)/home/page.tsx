import MyFeedContainer from '@/features/feeds/containers/myFeedContainer/MyFeedContainer';
import HomeOnboardingBanner from '@/features/onboarding/components/homeOnboardingBanner/HomeOnboardingBanner';
import HomeRecapBanner from '@/features/recap/components/recapBanner/HomeRecapBanner';
import NetworkRecapBanner from '@/features/recap/components/recapBanner/NetworkRecapBanner';
import PicksOf2026Banner from '@/features/collections/components/picksOf2026Banner/PicksOf2026Banner';
import { PICKS_OF_2026_DISMISSED_COOKIE } from '@/features/collections/lib/picksOf2026';
import { getServerFeatureFlags } from '@/lib/serverFeatureFlags';
import { getServerSession } from '@/lib/auth/dal.server';
import { Box, Container } from '@mantine/core';
import { cookies } from 'next/headers';
import { Fragment, Suspense } from 'react';
import styles from './home.module.css';

export default async function Page() {
  // Unresolved sessions get neither, as the client may yet log them in
  const [session, flags, cookieStore] = await Promise.all([
    getServerSession(),
    getServerFeatureFlags(),
    cookies(),
  ]);
  const picksBanner = flags.picksOf2026 &&
    !cookieStore.has(PICKS_OF_2026_DISMISSED_COOKIE) && (
      <PicksOf2026Banner hideIfMine dismissible />
    );

  return (
    <Fragment>
      {session.status !== 'unresolved' && (
        <Suspense fallback={null}>
          {/* Aligned with the feed column inside MyFeedContainer (maw 600, centered) */}
          <Container px="xs" size="xl">
            <Box
              maw={600}
              mx="auto"
              w="100%"
              mb="lg"
              className={styles.bannerSlot}
            >
              {session.status === 'authenticated' ? (
                <>
                  <HomeOnboardingBanner />
                  {/* Its own boundary, so the setup banner never waits on the
                      recap. The picks wait with it, or it would push them down */}
                  <Suspense fallback={null}>
                    <HomeRecapBanner />
                    {picksBanner}
                  </Suspense>
                </>
              ) : (
                <>
                  <NetworkRecapBanner placement="home-network" />
                  {picksBanner}
                </>
              )}
            </Box>
          </Container>
        </Suspense>
      )}
      <MyFeedContainer />
    </Fragment>
  );
}
