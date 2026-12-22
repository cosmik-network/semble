import {
  Box,
  Container,
  Stack,
  Group,
  Avatar,
  Text,
  Title,
  ActionIcon,
  Tooltip,
  Image,
  Badge,
  Card,
} from '@mantine/core';
import MinimalProfileHeaderContainer from '../../containers/minimalProfileHeaderContainer/MinimalProfileHeaderContainer';
import { FaBluesky } from 'react-icons/fa6';
import { getProfile } from '../../lib/dal.server';
import { notFound } from 'next/navigation';
import { isNotFoundApiError } from '@/api-client/errors';
import { Fragment, Suspense } from 'react';
import RichTextRenderer from '@/components/contentDisplay/richTextRenderer/RichTextRenderer';
import { verifySessionOnServer } from '@/lib/auth/dal.server';
import FollowActions from '@/features/follows/components/followActions/FollowActions';
import { FollowSource } from '@/features/analytics/types';
import ProfileFollowStats from '../profileFollowStats/ProfileFollowStats';
import FollowStatsSkeleton from '../profileFollowStats/Skeleton.FollowStats';
import { IoSearch } from 'react-icons/io5';
import { LinkActionIcon } from '@/components/link/MantineLink';
import { isBotAccount } from '@/features/platforms/bluesky/lib/utils/account';
import BotLabel from '../botLabel/BotLabel';
import ProfilePicksOf2026Button from '@/features/collections/components/profilePicksOf2026Button/ProfilePicksOf2026Button';
import ProfileRecapButton from '@/features/recap/components/profileRecapButton/ProfileRecapButton';

interface Props {
  handle: string;
}

export default async function ProfileHeader(props: Props) {
  const [session, profile] = await Promise.all([
    verifySessionOnServer(),
    getProfile(props.handle).catch((error: unknown) => {
      // A handle that can't be resolved (bad handle, deleted account) returns a
      // 404 — render the profile "not found" page instead of a generic error.
      if (isNotFoundApiError(error, 'PROFILE_NOT_FOUND')) {
        notFound();
      }
      throw error;
    }),
  ]);

  return (
    <Fragment>
      {profile.bannerUrl ? (
        <Image
          src={profile.bannerUrl}
          alt={`${profile.name}'s banner`}
          h={150}
        />
      ) : (
        <Card h={150} bg={'var(--mantine-color-disabled)'} radius={0} />
      )}
      <Container p={0} m={0} fluid>
        <MinimalProfileHeaderContainer
          avatarUrl={profile.avatarUrl}
          name={profile.name}
          handle={profile.handle}
        />
      </Container>
      <Container p={0} size={'xl'}>
        <Stack gap={'sm'} p={'xs'}>
          <Stack gap={'xs'}>
            <Group justify="space-between" align="start">
              {/* Takes the spare width, so the buttons sit at the end beside it.
                  Wrapped onto a row of their own, they spread across it */}
              <Box flex="9999 0 auto">
                <Avatar
                  src={profile.avatarUrl}
                  alt={`${profile.name}'s avatar`}
                  radius={'lg'}
                  size={'95px'}
                  mt={'-57.5'}
                  style={{
                    border: '2.5px solid var(--mantine-color-body)',
                  }}
                />
              </Box>
              <Group gap={'xxs'} flex="1 1 auto">
                <Group gap={'xxs'}>
                  {/* Logged in only: each check runs the recap's stats queries */}
                  {session && (
                    <Suspense fallback={null}>
                      <ProfileRecapButton
                        did={profile.id}
                        handle={profile.handle}
                        isOwner={props.handle === session.handle}
                      />
                    </Suspense>
                  )}
                  <ProfilePicksOf2026Button handle={profile.handle} />
                </Group>
                <Group gap={'xs'} ml="auto" wrap="nowrap">
                  {props.handle !== session?.handle && (
                    <FollowActions
                      targetId={profile.id}
                      targetType="USER"
                      followSource={FollowSource.PROFILE_PAGE}
                      initialIsFollowing={profile.isFollowing}
                      initialIsSubscribed={profile.isSubscribed}
                      initialSubscriptionScopes={profile.subscriptionScopes}
                    />
                  )}
                  <LinkActionIcon
                    href={`/search?handle=${props.handle}`}
                    variant="light"
                    color="gray"
                    size={'lg'}
                    radius={'xl'}
                  >
                    <IoSearch />
                  </LinkActionIcon>
                </Group>
              </Group>
            </Group>

            {/* profile info */}
            <Stack gap={'sm'}>
              <Stack gap={0}>
                <Group gap={'xs'} wrap="nowrap">
                  <Title order={1} fz={'h2'} c={'bright'}>
                    {profile.name}
                  </Title>
                  {isBotAccount(profile) && <BotLabel />}
                </Group>
                <Group gap={'xs'}>
                  {profile.followsYou && (
                    <Badge variant="light" color="gray" radius="md">
                      Follows you
                    </Badge>
                  )}
                  <Text c="gray" fw={600} fz={'lg'}>
                    @{profile.handle}
                  </Text>
                  <Tooltip label="View Bluesky Profile">
                    <ActionIcon
                      component="a"
                      href={`https://bsky.app/profile/${profile.handle}`}
                      target="_blank"
                      variant="light"
                      color="blue"
                      radius={'xl'}
                    >
                      <FaBluesky size={14} fill="#0085ff" />
                    </ActionIcon>
                  </Tooltip>
                </Group>
              </Stack>
              {profile.description && (
                <RichTextRenderer
                  text={profile.description}
                  linkDisplay="full"
                  textProps={{ maw: 700 }}
                />
              )}

              {/* follow stats */}
              <Suspense fallback={<FollowStatsSkeleton />}>
                <ProfileFollowStats
                  handle={props.handle}
                  initialFollowerCount={profile.followerCount ?? 0}
                  initialFollowingCount={profile.followingCount ?? 0}
                  initialFollowedCollectionsCount={
                    profile.followedCollectionsCount ?? 0
                  }
                />
              </Suspense>
            </Stack>
          </Stack>
        </Stack>
      </Container>
    </Fragment>
  );
}
