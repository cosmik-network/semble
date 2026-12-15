import { Grid, GridCol, Group, Skeleton, Stack } from '@mantine/core';

export function ConnectionListSkeleton() {
  return (
    <Grid gap="xl" mx={'auto'} maw={600} w={'100%'}>
      {[...Array(3)].map((_, i) => (
        <GridCol key={i} span={12}>
          <Stack gap={'xs'}>
            <Skeleton height={80} radius={'lg'} />
            <Skeleton height={200} radius={'lg'} />
          </Stack>
        </GridCol>
      ))}
    </Grid>
  );
}

export default function ConnectionsContainerSkeleton() {
  return (
    <Stack gap={'md'} align="center">
      <Group justify="space-between" w={'100%'} maw={600}>
        <Skeleton height={36} width={132} radius={'xl'} />
        <Skeleton height={36} width={95} radius={'xl'} />
      </Group>
      <ConnectionListSkeleton />
    </Stack>
  );
}
