'use client';

import {
  ActionIcon,
  Avatar,
  Box,
  Button,
  Card,
  Group,
  Image,
  Paper,
  Stack,
  Text,
} from '@mantine/core';
import { useEffect, useRef, useState } from 'react';
import { BsThreeDots } from 'react-icons/bs';
import { FiPlus } from 'react-icons/fi';
import { MdOutlineStickyNote2 } from 'react-icons/md';
import { TbPlugConnected, TbWorld } from 'react-icons/tb';
import { annotatedPage, yourAnnotation } from './mockData';
import styles from './AnnotateSpread.module.css';

function PlaceholderLines(props: { widths: number[] }) {
  return (
    <div aria-hidden="true">
      {props.widths.map((width, i) => (
        <div
          key={i}
          className={styles.placeholder}
          style={{ width: `${width}%` }}
        />
      ))}
    </div>
  );
}

/**
 * A page in Semble's reader with your passage marked in the reader's yellow
 * stroke, which draws in when the section scrolls into view.
 */
function ReaderPage() {
  const [faviconFailed, setFaviconFailed] = useState(false);

  return (
    <Paper withBorder shadow="md" radius="lg" p="lg" className={styles.page}>
      <Stack gap="md" className={styles.pageBody}>
        <Stack gap={4}>
          <Group gap={6} wrap="nowrap">
            {faviconFailed ? (
              <TbWorld size={14} color="var(--mantine-color-gray-5)" />
            ) : (
              <Image
                src={annotatedPage.faviconUrl}
                alt=""
                w={14}
                h={14}
                fit="contain"
                onError={() => setFaviconFailed(true)}
              />
            )}
            <Text c="gray" fz="sm" lineClamp={1}>
              {annotatedPage.domain}
            </Text>
          </Group>
          <Text c="bright" fw={700} fz="lg" lh={1.3}>
            {annotatedPage.title}
          </Text>
        </Stack>

        <Box>
          <PlaceholderLines widths={[100, 64]} />
          <Text c="bright" lh={1.6} mt="md">
            <span className={styles.stroke}>{annotatedPage.yourPassage}</span>
          </Text>
          <PlaceholderLines widths={[100, 52]} />
        </Box>
      </Stack>
    </Paper>
  );
}

/** Mirrors AnnotationCard: passage, your note, its source and its actions */
function AnnotationCardPreview() {
  const [imageFailed, setImageFailed] = useState(false);

  return (
    <Card withBorder radius="lg" p="sm" className={styles.card}>
      <Stack gap="md">
        <Stack gap="calc(var(--mantine-spacing-xs) + 4px)">
          <Text c="bright">
            <span className={styles.wash}>{annotatedPage.yourPassage}</span>
          </Text>

          <Stack gap={6}>
            <Group gap={6}>
              <Avatar
                src={yourAnnotation.author.src}
                variant="filled"
                color={yourAnnotation.author.color}
                size={20}
                radius="sm"
                alt=""
              >
                {yourAnnotation.author.initial}
              </Avatar>
              <Text fz="sm" fw={600} c="bright">
                {yourAnnotation.author.name}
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
                {yourAnnotation.note}
              </Text>
            </Paper>
          </Stack>
        </Stack>

        <Group gap="xs" wrap="nowrap" miw={0}>
          {!imageFailed && (
            <Card
              p={0}
              radius="md"
              withBorder
              w={45}
              h={45}
              style={{ flexShrink: 0 }}
            >
              <Image
                src={annotatedPage.imageUrl}
                alt=""
                h="100%"
                fit="cover"
                onError={() => setImageFailed(true)}
              />
            </Card>
          )}
          <Stack gap={0} miw={0}>
            <Text fz="sm" fw={500} c="bright" lineClamp={1}>
              {annotatedPage.title}
            </Text>
            <Text fz="sm" c="gray" lineClamp={1}>
              {annotatedPage.domain}
            </Text>
          </Stack>
        </Group>

        <Group justify="space-between" aria-hidden="true">
          <Group gap="xs">
            <Button
              component="div"
              variant="light"
              color="gray"
              size="xs"
              radius="xl"
              leftSection={<FiPlus size={18} />}
            >
              {yourAnnotation.libraryCount}
            </Button>
            <Button
              component="div"
              variant="light"
              color="gray"
              size="xs"
              radius="xl"
              leftSection={<TbPlugConnected size={15} />}
            >
              {yourAnnotation.connectionCount}
            </Button>
            <ActionIcon
              component="div"
              variant="light"
              color="gray"
              radius="xl"
            >
              <MdOutlineStickyNote2 />
            </ActionIcon>
          </Group>
          <ActionIcon component="div" variant="light" color="gray" radius="xl">
            <BsThreeDots size={18} />
          </ActionIcon>
        </Group>
      </Stack>
    </Card>
  );
}

/**
 * Decorative "Annotate" spread for the landing page: a reader page with a
 * highlighted passage, and the annotation card that passage becomes. Mock data
 * only, like `KnowledgeTrail` and `OrbitalHero`.
 *
 * Gated on `data-animate` like the trail, so without JS or with reduced motion
 * the stroke and card render in their final state.
 */
export default function AnnotateSpread() {
  const stageRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    stage.dataset.animate = 'true';

    const observer = new IntersectionObserver(
      (entries) => {
        if (!entries.some((entry) => entry.isIntersecting)) return;
        stage.dataset.revealed = 'true';
        observer.disconnect();
      },
      { rootMargin: '0px 0px -20% 0px', threshold: 0.4 },
    );
    observer.observe(stage);

    return () => observer.disconnect();
  }, []);

  return (
    <div ref={stageRef} className={styles.stage}>
      <ReaderPage />
      <div className={styles.cardSlot}>
        <AnnotationCardPreview />
      </div>
    </div>
  );
}
