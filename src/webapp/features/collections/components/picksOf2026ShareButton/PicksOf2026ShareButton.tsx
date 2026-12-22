'use client';

import { Suspense } from 'react';
import { Box, Button } from '@mantine/core';
import { FaBluesky } from 'react-icons/fa6';
import { useAuth } from '@/hooks/useAuth';
import { useFeatureFlags } from '@/lib/clientFeatureFlags';
import useCollection from '../../lib/queries/useCollection';
import {
  getPicksOf2026BlueskyHref,
  isPicksOf2026Collection,
} from '../../lib/picksOf2026';
import { trackCollectionAction } from '../../lib/analytics';

const BLUESKY_BLUE = '#0085ff';

interface Props {
  handle: string;
  rkey: string;
}

export default function PicksOf2026ShareButton(props: Props) {
  return (
    <Suspense fallback={null}>
      <ShareButton handle={props.handle} rkey={props.rkey} />
    </Suspense>
  );
}

function ShareButton(props: Props) {
  const { data } = useCollection({ rkey: props.rkey, handle: props.handle });
  const { user } = useAuth();
  const { data: featureFlags } = useFeatureFlags();
  const collection = data.pages[0];

  if (
    !featureFlags?.picksOf2026 ||
    !isPicksOf2026Collection(collection.description)
  )
    return null;

  return (
    <Button
      variant="light"
      color="gray"
      radius="xl"
      leftSection={<FaBluesky size={16} color={BLUESKY_BLUE} />}
      aria-label="Share on Bluesky"
      style={{ flexShrink: 0 }}
      // Built on click: who is signed in can differ between server and client
      onClick={() => {
        trackCollectionAction(props.rkey, 'share_bluesky');
        window.open(
          getPicksOf2026BlueskyHref({
            handle: collection.author.handle,
            rkey: props.rkey,
            possessive:
              user?.handle === collection.author.handle
                ? 'My'
                : `${collection.author.name || collection.author.handle}’s`,
          }),
          '_blank',
          'noopener,noreferrer',
        );
      }}
    >
      Share
      {/* The full label overflows the header on phones */}
      <Box component="span" visibleFrom="xs">
        &nbsp;on Bluesky
      </Box>
    </Button>
  );
}
