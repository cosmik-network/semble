'use client';

import { Anchor, Blockquote, Card, Group, Stack, Text } from '@mantine/core';
import { BsHighlighter } from 'react-icons/bs';
import { IoLinkOutline } from 'react-icons/io5';
import { TbPlugConnected } from 'react-icons/tb';
import Link from 'next/link';
import { getDomain, getSembleHref } from '@/lib/utils/link';
import useAnnotation from '@/features/cards/lib/queries/useAnnotation';
import useUrlMetadata from '@/features/cards/lib/queries/useUrlMetadata';
import AnnotationCardActions from '@/features/cards/components/annotationCardActions/AnnotationCardActions';
import EmptyState from '@/components/contentDisplay/emptyState/EmptyState';
import { BsExclamation } from 'react-icons/bs';
import { CardSaveSource } from '@/features/analytics/types';

interface Props {
  url: string;
  /** Exact text of the annotation's TextQuoteSelector */
  exact: string;
  /** The passage's stable content ID */
  cid: string;
  /** The card the viewer arrived through — credited on save */
  viaCardId?: string;
}

/**
 * The header of the annotation page: the passage itself, the page it was
 * quoted from, entity-level counts, and the save/connect affordances —
 * the annotation analog of the URL semble page header.
 */
export default function AnnotationHeader(props: Props) {
  const { data, isError, isPending } = useAnnotation({ cid: props.cid });
  const { data: urlData } = useUrlMetadata({ url: props.url });

  const annotation = data?.annotation;

  if (isError) {
    return (
      <EmptyState message="Could not load annotation" icon={BsExclamation} />
    );
  }

  if (!isPending && !annotation) {
    return (
      <EmptyState
        message="No annotation found for this passage"
        icon={BsHighlighter}
      />
    );
  }

  const domain = getDomain(props.url);

  return (
    <Card radius={'lg'} withBorder p={'sm'}>
      <Stack gap={'sm'}>
        <Blockquote
          color="blue"
          iconSize={26}
          icon={<BsHighlighter />}
          styles={{ root: { marginTop: 0, marginBottom: 0 } }}
        >
          <Text fs="italic" lineClamp={6}>
            {props.exact}
          </Text>
        </Blockquote>

        <Anchor
          component={Link}
          href={getSembleHref(props.url)}
          size="sm"
          c="dimmed"
          truncate
        >
          {urlData?.metadata.title
            ? `${urlData.metadata.title} (${domain})`
            : domain}
        </Anchor>

        {annotation && (
          <Group justify="space-between" align="center" wrap="nowrap">
            <Group gap={'xs'} c="dimmed">
              <Group gap={4} wrap="nowrap">
                <IoLinkOutline size={14} />
                <Text fz="xs" fw={500}>
                  {annotation.libraryCount}{' '}
                  {annotation.libraryCount === 1 ? 'save' : 'saves'}
                </Text>
              </Group>
              <Group gap={4} wrap="nowrap">
                <TbPlugConnected size={14} />
                <Text fz="xs" fw={500}>
                  {annotation.connectionCount ?? 0}{' '}
                  {(annotation.connectionCount ?? 0) === 1
                    ? 'connection'
                    : 'connections'}
                </Text>
              </Group>
            </Group>

            <AnnotationCardActions
              annotation={annotation}
              viaCardId={props.viaCardId}
              analyticsContext={{
                saveSource: CardSaveSource.SEMBLE_PAGE,
                pagePath: '/annotation',
              }}
            />
          </Group>
        )}
      </Stack>
    </Card>
  );
}
