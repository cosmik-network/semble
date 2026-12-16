import ExploreContainer from '@/features/explore/containers/exploreContainer/ExploreContainer';
import NetworkRecapBanner from '@/features/recap/components/recapBanner/NetworkRecapBanner';
import { Container } from '@mantine/core';
import { Fragment, Suspense } from 'react';
import styles from './page.module.css';

export default async function Page() {
  return (
    <Fragment>
      <Suspense fallback={null}>
        <Container p="xs" pb="sm" size="xl" className={styles.bannerSlot}>
          <NetworkRecapBanner placement="explore" />
        </Container>
      </Suspense>
      <ExploreContainer />
    </Fragment>
  );
}
