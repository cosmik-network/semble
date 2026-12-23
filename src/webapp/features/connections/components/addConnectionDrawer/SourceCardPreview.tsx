'use client';

import {
  Anchor,
  Card,
  CloseButton,
  Group,
  Image,
  Skeleton,
  Stack,
  Text,
  Tooltip,
} from '@mantine/core';
import { useQuery } from '@tanstack/react-query';
import { createSembleClient } from '@/services/client.apiClient';
import {
  getDomain,
  isCollectionPage,
  parseCollectionPage,
} from '@/lib/utils/link';
import useCollectionPreview from '@/features/collections/lib/queries/useCollectionPreview';
import CollectionSourcePreview from './CollectionSourcePreview';

// UrlSearchInput's field height, so swapping to the preview doesn't shift
export const ROW_HEIGHT = 'calc(2.625rem * var(--mantine-scale) + 5px)';

function SourceCardPreviewSkeleton() {
  return (
    <Card withBorder component="article" p={'xs'} radius={'lg'}>
      <Group gap="xs" wrap="nowrap" mih={ROW_HEIGHT}>
        <Skeleton width={45} height={45} radius={'md'} />
        <Stack gap={0} style={{ flex: 1 }}>
          <Skeleton height={21.5} width="80%" radius="sm" />
          <Skeleton height={18.5} width="60%" radius="sm" mt={4} />
        </Stack>
      </Group>
    </Card>
  );
}

interface Props {
  sourceUrl: string;
  onRemove?: () => void;
}

export default function SourceCardPreview(props: Props) {
  const page = isCollectionPage(props.sourceUrl)
    ? parseCollectionPage(props.sourceUrl)
    : null;
  const { data: collection, isLoading: isLoadingCollection } =
    useCollectionPreview({
      handle: page?.handle ?? '',
      rkey: page?.rkey ?? '',
      enabled: !!page,
    });

  const { data, isLoading: isLoadingMetadata } = useQuery({
    queryKey: ['url metadata', props.sourceUrl],
    queryFn: async () => {
      const client = createSembleClient();
      return client.getUrlMetadata({ url: props.sourceUrl });
    },
    // A collection that can't be loaded shows as a plain link
    enabled: !!props.sourceUrl && !isLoadingCollection && !collection,
  });

  if (collection) {
    return (
      <CollectionSourcePreview
        url={props.sourceUrl}
        collection={collection}
        onRemove={props.onRemove}
      />
    );
  }

  if (isLoadingCollection || isLoadingMetadata) {
    return <SourceCardPreviewSkeleton />;
  }

  return (
    <Card withBorder component="article" p={'xs'} radius={'lg'}>
      <Group gap="xs" wrap="nowrap" mih={ROW_HEIGHT}>
        {data?.metadata?.imageUrl && (
          <Card
            p={0}
            radius={'md'}
            withBorder
            w={45}
            h={45}
            style={{ flexShrink: 0 }}
          >
            <Image
              src={data.metadata.imageUrl}
              alt={`${data.metadata.title} social preview image`}
              w={'100%'}
              h={'100%'}
              fit="cover"
            />
          </Card>
        )}
        <Stack gap={0} style={{ flex: 1, minWidth: 0 }}>
          <Text fw={500} lineClamp={1} c={'bright'}>
            {data?.metadata?.title || props.sourceUrl}
          </Text>
          <Tooltip label={props.sourceUrl}>
            <Anchor
              href={props.sourceUrl}
              target="_blank"
              c={'gray'}
              fz={'sm'}
              lineClamp={1}
              w="fit-content"
              onClick={(e) => e.stopPropagation()}
            >
              {getDomain(props.sourceUrl)}
            </Anchor>
          </Tooltip>
        </Stack>
        {props.onRemove && (
          <CloseButton
            radius="xl"
            size="md"
            onClick={props.onRemove}
            aria-label="Remove URL"
          />
        )}
      </Group>
    </Card>
  );
}
