import {
  AspectRatio,
  Card,
  Center,
  Group,
  Text,
  Image,
  Box,
  Stack,
} from '@mantine/core';
import { useScroller } from '@mantine/hooks';
import { BiWorld } from 'react-icons/bi';
import { getDomain } from '@/lib/utils/link';
import useCollection from '../../lib/queries/useCollection';
import { useState } from 'react';
import { UrlCard, isUrlCard } from '@semble/types';

interface Props {
  rkey: string;
  handle: string;
}

const CARD_WIDTH = 110;

function PreviewCard(props: { card: UrlCard }) {
  const [imageError, setImageError] = useState(false);
  const cardContent = props.card.cardContent;
  const domain = getDomain(cardContent.url);
  const hasImage = cardContent.imageUrl && !imageError;

  return (
    <Box w={CARD_WIDTH} miw={CARD_WIDTH}>
      <AspectRatio ratio={16 / 9}>
        {hasImage ? (
          <Card p={0} radius={'md'} withBorder>
            <Image
              src={cardContent.imageUrl}
              alt={`${cardContent.url} social preview image`}
              w={'100%'}
              h={'100%'}
              fit="cover"
              draggable={false}
              onError={() => setImageError(true)}
            />
          </Card>
        ) : (
          <Card p={'xs'} radius={'md'} withBorder>
            <Center my={'auto'}>
              <BiWorld size={24} color="var(--mantine-color-dimmed)" />
            </Center>
          </Card>
        )}
      </AspectRatio>
      <Stack gap={0} mt={6}>
        {cardContent.title ? (
          <Text c={'bright'} fz={12} fw={500} lineClamp={2}>
            {cardContent.title}
          </Text>
        ) : (
          <Text c={'gray'} fz={11} lineClamp={1}>
            {domain}
          </Text>
        )}
      </Stack>
    </Box>
  );
}

const FADE_WIDTH = 28;

export default function CollectionCardPreview(props: Props) {
  const { ref, dragHandlers, canScrollStart, canScrollEnd } = useScroller();

  const { data } = useCollection({
    rkey: props.rkey,
    handle: props.handle,
    limit: 6,
  });

  // Only URL cards render in the preview strip for now
  const cards = (data?.pages.flatMap((col) => col.urlCards) ?? []).filter(
    isUrlCard,
  );

  if (cards.length === 0) return null;

  // Fade the overflowing edges (left/right) instead of cutting them off,
  // toggled by whether there's more content to scroll in each direction.
  const maskImage =
    canScrollStart || canScrollEnd
      ? `linear-gradient(to right, ${
          canScrollStart ? 'transparent' : '#000'
        }, #000 ${FADE_WIDTH}px, #000 calc(100% - ${FADE_WIDTH}px), ${
          canScrollEnd ? 'transparent' : '#000'
        })`
      : undefined;

  return (
    <Box
      ref={ref}
      {...dragHandlers}
      style={{
        overflowX: 'auto',
        scrollbarWidth: 'none',
        msOverflowStyle: 'none',
        maskImage,
        WebkitMaskImage: maskImage,
      }}
    >
      <Group gap={'xs'} grow={cards.length > 2} wrap="nowrap" align="start">
        {cards.map((c) => (
          <PreviewCard key={c.id} card={c} />
        ))}
      </Group>
    </Box>
  );
}
