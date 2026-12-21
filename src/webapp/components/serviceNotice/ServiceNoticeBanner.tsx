'use client';

import { Anchor, Box, Group, Text } from '@mantine/core';
import { useDisclosure } from '@mantine/hooks';
import { usePathname } from 'next/navigation';
import { IoAlertCircle } from 'react-icons/io5';
import { SERVICE_NOTICE } from '@/lib/consts/serviceNotice';
import ServiceNoticeModal from './ServiceNoticeModal';
import classes from './ServiceNoticeBanner.module.css';

// Embeds render inside third-party iframes with fixed-height layouts — a
// notice strip there would break them, so the banner skips those routes.
const HIDDEN_ROUTES = ['/embed', '/page-parts-embed'];

export default function ServiceNoticeBanner() {
  const pathname = usePathname();
  const [opened, { open, close }] = useDisclosure(false);

  if (!SERVICE_NOTICE.enabled) return null;
  if (HIDDEN_ROUTES.some((route) => pathname?.startsWith(route))) return null;

  return (
    <>
      <Box
        component="aside"
        aria-label="Service status"
        className={classes.root}
      >
        <Group
          justify="center"
          align="flex-start"
          gap="xs"
          wrap="nowrap"
          px="md"
          py="xs"
        >
          <IoAlertCircle size={18} className={classes.icon} aria-hidden />
          <Text fz="sm" fw={500} c="inherit" miw={0}>
            {SERVICE_NOTICE.message}{' '}
            <Anchor
              component="button"
              type="button"
              inherit
              fw={600}
              c="inherit"
              underline="always"
              className={classes.action}
              onClick={open}
            >
              See what you can do
            </Anchor>
          </Text>
        </Group>
      </Box>

      <ServiceNoticeModal isOpen={opened} onClose={close} />
    </>
  );
}
