import { Modal, Stack, Text } from '@mantine/core';
import { TbBinaryTreeFilled } from 'react-icons/tb';
import MarginLogo from '@/assets/margin-logo.svg';
import OptionTile, {
  brandMark,
} from '@/features/onboarding/components/optionTile/OptionTile';

interface Props {
  isOpen: boolean;
  onClose: () => void;
}

export default function ServiceNoticeModal(props: Props) {
  return (
    <Modal
      opened={props.isOpen}
      onClose={props.onClose}
      title="What you can do for now"
      closeButtonProps={{ 'aria-label': 'Close' }}
      centered
    >
      <Stack gap="md">
        <Text>
          Semble was slow for part of today — a burst of automated traffic
          pushed past what our API could comfortably handle, and Bluesky's own
          API has been unreliable. The main causes are fixed, but content we
          fetch live from Bluesky (posts, profiles, author names and avatars)
          may still be slow to appear. Your data is safe on the AT Protocol,
          and you can always see it in other apps:
        </Text>

        <Stack gap="xs">
          <OptionTile
            href="https://margin.at/"
            external
            mark={brandMark(MarginLogo.src)}
            title="Margin"
            description="Your collections and cards are already there"
          />
          <OptionTile
            href="https://pds.ls/"
            external
            mark={<TbBinaryTreeFilled size={24} color="#76c4e5" />}
            title="PDSls"
            description="Enter your handle to check out your Semble data"
          />
        </Stack>

        <Text fz="sm" c="dimmed">
          Or figure out who “Mossy The Rocky” is, and let us know on Bluesky.
        </Text>
      </Stack>
    </Modal>
  );
}
