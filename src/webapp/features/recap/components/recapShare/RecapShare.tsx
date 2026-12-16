import {
  ActionIcon,
  Button,
  type ButtonProps,
  CopyButton,
  Group,
  Tooltip,
  VisuallyHidden,
  useMatches,
} from '@mantine/core';
import { BiCheck } from 'react-icons/bi';
import { FaBluesky } from 'react-icons/fa6';
import { TbDownload, TbLink } from 'react-icons/tb';
import {
  getRecapBlueskyHref,
  getRecapImageHref,
  getRecapShareUrl,
} from '../../lib/recapLinks';
import { getSubject } from '../../lib/recapText';
import type { RecapPartProps } from '../../lib/recapView';
import shellClasses from '../recapShell/RecapShell.module.css';

const BLUESKY_BLUE = '#0085ff';
// Button's heights, so the icons match the button beside them
const HEIGHTS = { md: 42, lg: 50 } as const;

interface Props extends RecapPartProps {
  /** Defaults to md, or lg on wider screens. */
  size?: 'md' | 'lg';
  /** Adds a button that saves the share image. */
  download?: boolean;
}

/** Bluesky with its words, the rest as icons, so it all stays on one row. */
export default function RecapShare(props: Props) {
  const { profile } = props.recap;
  const url = getRecapShareUrl(profile.handle);
  const responsiveSize = useMatches<ButtonProps['size']>({
    base: 'md',
    md: 'lg',
  });
  const size = props.size ?? (responsiveSize === 'lg' ? 'lg' : 'md');

  return (
    <Group gap="xs" justify="center" wrap="nowrap">
      <Button
        component="a"
        href={getRecapBlueskyHref({
          url,
          possessive: props.isOwner
            ? 'My'
            : getSubject(profile, false).possessive,
        })}
        target="_blank"
        rel="noopener noreferrer"
        size={size}
        color={BLUESKY_BLUE}
        leftSection={<FaBluesky />}
        className={shellClasses.press}
      >
        Share on Bluesky
      </Button>
      <CopyButton value={url}>
        {({ copied, copy }) => (
          <Tooltip label={copied ? 'Link copied' : 'Copy link'} withArrow>
            <ActionIcon
              onClick={copy}
              size={HEIGHTS[size]}
              radius="xl"
              variant="default"
              aria-label="Copy link"
              className={shellClasses.press}
            >
              {copied ? <BiCheck size={20} /> : <TbLink size={20} />}
              <VisuallyHidden aria-live="polite">
                {copied ? 'Link copied' : ''}
              </VisuallyHidden>
            </ActionIcon>
          </Tooltip>
        )}
      </CopyButton>
      {props.download && (
        <Tooltip label="Download image" withArrow>
          <ActionIcon
            component="a"
            href={getRecapImageHref(profile.handle)}
            download={`semble-recap-2026-${profile.handle}.png`}
            size={HEIGHTS[size]}
            radius="xl"
            variant="default"
            aria-label="Download image"
            className={shellClasses.press}
          >
            <TbDownload size={20} />
          </ActionIcon>
        </Tooltip>
      )}
    </Group>
  );
}
