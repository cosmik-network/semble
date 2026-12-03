import { Card, Group, Image, Stack, Text, ThemeIcon } from '@mantine/core';
import { LuHighlighter } from 'react-icons/lu';
import { useState } from 'react';
import type { AnnotationCard } from '@semble/types';
import { getDomain } from '@/lib/utils/link';
import { annotationQuote } from '../../lib/annotation';
import { useUrlMetadataQuery } from '../../lib/queries/useUrlMetadata';
import AnnotationPassage from '../annotationPassage/AnnotationPassage';

interface Props {
  annotation: AnnotationCard;
}

// An annotation as one row of a search or picker list: its page's thumbnail,
// then the passage, then what it is and where
export default function AnnotationOptionRow(props: Props) {
  const quote = annotationQuote(props.annotation);
  const { data } = useUrlMetadataQuery({ url: props.annotation.url });
  const imageUrl = data?.metadata.imageUrl;
  // Remember which src failed, so a new imageUrl gets its own try
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const showImage = !!imageUrl && failedSrc !== imageUrl;

  return (
    <Group gap={'xs'} align="center" wrap="nowrap">
      {showImage ? (
        <Card
          p={0}
          radius="md"
          withBorder
          w={35}
          h={35}
          style={{ flexShrink: 0 }}
        >
          <Image
            src={imageUrl}
            alt=""
            w={'100%'}
            h={'100%'}
            fit="cover"
            onError={() => setFailedSrc(imageUrl)}
          />
        </Card>
      ) : (
        <ThemeIcon variant="light" color="gray" size={35} radius="md">
          <LuHighlighter size={16} />
        </ThemeIcon>
      )}
      <Stack gap={0} flex={1} miw={0}>
        {quote ? (
          <AnnotationPassage quote={quote} lineClamp={1} />
        ) : (
          <Text c={'bright'} lineClamp={1} size="sm">
            {props.annotation.note || 'Annotation'}
          </Text>
        )}
        <Group gap={4} wrap="nowrap" miw={0}>
          <LuHighlighter
            size={11}
            color="var(--mantine-color-gray-text)"
            style={{ flexShrink: 0 }}
          />
          <Text c={'gray'} lineClamp={1} size="xs">
            Annotation on {getDomain(props.annotation.url)}
          </Text>
        </Group>
      </Stack>
    </Group>
  );
}
