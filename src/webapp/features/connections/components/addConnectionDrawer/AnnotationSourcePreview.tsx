'use client';

import {
  Anchor,
  Card,
  CloseButton,
  Group,
  Image,
  Stack,
  Text,
  ThemeIcon,
  Tooltip,
} from '@mantine/core';
import { useState } from 'react';
import { LuHighlighter } from 'react-icons/lu';
import { getDomain } from '@/lib/utils/link';
import {
  type AnnotationDisplay,
  annotationQuote,
} from '@/features/cards/lib/annotation';
import { useUrlMetadataQuery } from '@/features/cards/lib/queries/useUrlMetadata';
import AnnotationPassage from '@/features/cards/components/annotationPassage/AnnotationPassage';
import { ROW_HEIGHT } from './SourceCardPreview';

interface Props {
  annotation: AnnotationDisplay;
  /** When provided the preview shows a remove button (search-picked slots) */
  onRemove?: () => void;
}

/**
 * An annotation filling a connection slot (fixed source or search pick): the
 * search row it was picked from, at the size of a link slot
 */
export default function AnnotationSourcePreview(props: Props) {
  const quote = annotationQuote(props.annotation);
  const { data } = useUrlMetadataQuery({ url: props.annotation.url });
  const imageUrl = data?.metadata.imageUrl;
  // Remember which src failed, so a new imageUrl gets its own try
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const showImage = !!imageUrl && failedSrc !== imageUrl;

  return (
    <Card withBorder component="article" p={'xs'} radius={'lg'}>
      <Group gap="xs" wrap="nowrap" mih={ROW_HEIGHT}>
        {showImage ? (
          <Card
            p={0}
            radius={'md'}
            withBorder
            w={45}
            h={45}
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
          <ThemeIcon variant="light" color="gray" size={45} radius="md">
            <LuHighlighter size={18} />
          </ThemeIcon>
        )}
        <Stack gap={0} style={{ flex: 1, minWidth: 0 }}>
          {quote ? (
            <AnnotationPassage quote={quote} lineClamp={1} size="md" />
          ) : (
            <Text c={'bright'} lineClamp={1}>
              {('note' in props.annotation && props.annotation.note) ||
                'Annotation'}
            </Text>
          )}
          <Group gap={5} wrap="nowrap" miw={0} c={'gray'}>
            <LuHighlighter size={12} style={{ flexShrink: 0 }} />
            <Text span c={'gray'} fz={'sm'} lineClamp={1}>
              Annotation on{' '}
              <Tooltip label={props.annotation.url}>
                <Anchor
                  href={props.annotation.url}
                  target="_blank"
                  c={'gray'}
                  inherit
                  onClick={(e) => e.stopPropagation()}
                >
                  {getDomain(props.annotation.url)}
                </Anchor>
              </Tooltip>
            </Text>
          </Group>
        </Stack>
        {props.onRemove && (
          <CloseButton
            radius="xl"
            size="md"
            onClick={props.onRemove}
            aria-label="Remove annotation"
          />
        )}
      </Group>
    </Card>
  );
}
