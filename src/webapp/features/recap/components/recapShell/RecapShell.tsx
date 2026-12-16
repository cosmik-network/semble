'use client';

import type { ReactNode } from 'react';
import { Anchor, Box, Group, Image, Stack, Text } from '@mantine/core';
import Link from 'next/link';
import { IoClose } from 'react-icons/io5';
import { TbArrowLeft } from 'react-icons/tb';
import SembleLogo from '@/assets/semble-logo-full.svg';
import { LinkActionIcon, LinkButton } from '@/components/link/MantineLink';
import useHomeHref from '../../lib/useHomeHref';
import RecapBackground from '../recapBackground/RecapBackground';
import classes from './RecapShell.module.css';

interface Props {
  children: ReactNode;
  /** Sits next to the close button. */
  actions?: ReactNode;
  /** Where the close button goes. Defaults to leaving the recap. */
  closeHref?: string;
  closeLabel?: string;
  /** Fills the screen exactly instead of growing with its content. */
  fixed?: boolean;
  /** The lime glow at the page's end as well as its top. */
  glowBelow?: boolean;
}

export default function RecapShell(props: Props) {
  const homeHref = useHomeHref();

  return (
    <Stack
      gap={0}
      className={classes.root}
      data-fixed={props.fixed || undefined}
    >
      <RecapBackground glowBelow={props.glowBelow} />
      <Box component="header">
        <Group p="md" justify="space-between" wrap="nowrap">
          <Group gap="sm" wrap="nowrap">
            <Anchor component={Link} href={homeHref} aria-label="Semble home">
              <Image src={SembleLogo.src} alt="" h={28} w="auto" />
            </Anchor>
            <Text fw={800} lh={1} className={classes.title}>
              2026 Recap
            </Text>
          </Group>

          <Group gap="xs" wrap="nowrap">
            {props.actions}
            {props.closeHref ? (
              <LinkActionIcon
                href={props.closeHref}
                size={40}
                radius="xl"
                variant="light"
                color="gray"
                c="bright"
                className={classes.press}
                aria-label={props.closeLabel ?? 'Close recap'}
              >
                <IoClose size={20} />
              </LinkActionIcon>
            ) : (
              <>
                <LinkButton
                  href={homeHref}
                  variant="subtle"
                  color="gray"
                  c="bright"
                  leftSection={<TbArrowLeft size={16} />}
                  visibleFrom="xs"
                >
                  Back to Semble
                </LinkButton>
                {/* Phones lack the room for the label beside the title */}
                <LinkActionIcon
                  href={homeHref}
                  size={40}
                  radius="xl"
                  variant="light"
                  color="gray"
                  c="bright"
                  className={classes.press}
                  aria-label="Back to Semble"
                  hiddenFrom="xs"
                >
                  <TbArrowLeft size={20} />
                </LinkActionIcon>
              </>
            )}
          </Group>
        </Group>
      </Box>

      <Stack component="main" gap={0} flex={1} mih={0}>
        {props.children}
      </Stack>
    </Stack>
  );
}
