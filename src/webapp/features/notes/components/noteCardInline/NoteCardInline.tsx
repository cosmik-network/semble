'use client';

import { Anchor, Group, Paper, Stack } from '@mantine/core';
import RichTextRenderer from '@/components/contentDisplay/richTextRenderer/RichTextRenderer';
import type { UrlCard, User } from '@/api-client';
import { LinkAvatar } from '@/components/link/MantineLink';
import { isBotAccount } from '@/features/platforms/bluesky/lib/utils/account';
import BotLabel from '@/features/profile/components/botLabel/BotLabel';

interface Props {
  note: UrlCard['note'];
  cardAuthor?: User;
  lineClamp?: number;
}

export default function NoteCardInline(props: Props) {
  return (
    <Stack gap={6} onClick={(e) => e.stopPropagation()}>
      {props.cardAuthor && (
        <Group gap={6} wrap="nowrap" miw={0}>
          <LinkAvatar
            href={`/profile/${props.cardAuthor.handle}`}
            src={props.cardAuthor.avatarUrl?.replace(
              'avatar',
              'avatar_thumbnail',
            )}
            alt={`${props.cardAuthor.handle}'s avatar`}
            size={20}
            radius={'sm'}
          />
          <Anchor
            href={`/profile/${props.cardAuthor.handle}`}
            fz={'sm'}
            fw={600}
            c={'bright'}
            underline="never"
            lineClamp={1}
            onClick={(e) => e.stopPropagation()}
          >
            {props.cardAuthor.name || `@${props.cardAuthor.handle}`}
          </Anchor>
          {isBotAccount(props.cardAuthor) && <BotLabel />}
        </Group>
      )}

      {props.note && (
        <Paper
          bg="light-dark(var(--mantine-color-gray-1), var(--mantine-color-dark-5))"
          radius="lg"
          py={8}
          px={10}
          w="fit-content"
          maw="100%"
          // The corner under the author's avatar is flatter, pointing at them
          style={props.cardAuthor ? { borderTopLeftRadius: 6 } : undefined}
        >
          <RichTextRenderer
            text={props.note.text}
            textProps={{
              fz: 'sm',
              c: 'bright',
              lineClamp: props.lineClamp,
            }}
          />
        </Paper>
      )}
    </Stack>
  );
}
