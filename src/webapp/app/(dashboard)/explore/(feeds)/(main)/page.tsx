import ExploreContainer from '@/features/explore/containers/exploreContainer/ExploreContainer';
import NetworkRecapBanner from '@/features/recap/components/recapBanner/NetworkRecapBanner';
import PicksOf2026Banner from '@/features/collections/components/picksOf2026Banner/PicksOf2026Banner';
import { getServerFeatureFlags } from '@/lib/serverFeatureFlags';
import { Container, SimpleGrid } from '@mantine/core';
import { Fragment, Suspense } from 'react';

export default async function Page() {
  const flags = await getServerFeatureFlags();

  return (
    <Fragment>
      {/* One boundary for both, so the picks banner never jumps from full
          width to half when the recap streams in */}
      <Suspense fallback={null}>
        <ExploreBanners />
      </Suspense>
      <ExploreContainer showPicksOf2026={flags.picksOf2026} />
    </Fragment>
  );
}

async function ExploreBanners() {
  const flags = await getServerFeatureFlags();
  if (!flags.recap2026 && !flags.picksOf2026) return null;

  return (
    <Container p="xs" pb="sm" size="xl">
      <SimpleGrid
        minColWidth="min(100%, 24rem)"
        autoFlow="auto-fit"
        spacing="sm"
      >
        <NetworkRecapBanner placement="explore" />
        {flags.picksOf2026 && <PicksOf2026Banner />}
      </SimpleGrid>
    </Container>
  );
}
