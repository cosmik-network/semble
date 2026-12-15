'use client';

import { Grid, GridCol } from '@mantine/core';
import { useNavbarContext } from '@/providers/navbar';
import { useSettings } from '@/providers/settings';
import AnnotationCardSkeleton from '@/features/cards/components/annotationCard/Skeleton.AnnotationCard';

export default function SembleAnnotationsContainerSkeleton() {
  const { desktopOpened } = useNavbarContext();
  const { settings } = useSettings();
  const isGrid = settings.cardView === 'grid';

  return (
    <Grid gap={settings.cardView === 'list' ? 0 : 'xs'}>
      {Array.from({ length: 8 }).map((_, i) => (
        <GridCol
          key={i}
          span={{
            base: 12,
            xs: !isGrid ? 12 : desktopOpened ? 12 : 6,
            sm: !isGrid ? 12 : desktopOpened ? 6 : 4,
            md: !isGrid ? 12 : 4,
            lg: !isGrid ? 12 : 3,
          }}
        >
          <AnnotationCardSkeleton />
        </GridCol>
      ))}
    </Grid>
  );
}
