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
    <LinkAnchor href={props.href} c="inherit" underline="never" miw={0}>
      <Group gap="xs" wrap="nowrap">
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
          <Text fz="sm" c="gray" truncate>
            {getDomain(props.url)}
          </Text>
        </Stack>
      </Group>
    </LinkAnchor>
  );
}
