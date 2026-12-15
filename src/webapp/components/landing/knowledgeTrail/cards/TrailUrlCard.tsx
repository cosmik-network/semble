'use client';

import {
  ActionIcon,
  AspectRatio,
  Avatar,
  Button,
  Card,
  Group,
  Image,
  Paper,
  Stack,
  Text,
} from '@mantine/core';
import { useState } from 'react';
import { FiPlus } from 'react-icons/fi';
import { TbPlugConnected } from 'react-icons/tb';
import { BsThreeDots } from 'react-icons/bs';
import { MdOutlineStickyNote2 } from 'react-icons/md';
import { trailUrlCard } from '../mockData';
import styles from './TrailUrlCard.module.css';

/**
 * The glowing URL card at the end of the trail. Decorative stand-in for a real
 * UrlCard that mirrors its grid-view layout — `LinkCardContent` (domain / title
 * / description with a square og:image preview) above a `UrlCardActions` footer
 * of light pill buttons (save count, connection count, menu). Keeps the
 * tangerine glow-border language from `DecorativeSearchBar` so it reads as the
 * destination the whole trail leads to.
 */
export default function TrailUrlCard() {
  const [imageError, setImageError] = useState(false);

  return (
    <Card radius="lg" p="sm" withBorder className={styles.card}>
      <Stack justify="space-between" gap="md">
        {/* Mirrors LinkCardContent */}
        <Group justify="space-between" align="start" gap="lg" wrap="nowrap">
          <Stack gap={0} flex={1} style={{ overflow: 'hidden' }}>
            <Text c="gray" fz="sm" lineClamp={1} w="fit-content">
              {trailUrlCard.domain}
            </Text>
            <Text c="bright" fw={500} lineClamp={2}>
              {trailUrlCard.title}
            </Text>
            <Text c="gray" fz="sm" mt="xs" lineClamp={3}>
              {trailUrlCard.description}
            </Text>
          </Stack>
          {trailUrlCard.imageUrl && !imageError && (
            <AspectRatio ratio={1 / 1}>
              <Card
                p={0}
                radius="md"
                withBorder
                w={75}
                h={75}
                style={{ flexShrink: 0 }}
              >
                <Image
                  src={trailUrlCard.imageUrl}
                  alt={`${trailUrlCard.domain} social preview image`}
                  w={'100%'}
                  h={'100%'}
                  fit="cover"
                  onError={() => setImageError(true)}
                />
              </Card>
            </AspectRatio>
          )}
        </Group>

        {/* Mirrors NoteCardInline (your own note, shown expanded) */}
        <Stack gap={6}>
          <Group gap={6}>
            <Avatar
              src={trailUrlCard.note.author.src}
              variant="filled"
              color={trailUrlCard.note.author.color}
              size={20}
              radius="sm"
              alt=""
            >
              {trailUrlCard.note.author.initial}
            </Avatar>
            <Text fz="sm" fw={600} c="bright">
              {trailUrlCard.note.author.name}
            </Text>
          </Group>
          <Paper
            bg="light-dark(var(--mantine-color-gray-1), var(--mantine-color-dark-5))"
            radius="lg"
            py={8}
            px={10}
            w="fit-content"
            maw="100%"
            style={{ borderTopLeftRadius: 6 }}
          >
            <Text fz="sm" c="bright">
              {trailUrlCard.note.text}
            </Text>
          </Paper>
        </Stack>

        {/* Mirrors UrlCardActions */}
        <Group justify="space-between">
          <Group gap="xs">
            <Button
              variant="light"
              color="gray"
              size="xs"
              radius="xl"
              leftSection={<FiPlus size={18} />}
            >
              {trailUrlCard.libraryCount}
            </Button>
            <Button
              variant="light"
              color="gray"
              size="xs"
              radius="xl"
              leftSection={<TbPlugConnected size={15} />}
            >
              {trailUrlCard.connectionCount}
            </Button>
            <ActionIcon variant="light" color="gray" radius="xl">
              <MdOutlineStickyNote2 />
            </ActionIcon>
          </Group>
          <ActionIcon variant="light" color="gray" radius="xl">
            <BsThreeDots size={18} />
          </ActionIcon>
        </Group>
      </Stack>
    </Card>
  );
}
