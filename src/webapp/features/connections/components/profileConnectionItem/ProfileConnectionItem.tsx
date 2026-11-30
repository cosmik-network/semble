import type {
  ConnectionWithEndpoints,
  ConnectionWithSourceAndTarget,
  User,
} from '@semble/types';

import {
  Stack,
  Card,
  Group,
  Text,
  Box,
  ActionIcon,
  Menu,
  Spoiler,
} from '@mantine/core';
import RichTextRenderer from '@/components/contentDisplay/richTextRenderer/RichTextRenderer';
import { MdEdit } from 'react-icons/md';
import { useAuth } from '@/hooks/useAuth';
import { useState } from 'react';
import { getRelativeTime } from '@/lib/utils/time';
import DeleteConnectionModal from '../deleteConnectionModal/DeleteConnectionModal';
import ConnectionCard from '../connectionCard/ConnectionCard';
import styles from './ProfileConnectionItem.module.css';
import { BsThreeDots, BsTrash2Fill } from 'react-icons/bs';
import { LinkAvatar, LinkText } from '@/components/link/MantineLink';
import { isBotAccount } from '@/features/platforms/bluesky/lib/utils/account';
import BotLabel from '@/features/profile/components/botLabel/BotLabel';

interface Props {
  // Tagged-connections payloads are still URL-only; the profile connection
  // list returns the URL/CARD endpoint union
  connection: ConnectionWithSourceAndTarget | ConnectionWithEndpoints;
  curator: User;
  activityStatusText?: string;
  onEdit?: () => void;
}

export default function ProfileConnectionItem(props: Props) {
  const { user } = useAuth();
  const [deleteModalOpened, setDeleteModalOpened] = useState(false);

  const isOwner = user && user.id === props.curator.id;

  const time = getRelativeTime(
    props.connection.connection.createdAt.toString(),
  );
  const relativeCreatedDate = time === 'now' ? `Now` : time;

  return (
    <>
      <Card radius={'lg'} p={'xs'} className={styles.root} withBorder>
        <Stack gap={'xs'}>
          <Group justify="space-between" align="center" grow>
            <Stack gap={'xs'}>
              <Group justify="space-between" align="center" wrap="nowrap">
                <Group gap={'xs'} wrap="nowrap" miw={0}>
                  <LinkAvatar
                    href={`/profile/${props.curator.handle}`}
                    src={props.curator.avatarUrl?.replace(
                      'avatar',
                      'avatar_thumbnail',
                    )}
                    alt={`${props.curator.name}'s avatar`}
                    size={'sm'}
                  />
                  <Group gap={5} wrap="nowrap" miw={0}>
                    <LinkText
                      c={'bright'}
                      fw={600}
                      href={`/profile/${props.curator.handle}`}
                      truncate
                    >
                      {props.curator.name}
                    </LinkText>
                    {isBotAccount(props.curator) && <BotLabel />}
                    {props.activityStatusText && (
                      <Text fw={500} span>
                        {' '}
                        {props.activityStatusText}
                      </Text>
                    )}
                    <Text c={'gray'} fw={600} span style={{ flexShrink: 0 }}>
                      {' · '}
                    </Text>
                    <Text
                      fz={'sm'}
                      fw={600}
                      c={'gray'}
                      span
                      style={{ flexShrink: 0 }}
                    >
                      {relativeCreatedDate}
                    </Text>
                  </Group>
                </Group>
                {isOwner && props.onEdit && (
                  <Box>
                    <Menu shadow="md" width={200} position="bottom-end">
                      <Menu.Target>
                        <ActionIcon
                          variant="subtle"
                          color={'gray'}
                          radius={'xl'}
                          onClick={(e) => e.stopPropagation()}
                        >
                          <BsThreeDots size={18} />
                        </ActionIcon>
                      </Menu.Target>
                      <Menu.Dropdown>
                        <Menu.Item
                          leftSection={<MdEdit size={16} />}
                          onClick={props.onEdit}
                        >
                          Edit
                        </Menu.Item>
                        <Menu.Item
                          leftSection={<BsTrash2Fill />}
                          color="red"
                          onClick={() => setDeleteModalOpened(true)}
                        >
                          Delete
                        </Menu.Item>
                      </Menu.Dropdown>
                    </Menu>
                  </Box>
                )}
              </Group>

              {props.connection.connection.note && (
                <Spoiler
                  showLabel={'Read more'}
                  hideLabel={'See less'}
                  maxHeight={50}
                >
                  <RichTextRenderer
                    text={props.connection.connection.note}
                    textProps={{ fw: 500, fs: 'italic', c: 'gray' }}
                  />
                </Spoiler>
              )}
            </Stack>
          </Group>

          <ConnectionCard connection={props.connection} withoutBorder />
        </Stack>
      </Card>

      <DeleteConnectionModal
        isOpen={deleteModalOpened}
        onClose={() => setDeleteModalOpened(false)}
        connectionId={props.connection.connection.id}
      />
    </>
  );
}
