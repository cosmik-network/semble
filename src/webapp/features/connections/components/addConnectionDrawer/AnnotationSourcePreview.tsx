'use client';

import type { AnnotationDisplay } from '@/features/cards/lib/annotation';
import {
  Anchor,
  Blockquote,
  Card,
  CloseButton,
  Group,
  Stack,
  Text,
  Tooltip,
} from '@mantine/core';
import { BsHighlighter } from 'react-icons/bs';
import { getDomain } from '@/lib/utils/link';
import { annotationQuote } from '@/features/cards/lib/annotation';

interface Props {
  annotation: AnnotationDisplay;
  /** When provided the preview shows a remove button (search-picked slots) */
  onRemove?: () => void;
}

/** An annotation filling a connection slot (fixed source or search pick) */
export default function AnnotationSourcePreview(props: Props) {
  const quote = annotationQuote(props.annotation);

  return (
    <Card withBorder component="article" p={'xs'} radius={'lg'}>
      <Group gap="xs" align="flex-start" wrap="nowrap" justify="space-between">
        <Stack gap={4} style={{ flex: 1 }}>
          <Blockquote
            color="blue"
            iconSize={20}
            icon={<BsHighlighter />}
            styles={{ root: { marginTop: 0, marginBottom: 0 } }}
          >
            <Text size="sm" fs="italic" lineClamp={2}>
              {quote || props.annotation.url}
            </Text>
          </Blockquote>
          <Tooltip label={props.annotation.url}>
            <Anchor
              href={props.annotation.url}
              target="_blank"
              c="gray"
              fz={'sm'}
              lineClamp={1}
              w="fit-content"
              onClick={(e) => e.stopPropagation()}
            >
              {getDomain(props.annotation.url)}
            </Anchor>
          </Tooltip>
        </Stack>
        {props.onRemove && (
          <CloseButton
            aria-label="Remove annotation"
            onClick={props.onRemove}
            mt={4}
          />
        )}
      </Group>
    </Card>
  );
}
