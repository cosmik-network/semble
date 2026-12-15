import { Card, Group, Skeleton, Stack } from '@mantine/core';
import AnnotationSourceSkeleton from '../annotationSource/Skeleton.AnnotationSource';

export default function AnnotationCardSkeleton() {
  return (
    <Card radius={'lg'} p={'sm'} h="100%" withBorder>
      <Stack justify="space-between" flex={1} gap={'md'}>
        {/* Passage */}
        <Stack gap={'xs'}>
          <Skeleton w={'100%'} h={14} />
          <Skeleton w={'100%'} h={14} />
          <Skeleton w={'60%'} h={14} />
        </Stack>

        <Stack gap={'md'}>
          <AnnotationSourceSkeleton />

          {/* Actions */}
          <Group justify="space-between">
            <Group gap={'xs'}>
              <Skeleton w={30} h={30} radius={'xl'} />
              <Skeleton w={30} h={30} radius={'xl'} />
            </Group>
            <Skeleton w={30} h={30} radius={'xl'} />
          </Group>
        </Stack>
      </Stack>
    </Card>
  );
}
