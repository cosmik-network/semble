'use client';

import { Card, Group, Image, Stack, Text } from '@mantine/core';
import { useState } from 'react';
import { LinkAnchor } from '@/components/link/MantineLink';
import { getDomain } from '@/lib/utils/link';

interface Props {
  url: string;
  href: string;
  title?: string;
  imageUrl?: string;
}

export default function AnnotationSourceRow(props: Props) {
  const [imageError, setImageError] = useState(false);

  return (
    <Group gap="xs" wrap="nowrap" miw={0}>
      {props.imageUrl && !imageError && (
        <Card
          p={0}
          radius="md"
          withBorder
          w={45}
          h={45}
          style={{ flexShrink: 0 }}
        >
          <Image
            loading="lazy"
            decoding="async"
            src={props.imageUrl}
            alt={`${props.url} social preview image`}
            h="100%"
            fit="cover"
            onError={() => setImageError(true)}
          />
        </Card>
      )}
      <Stack gap={0} miw={0}>
        {props.title && (
          <Text fz="sm" fw={500} c="bright" truncate>
            {props.title}
          </Text>
        )}
        <LinkAnchor
          href={props.href}
          fz="sm"
          c="gray"
          lineClamp={1}
          w="fit-content"
          maw="100%"
        >
          {getDomain(props.url)}
        </LinkAnchor>
      </Stack>
    </Group>
  );
}
