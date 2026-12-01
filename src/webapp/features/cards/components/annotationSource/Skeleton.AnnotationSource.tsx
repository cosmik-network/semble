import { Group, Skeleton, Stack } from '@mantine/core';

export default function AnnotationSourceSkeleton() {
  return (
    <Group gap="xs" wrap="nowrap">
      <Skeleton w={45} h={45} radius="md" />
      <Stack gap={5} flex={1}>
        <Skeleton w={80} h={14} />
        <Skeleton w="70%" h={14} />
      </Stack>
    </Group>
  );
}
