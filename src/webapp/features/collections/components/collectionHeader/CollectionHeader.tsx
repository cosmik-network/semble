'use client';

import {
  Anchor,
  Container,
  Group,
  Stack,
  Text,
  Title,
  Tooltip,
  Badge,
  Box,
} from '@mantine/core';
import RichTextRenderer from '@/components/contentDisplay/richTextRenderer/RichTextRenderer';
import useCollection from '../../lib/queries/useCollection';
import { Fragment, Suspense } from 'react';
import CollectionActions from '../collectionActions/CollectionActions';
import CollectionStats from '../collectionStats/CollectionStats';
import { CollectionAccessType } from '@semble/types';
import { BiRightArrowAlt } from 'react-icons/bi';
import { FaSeedling } from 'react-icons/fa6';
import { isMarginUri, getMarginUrl } from '@/lib/utils/margin';
import MarginLogo from '@/components/MarginLogo';
import CollectionActionsSkeleton from '../collectionActions/Skeleton.CollectionActions';
import CollectionStatsSkeleton from '../collectionStats/Skeleton.CollectionStats';
import { getRelativeTime } from '@/lib/utils/time';
import { LinkAnchor, LinkAvatar } from '@/components/link/MantineLink';
import { isBotAccount } from '@/features/platforms/bluesky/lib/utils/account';
import BotLabel from '@/features/profile/components/botLabel/BotLabel';
import classes from './CollectionHeader.module.css';
import CollectionVisitTracker from './CollectionVisitTracker';
import { trackCollectionAction } from '../../lib/analytics';
import {
  isPicksOf2026Collection,
  PICKS_OF_2026_PATH,
} from '../../lib/picksOf2026';
import PicksOf2026CreateButton from '../picksOf2026CreateButton/PicksOf2026CreateButton';
import { useAuth } from '@/hooks/useAuth';
import { useFeatureFlags } from '@/lib/clientFeatureFlags';

interface Props {
  rkey: string;
  handle: string;
}

export default function CollectionHeader(props: Props) {
  const { data } = useCollection({
    rkey: props.rkey,
    handle: props.handle,
  });

  const { user } = useAuth();
  const { data: featureFlags } = useFeatureFlags();

  const collection = data.pages[0];
  const accessType = collection.accessType;
  const isPicksOf2026 =
    !!featureFlags?.picksOf2026 &&
    isPicksOf2026Collection(collection.description);
  const isAuthor = user?.id === collection.author.id;
  const tone = isPicksOf2026
    ? 'violet'
    : accessType === CollectionAccessType.OPEN
      ? 'green'
      : 'grape';
  const marginUrl = getMarginUrl(collection?.uri, collection?.author.handle);
  const trackViewAuthor = () =>
    trackCollectionAction(props.rkey, 'view_author');

  return (
    <Fragment>
      <CollectionVisitTracker collection={collection} rkey={props.rkey} />
      {/* Light mode gradient */}
      <Box
        lightHidden
        style={{
          width: '100%',
          height: '40px',
          background: `linear-gradient(to top, var(--mantine-color-body), color-mix(in srgb, var(--mantine-color-${tone}-9) 30%, transparent))`,
          pointerEvents: 'none',
        }}
      />
      {/* Dark mode gradient */}
      <Box
        darkHidden
        style={{
          width: '100%',
          height: '40px',
          background: `linear-gradient(to top, var(--mantine-color-body), color-mix(in srgb, var(--mantine-color-${tone}-1) 40%, transparent))`,
          pointerEvents: 'none',
        }}
      />
      <Container p="xs" size="xl">
        <Stack gap={'xs'}>
          <Group justify="space-between" align="flex-start" gap={'xs'}>
            <Stack gap={0}>
              <Group gap={'xs'}>
                <Text fw={700} c={tone}>
                  Collection
                  {isPicksOf2026 && (
                    <>
                      {' · '}
                      <LinkAnchor
                        href={PICKS_OF_2026_PATH}
                        inherit
                        c="inherit"
                        style={{ whiteSpace: 'nowrap' }}
                      >
                        Picks of 2026
                        <BiRightArrowAlt
                          size={18}
                          style={{ marginLeft: 2, verticalAlign: '-0.2em' }}
                        />
                      </LinkAnchor>
                    </>
                  )}
                </Text>

                {accessType === CollectionAccessType.OPEN && (
                  <Tooltip label="This collection is open to everyone. Add cards to help it grow.">
                    <Badge
                      color="green"
                      leftSection={<FaSeedling />}
                      variant="light"
                    >
                      Open
                    </Badge>
                  </Tooltip>
                )}
              </Group>
              <Group gap={8}>
                <Title order={1}>{collection.name}</Title>
                {isMarginUri(collection.uri) && (
                  <MarginLogo size={20} marginUrl={marginUrl} />
                )}
              </Group>
            </Stack>

            <Group gap={'xs'} wrap="nowrap">
              <LinkAvatar
                size={32}
                href={`/profile/${collection.author.handle}`}
                onClick={trackViewAuthor}
                src={collection.author.avatarUrl?.replace(
                  'avatar',
                  'avatar_thumbnail',
                )}
                alt={`${collection.author.name}'s avatar`}
              />
              <Stack gap={0}>
                <Group gap={'xs'}>
                  <Anchor
                    href={`/profile/${collection.author.handle}`}
                    onClick={trackViewAuthor}
                    fw={600}
                    fz={'sm'}
                    c="bright"
                    lh={1.3}
                  >
                    {collection.author.name}
                  </Anchor>
                  {isBotAccount(collection.author) && <BotLabel />}
                </Group>
                <Text fz="sm" fw={500} c="gray" lh={1.3}>
                  Updated {getRelativeTime(collection.updatedAt)}
                </Text>
              </Stack>
            </Group>
          </Group>

          <Stack gap={'xs'} mt={'sm'}>
            {collection.description && (
              <RichTextRenderer
                text={collection.description}
                textProps={{ c: 'gray', maw: 700 }}
              />
            )}

            <Group justify="space-between" gap={'lg'}>
              <Suspense
                fallback={
                  <Box style={{ visibility: 'hidden' }}>
                    <CollectionStatsSkeleton
                      accessType={collection.accessType}
                    />
                  </Box>
                }
              >
                <CollectionStats
                  collection={collection}
                  handle={props.handle}
                  rkey={props.rkey}
                />
              </Suspense>

              <Group gap="xs" justify="flex-end" className={classes.actions}>
                {isPicksOf2026 && !isAuthor && (
                  <PicksOf2026CreateButton
                    label="Make yours"
                    variant="light"
                    radius="xl"
                  />
                )}
                <Suspense fallback={<CollectionActionsSkeleton />}>
                  <CollectionActions
                    collection={{
                      ...collection,
                      rkey: props.rkey,
                    }}
                  />
                </Suspense>
              </Group>
            </Group>
          </Stack>
        </Stack>
      </Container>
    </Fragment>
  );
}
