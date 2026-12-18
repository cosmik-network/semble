'use client';

import { Alert, Anchor, List, Modal, Text } from '@mantine/core';
import { useDisclosure } from '@mantine/hooks';
import { usePathname } from 'next/navigation';
import { IoAlertCircleOutline } from 'react-icons/io5';
import { SERVICE_NOTICE } from '@/lib/consts/serviceNotice';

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
      <Alert
        variant="light"
        color="orange"
        radius={0}
        ta="center"
        py="xs"
        icon={<IoAlertCircleOutline size={20} />}
        // The dashboard AppShell navbar is fixed and z-indexed above this
        // banner, and it would cover the banner's left edge. AppShell publishes
        // --app-shell-navbar-offset at :root (it's how AppShell.Main pads its
        // own content), so shift the banner by the same amount — this tracks
        // the navbar's width, breakpoint behavior and collapse toggle for free.
        // On pages without an AppShell the variable is unset, so it falls back
        // to 0 and the banner spans the full width.
        style={{
          paddingInlineStart: 'var(--app-shell-navbar-offset, 0rem)',
          transition: 'padding-inline-start 200ms ease',
        }}
      >
        {SERVICE_NOTICE.message}{' '}
        <Anchor component="button" type="button" onClick={open} inherit>
          What can I do in the meantime?
        </Anchor>
      </Alert>

      <Modal
        opened={opened}
        onClose={close}
        title="What can I do in the meantime?"
        centered
      >
        <Text mb="md">
          Semble is experiencing upstream issues with our managed database
          service. Loading certain pages may be very slow or not load at all.
          Since we are an ATProto app, your data is completely safe and is
          unaffected.
        </Text>
        <Text mb="xs">Here&apos;s what you can do in the meantime:</Text>
        <List type="ordered" spacing="xs">
          <List.Item>
            Check out your Semble data on{' '}
            <Anchor
              href="https://pds.ls/"
              target="_blank"
              rel="noopener noreferrer"
            >
              pds.ls
            </Anchor>{' '}
            (enter your handle, and view your data as if your account was a file
            folder)
          </List.Item>
          <List.Item>
            Check out{' '}
            <Anchor
              href="https://margin.at/"
              target="_blank"
              rel="noopener noreferrer"
            >
              margin.at
            </Anchor>{' '}
            , all your Semble collections and URL cards are already there
            waiting for you, because atproto interop magic!
          </List.Item>
          <List.Item>
            Figure out who &quot;Mossy The Rocky&quot; is and let us know on
            bsky.
          </List.Item>
        </List>
      </Modal>
    </>
  );
}
